---
title: "Authentication Security: From localStorage to httpOnly Cookies"
slug: authentication-security-memory-and-httponly-cookies
description: Explore a practical authentication security refactor covering JWT vulnerabilities, memory-only access tokens, httpOnly refresh cookies, OTP verification, OAuth integration, refresh-token rotation, database transactions, Axios interceptors, authentication bootstrap, and production deployment challenges.
imageUrl: /images/4.webp
author: O. Ocak
date: 14.12.2026
tags:
  - Authentication
  - JWT
  - Web Security
  - httpOnly Cookies
  - OAuth 2.0
  - Node.js
  - React
  - PostgreSQL
  - Full-Stack Development
published: true
---

A retrospective on moving from `localStorage` to a memory + `httpOnly` cookie architecture, the security reasoning behind the changes, and the deployment problems encountered along the way.

---

## The Starting Point

The original authentication flow used:

- **Access token** stored in a persisted Zustand store.
- **Refresh token ID** stored in the same persisted store.
- **Refresh token** stored in an `httpOnly` cookie.
- Manually attached `Authorization` headers in API hooks.
- `/refresh` requiring both the cookie and a refresh-token ID header.

It worked, but storing authentication-related values in `localStorage` exposed them to JavaScript running on the page.

---

## Why We Changed It

### 1. `localStorage` is readable by JavaScript

Any JavaScript executing on the same origin can access `localStorage`. This includes application code, third-party scripts, and potentially compromised dependencies.

An XSS vulnerability could extract persisted access tokens and other authentication-related values.

An `httpOnly` cookie prevents JavaScript from directly reading the refresh token. Moving the access token into memory reduces persistent token exposure, although it does not make the application immune to XSS. Malicious scripts can still make authenticated requests while executing in the application.

### 2. The signup token leaked the OTP

The original implementation placed the OTP directly inside a JWT payload.

JWT payloads are Base64URL-encoded, not encrypted. Anyone possessing the token could decode its contents and retrieve the OTP.

The lookup key was also the OTP itself, making the comparison ineffective.

The solution was to use a separate UUID as the verification identifier and keep the OTP on the server.

### 3. `forgotPassword` issued a real access token

The original password-reset flow issued a valid access token based on a user's email address.

This meant the token could potentially authenticate requests to protected endpoints.

Password-reset tokens should have a distinct purpose and must not be accepted as ordinary access tokens.

### 4. `updatePassword` never checked the OTP

The password-update controller accepted an OTP but did not compare it with the stored value.

The verification step needed to be enforced before allowing a password change.

### 5. `/refresh` had a broken database check

```ts
const storedRefreshTokenId = await db
  .select()
  .from(tokens)
  .where(eq(tokens.tokenId, refreshTokenId));

if (!storedRefreshTokenId) {
  // 403
}
```

Drizzle returns an array. An empty array is truthy, so this condition never rejected missing records.

The check needed to use:

```ts
if (storedRefreshTokenId.length === 0) {
  // 403
}
```

### 6. In-memory OTP stores

The original verification records were stored in ordinary JavaScript objects.

They did not survive server restarts and would not be shared across multiple application instances.

### 7. Logout broke after removing the header

The client stopped sending the refresh-token ID header, but the logout controller still expected it.

As a result, logout could fail while leaving the refresh cookie in the browser.

---

## The Target Architecture

```text
CLIENT
  Zustand store (memory only)
  - Access token
  - User information
  - Authentication state

  Axios interceptor
  - Attaches access token
  - Handles 401 responses
  - Shares refresh requests
  - Retries failed requests once

  AuthBootstrap
  - Calls /refresh when a session exists
  - Restores authentication state
  - Marks bootstrap complete

                 |
                 | httpOnly refresh cookie
                 |

SERVER
  /login
  - Issues access token
  - Sets refresh cookie

  /refresh
  - Reads refresh cookie
  - Verifies refresh JWT
  - Checks active session
  - Rotates refresh credentials

  /logout
  - Revokes session
  - Clears refresh cookie

  authenticate
  - Verifies access token
  - Sets request user information

  checkPermissionsToAuthorize
  - Enforces server-side permissions
```

**The key invariants:**

1. No authentication tokens are persisted in `localStorage`.
2. The refresh cookie is the credential used by `/refresh` and `/logout`.
3. The server remains the authority for authentication and authorization.
4. Bootstrap restores authentication after a page reload.
5. Multi-statement database operations use transactions where atomicity is required.

---

## Server Changes

### Signup verification

A UUID is now used as the verification identifier rather than exposing the OTP in the JWT.

```ts
const otp = randomInt(100000, 1000000).toString();
const verificationId = randomUUID();

const token = jwt.sign({ verificationId }, process.env.ACCESS_JWT_SECRET!, {
  expiresIn: "15m",
});

unverifiedUsers[verificationId] = {
  username,
  email,
  hashedPassword,
  storedOtp: otp,
  timerId,
};
```

The UUID identifies the verification transaction. The OTP remains server-side and must be supplied by the user.

### OTP verification

The verification controller looks up the record using the UUID and compares the submitted OTP with the stored value.

```ts
const entry = unverifiedUsers[verificationId];

if (!entry) {
  res.status(400).json({ message: "Invalid or expired token" });
  return;
}

const a = Buffer.from(otp, "utf8");
const b = Buffer.from(entry.storedOtp, "utf8");

const ok = a.length === b.length && timingSafeEqual(a, b);

if (!ok) {
  res.status(403).json({
    message: "Invalid or expired verification code",
  });
  return;
}
```

Successful verification invalidates the verification record.

### Refresh-token rotation

The refresh endpoint now uses the cookie rather than requiring a client-provided refresh-token ID header.

```ts
const refreshToken = req.cookies.refreshToken;

if (!refreshToken) {
  res.status(401).json({ message: "No refresh token" });
  return;
}

const payload = await verifyAsync(
  refreshToken,
  process.env.REFRESH_JWT_SECRET!,
);

const userId = payload.id;

const rows = await db
  .select()
  .from(tokens)
  .where(eq(tokens.userId, userId))
  .execute();

if (rows.length === 0) {
  res.status(403).json({ message: "Session revoked" });
  return;
}

await db.transaction(async (tx) => {
  await tx.delete(tokens).where(eq(tokens.userId, userId)).execute();

  await tx.insert(tokens).values({ userId, tokenId: newRefreshTokenId });
});
```

The transaction prevents a failed insert from leaving the user without a session record.

**Important remaining improvement:** this implementation checks whether a session exists for the user, but does not yet prove that the presented refresh JWT is the currently active token. The next iteration should include a unique `jti` or equivalent identifier in the refresh JWT and compare it with the active database record.

This is necessary to prevent an older, previously rotated refresh token from being reused while the user's session record still exists.

### Logout

Logout now reads the refresh cookie, revokes the corresponding session, and clears the cookie.

The cookie-clearing options must match the original cookie's path, domain, and other relevant attributes.

The cookie should also be cleared when the supplied token is invalid or expired.

### Password changes

The password-reset flow now needs to verify the submitted OTP before updating the password.

After a successful password change, existing sessions are invalidated so previously issued refresh tokens cannot continue to maintain access.

### Database constraints

Unique constraints enforce important application invariants at the database level.

```ts
export const tokens = pgTable("tokens", {
  id: serial("id").primaryKey(),
  tokenId: varchar("refresh_token_id", { length: 255 }).notNull().unique(),
  userId: integer("user_id")
    .notNull()
    .unique()
    .references(() => users.id, { onDelete: "cascade" }),
  type: varchar("type", { length: 20 }).default("session").notNull(),
});
```

The unique `userId` constraint reflects the current one-session-per-user design.

The username also has a database-level unique constraint to prevent concurrent registration requests from creating duplicate usernames.

---

## Client Changes

### Zustand store

The persisted middleware was removed.

Authentication state now lives in memory rather than being written to `localStorage`.

On page reload, the store starts empty and the bootstrap process restores the session.

Memory-only storage reduces persistent token exposure, but it does not prevent malicious JavaScript from using an authenticated session.

### Axios interceptor

The interceptor centralizes access-token attachment and refresh handling.

A shared `refreshPromise` prevents multiple simultaneous 401 responses from triggering independent refresh requests.

The `_retry` flag prevents an individual request from entering an infinite retry loop.

The interceptor also excludes `/login` and `/refresh` from its refresh handling.

### Authentication bootstrap

The bootstrap process calls `/refresh` when a session exists.

It restores the access token and user information, then marks authentication initialization as complete.

The `isBootstrapped` flag prevents protected pages from checking authentication state before initialization finishes.

One remaining consideration is bootstrap concurrency. A module-level boolean can prevent duplicate requests, but it can also leave bootstrap permanently marked as started if an in-flight request is cancelled. A shared promise or explicit bootstrap state machine would be more robust.

### Private layout and admin routes

Protected layouts now wait for authentication bootstrap before evaluating permissions or redirecting.

This prevents the initial empty role value from triggering an incorrect redirect.

Server-side authentication and permission checks remain mandatory. Client-side route guards are only for navigation and user experience.

---

## OAuth Changes

The OAuth flow required additional cookie configuration because the frontend and API use different subdomains.

The OAuth state cookie uses a shared domain so it can be available to the callback host.

The OAuth callback clears the state cookie using matching cookie options.

The OAuth login flow also needed to account for the unique database constraint on `userId`.

Existing sessions must be handled before inserting a replacement session.

Username generation uses a random suffix to reduce collisions, while the database unique constraint remains the final protection against duplicates.

---

## The Next.js Rewrite

The production API requests now use a same-origin frontend path:

```ts
baseURL: "/api",
```

The Next.js rewrite forwards these requests to the backend:

```ts
async rewrites() {
  const apiBase =
    process.env.NODE_ENV === "development"
      ? "http://localhost:3000/api"
      : "https://api.oocak.com/api";

  return [
    {
      source: "/api/:path*",
      destination: `${apiBase}/:path*`
    }
  ];
}
```

This avoids relying on browser requests directly between different origins and simplifies cookie handling.

The rewrite also centralizes the API destination by environment.

---

## Why It Took So Long — The Deployment Pitfalls

### 1. Development and production behaved differently

Cookie behavior, hostnames, rewrites, and deployment environments introduced differences that were not immediately visible during local development.

### 2. `localStorage` masked cookie problems

The old persisted access token made the application appear authenticated after reloads.

Removing persistence exposed problems in the refresh-cookie and bootstrap flows.

### 3. The deployed build did not always match the source

Several deployment problems came from stale build artifacts, local-only commits, and filename-case mismatches.

The deployed output needed to be verified independently of the source code.

### 4. The admin redirect was in a parent layout

The redirect happened before authentication bootstrap completed.

Moving the authentication gate into the parent layout prevented premature redirects.

### 5. OAuth cookie configuration

The OAuth state cookie needed to be available to the callback host. Cookie domain and path configuration had to be consistent across the flow.

### 6. Database uniqueness constraints

Adding database constraints exposed an OAuth login path that did not handle an existing session before inserting a new one.

### 7. Bootstrap ordering

Protected components needed to wait until authentication initialization completed before checking roles and permissions.

### 8. Duplicate refresh requests

Multiple requests could receive 401 responses simultaneously. Sharing a refresh promise prevented unnecessary concurrent refresh attempts within the same application instance.

---

## What We'd Do Differently

1. Test in a production-like environment earlier.
2. Verify cookie domain, path, SameSite, and Secure settings before deployment.
3. Verify deployed build artifacts against the source.
4. Use transactions for multi-statement database writes.
5. Add React Query `enabled` conditions for authentication-dependent queries.
6. Add refresh-token identifier validation and reuse detection.
7. Move OTP storage to Redis or PostgreSQL with expiry and attempt limits.
8. Add tests for concurrent refresh requests and session revocation.

---

## The Security Model, Summarized

| Before                                       | After                                    |
| -------------------------------------------- | ---------------------------------------- |
| Access token persisted in `localStorage`     | Access token stored in memory            |
| Refresh token ID persisted in `localStorage` | Refresh flow uses the `httpOnly` cookie  |
| OTP exposed in JWT payload                   | UUID identifies verification transaction |
| OTP used as its own lookup key               | Separate verification identifier and OTP |
| Password reset issued a real access token    | Separate password-reset purpose          |
| Password update skipped OTP validation       | OTP validation required                  |
| Empty-array database check was incorrect     | Explicit array-length check              |
| Logout expected a removed header             | Cookie-based logout                      |
| In-memory verification records               | Migration to persistent storage remains  |
| Manual authorization headers                 | Centralized Axios interceptor            |
| Authentication checked before bootstrap      | Bootstrap-aware route guards             |

---

## The One-Line Summary

**We replaced persisted client-side authentication state with a memory-only access token and an `httpOnly` refresh cookie, corrected several authentication and verification flaws, introduced database constraints and transactions, and rebuilt the bootstrap and deployment flows. The architecture is substantially improved, with refresh-token binding, reuse detection, and persistent OTP storage remaining important hardening tasks.**

The biggest lesson was that authentication is not just about issuing and verifying JWTs. It involves browser security, client state, server authorization, database consistency, OAuth, and production deployment working together.
