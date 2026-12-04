---
title: "React Native & Expo Engineering"
slug: react-native-expo-engineering
description: Explore React Native and Expo engineering through application architecture, the New Architecture, Expo workflows, EAS Build and Update, navigation, native modules, authentication, mobile security, performance optimization, testing, debugging, and enterprise mobile development.
imageUrl: /images/5.webp
author: O. Ocak
date: 04.12.2026
tags:
  - React Native
  - Expo
  - EAS
  - TypeScript
  - Native Modules
  - OAuth2
  - Mobile Security
  - Performance
  - Testing
published: true
---

**Advanced Engineering Reference | Enterprise Mobile Development | Expo | React Native | iOS | Android**

---

# 1. Understanding the React Native and Expo Ecosystem

## 1.1 What is React Native?

React Native is a framework for building native mobile applications using JavaScript or TypeScript and React.

Unlike a traditional web application, React Native does not render HTML elements inside a WebView.

For example:

```tsx
import { View, Text, Pressable } from "react-native";

export default function WelcomeScreen() {
  return (
    <View>
      <Text>Welcome</Text>

      <Pressable onPress={() => console.log("Pressed")}>
        <Text>Continue</Text>
      </Pressable>
    </View>
  );
}
```

The React Native renderer translates the component tree into native platform views.

| React Native | iOS                         | Android                     |
| ------------ | --------------------------- | --------------------------- |
| View         | UIView                      | Android View                |
| Text         | Native text rendering       | TextView                    |
| Pressable    | Native interaction handling | Native interaction handling |
| ScrollView   | UIScrollView                | ScrollView                  |
| Image        | UIImageView-based rendering | ImageView-based rendering   |

React Native gives developers a shared application layer while allowing platform-specific implementations when necessary.

## 1.2 What is Expo?

Expo is a framework and development platform built on React Native.

It provides:

- Development tools.
- Expo SDK APIs.
- Native module integration.
- Project configuration.
- Development builds.
- EAS Build.
- EAS Update.
- Expo Router.
- Configuration plugins.
- Application deployment workflows.

Expo does not replace React Native's underlying architecture.

Think of the relationship like this:

```text
             Your Application
                    |
              React Native
                    |
          ---------------------
          |                   |
       iOS Native         Android Native
          |                   |
        Swift               Kotlin
          |                   |
          ---------------------
                    |
              Mobile OS

             Expo provides
       tooling, SDKs and services
       around this architecture
```

## 1.3 Expo vs React Native CLI

Both approaches use React Native.

| Area                      | Expo                      | React Native CLI                       |
| ------------------------- | ------------------------- | -------------------------------------- |
| Application framework     | React Native              | React Native                           |
| Development tooling       | Integrated Expo tooling   | Community/native tooling               |
| Native development        | Supported                 | Supported                              |
| Swift/Kotlin modules      | Supported                 | Supported                              |
| Build management          | EAS Build or local builds | Local or custom CI                     |
| OTA updates               | EAS Update                | Requires an OTA solution               |
| Native project management | Can use CNG               | Direct native project management       |
| Configuration plugins     | Supported                 | Not part of the standard Expo workflow |
| Expo Go                   | Available                 | Not applicable                         |

Expo is not limited to prototypes or small applications. It can be used for production enterprise applications.

React Native CLI may be preferable when an application has extensive existing native projects, custom build infrastructure, or requirements that are easier to manage directly in Xcode and Gradle.

**Interview question: Why would an enterprise choose Expo?**

An enterprise may choose Expo to standardize application development, simplify native dependency management, automate builds, distribute compatible JavaScript updates, and reduce the maintenance burden of separate platform workflows.

The decision should be based on project requirements rather than the assumption that Expo is inherently more or less secure or performant.

---

# 2. Project Setup and Expo Architecture

## 2.1 Creating an Expo application

Start a project:

```bash
npx create-expo-app@latest BankingApp
cd BankingApp
```

Start Metro:

```bash
npx expo start
```

Install a dependency:

```bash
npx expo install expo-secure-store
```

Run native projects locally:

```bash
npx expo run:ios
npx expo run:android
```

Create native projects:

```bash
npx expo prebuild
```

Regenerate native projects:

```bash
npx expo prebuild --clean
```

Be careful with `--clean`: native changes that are not represented in configuration or config plugins can be lost when native directories are regenerated.

## 2.2 Expo project structure

A scalable application could use this structure:

```text
BankingApp/
│
├── app/
│   ├── _layout.tsx
│   ├── index.tsx
│   │
│   ├── (auth)/
│   │   ├── _layout.tsx
│   │   ├── login.tsx
│   │   └── verification.tsx
│   │
│   └── (app)/
│       ├── _layout.tsx
│       ├── dashboard.tsx
│       ├── accounts.tsx
│       └── transfers.tsx
│
├── src/
│   ├── api/
│   │   ├── client.ts
│   │   └── endpoints.ts
│   │
│   ├── components/
│   ├── features/
│   │   ├── authentication/
│   │   ├── accounts/
│   │   └── transfers/
│   │
│   ├── hooks/
│   ├── services/
│   ├── store/
│   ├── types/
│   ├── utils/
│   └── constants/
│
├── assets/
├── plugins/
├── app.json
├── eas.json
├── package.json
└── tsconfig.json
```

The `app` directory contains file-based routes. The `src` directory contains application logic and reusable functionality.

A feature-based structure is useful when multiple developers work on different application areas.

## 2.3 App configuration

An example `app.json`:

```json
{
  "expo": {
    "name": "BankingApp",
    "slug": "banking-app",
    "version": "1.0.0",
    "scheme": "bankingapp",
    "ios": {
      "bundleIdentifier": "com.example.bankingapp"
    },
    "android": {
      "package": "com.example.bankingapp"
    },
    "plugins": ["expo-secure-store", "expo-local-authentication"]
  }
}
```

Important configuration properties:

- `name`: application display name.
- `slug`: Expo project identifier.
- `version`: application version.
- `scheme`: custom deep-link scheme.
- `bundleIdentifier`: iOS application identifier.
- `package`: Android application identifier.
- `plugins`: native configuration plugins.

For more complex projects, use `app.config.ts`:

```ts
import type { ExpoConfig } from "expo/config";

const config: ExpoConfig = {
  name: "BankingApp",
  slug: "banking-app",
  scheme: "bankingapp",
  version: "1.0.0",
  extra: {
    environment: process.env.APP_ENV ?? "development",
  },
};

export default config;
```

Remember that values included in client application configuration are not automatically secret.

---

# 3. React Native Application Architecture

## 3.1 Separation of concerns

A well-structured mobile application separates:

1. Presentation.
2. Application state.
3. Business logic.
4. Networking.
5. Persistence.
6. Platform-specific functionality.

Example:

```text
              UI Components
                    |
               Custom Hooks
                    |
             Feature Services
                    |
              API Client
                    |
              Backend API
```

For example, a transfer screen should not contain every networking, validation, authentication, and business rule directly inside its component.

Instead:

```tsx
function TransferScreen() {
  const { mutate, isPending } = useCreateTransfer();

  function handleTransfer() {
    mutate({
      amount: 100,
      destinationAccount: "123456",
    });
  }

  return (
    <Pressable disabled={isPending} onPress={handleTransfer}>
      <Text>{isPending ? "Processing..." : "Transfer"}</Text>
    </Pressable>
  );
}
```

The hook handles application behavior:

```tsx
function useCreateTransfer() {
  return useMutation({
    mutationFn: createTransfer,
  });
}
```

The API service handles communication:

```ts
export async function createTransfer(payload: TransferRequest) {
  const response = await api.post("/transfers", payload);

  return response.data;
}
```

This separation improves maintainability, testability, and reuse.

## 3.2 Component architecture

A reusable component should have a clear responsibility.

For example:

```tsx
type ButtonProps = {
  title: string;
  disabled?: boolean;
  loading?: boolean;
  onPress: () => void;
};

export function PrimaryButton({
  title,
  disabled = false,
  loading = false,
  onPress,
}: ButtonProps) {
  return (
    <Pressable disabled={disabled || loading} onPress={onPress}>
      <Text>{loading ? "Please wait..." : title}</Text>
    </Pressable>
  );
}
```

Good component design includes:

- Clear props.
- Explicit types.
- Predictable behavior.
- Accessibility.
- Minimal internal business logic.
- Consistent styling.

Avoid creating excessively generic components that make simple functionality difficult to understand.

## 3.3 TypeScript in React Native

TypeScript provides static type checking.

Example:

```ts
type Account = {
  id: string;
  accountNumber: string;
  balance: number;
  currency: string;
};

type ApiResponse<T> = {
  data: T;
  message?: string;
};
```

A typed API function:

```ts
async function getAccounts(): Promise<Account[]> {
  const response = await api.get<ApiResponse<Account[]>>("/accounts");

  return response.data.data;
}
```

Avoid `any` when a proper type can be defined.

Use `unknown` for untrusted data and validate it before using it.

For API responses, runtime validation with a library such as Zod can provide an additional safety layer.

## 3.4 State management

React Native applications commonly use several types of state.

| State type            | Example             | Suitable approach  |
| --------------------- | ------------------- | ------------------ |
| Local UI state        | Modal visibility    | useState           |
| Shared UI state       | Theme               | Context or Zustand |
| Server state          | Account information | TanStack Query     |
| Form state            | Transfer form       | React Hook Form    |
| Sensitive credentials | Refresh token       | Secure storage     |

Do not place everything in a single global store.

A useful separation:

```text
             Application State
                     |
       -----------------------------
       |             |             |
     UI State     Server State   Credentials
       |             |             |
     Zustand     TanStack Query   SecureStore
```

### useState

```tsx
const [visible, setVisible] = useState(false);
```

Suitable for local component state.

### Context API

Suitable for relatively stable application-wide values, such as theme or locale.

Avoid using Context as an automatic replacement for all state management. Broadly changing context values can cause unnecessary renders.

### Zustand

Suitable for lightweight shared client-side state.

```ts
import { create } from "zustand";

type AuthState = {
  authenticated: boolean;
  setAuthenticated: (value: boolean) => void;
};

export const useAuthStore = create<AuthState>((set) => ({
  authenticated: false,

  setAuthenticated: (value) => set({ authenticated: value }),
}));
```

Do not store long-lived secrets in an ordinary Zustand store.

### TanStack Query

Suitable for server state:

- Fetching.
- Caching.
- Refetching.
- Mutations.
- Retry policies.
- Query invalidation.

```tsx
function useAccounts() {
  return useQuery({
    queryKey: ["accounts"],
    queryFn: getAccounts,
    staleTime: 30_000,
  });
}
```

The query cache is not secure storage. Avoid retaining sensitive information longer than necessary, and clear relevant caches on logout.

---

# 4. React Rendering and the React Native New Architecture

## 4.1 How React rendering works

React maintains a description of the UI.

When state changes:

```text
State update
     |
React schedules rendering
     |
New component tree
     |
Reconciliation
     |
Native UI updates
```

Not every state update necessarily causes a complete native screen redraw.

React compares the new tree with the previous one and determines the necessary updates.

## 4.2 React Native's main architectural components

The New Architecture includes:

- JSI.
- TurboModules.
- Fabric.
- Codegen.

### JSI

JavaScript Interface provides a mechanism for JavaScript and native code to interact without relying on the old serialized Bridge communication model.

### TurboModules

A native module system designed for improved integration and more efficient module loading.

### Fabric

The new React Native rendering system.

### Codegen

Generates native code and interfaces from typed specifications for supported native integrations.

Architecture overview:

```text
             JavaScript / React
                     |
                    JSI
                     |
         -------------------------
         |                       |
      Fabric                 TurboModules
         |                       |
    UI Rendering           Native Modules
         |                       |
         -------------------------
                     |
               iOS / Android
```

The old architecture used the asynchronous Bridge, which serialized messages between JavaScript and native code.

The New Architecture changes how those interactions are implemented, but it does not mean every operation is synchronous or that performance problems automatically disappear.

## 4.3 Hermes

Hermes is a JavaScript engine optimized for React Native.

It provides:

- JavaScript execution.
- Bytecode compilation.
- Runtime optimization.
- Memory management.
- Support for modern JavaScript features.

Hermes bytecode is not native CPU machine code.

Metro is the JavaScript bundler. Hermes is the runtime engine.

These are different responsibilities.

## 4.4 Fabric and UI rendering

Fabric is the rendering architecture responsible for coordinating React Native UI rendering with native platform views.

A performance problem can originate in:

- JavaScript execution.
- React rendering.
- Native UI rendering.
- Layout calculation.
- Image decoding.
- Network operations.
- Memory pressure.

Do not assume every slow screen is a JavaScript problem.

---

# 5. Expo Development Workflow

## 5.1 Expo Go

Expo Go is a prebuilt native application containing a defined set of native modules.

It allows developers to run compatible Expo applications without creating a custom native binary for every project change.

However, Expo Go cannot load arbitrary native modules that are not included in its native runtime.

For example, adding a custom Swift module generally requires a custom development build.

## 5.2 Development Builds

A Development Build is a custom native application containing the native dependencies required by your project.

Install the development client:

```bash
npx expo install expo-dev-client
```

Start the application:

```bash
npx expo start --dev-client
```

The development build can connect to Metro and provides development-specific capabilities.

When you add a new native dependency, you generally need to rebuild the native application.

Changing ordinary JavaScript or TypeScript code does not normally require a new native binary.

## 5.3 Continuous Native Generation

CNG is Expo's approach to generating native projects from application configuration.

```text
app.json / app.config.ts
             |
       Config Plugins
             |
        Expo Prebuild
             |
       ios/ and android/
             |
       Native Compilation
             |
       Application Binary
```

CNG allows developers to avoid maintaining every generated native project file manually.

However, it is not mandatory to use CNG.

You can maintain native projects directly when necessary.

## 5.4 Config Plugins

Config plugins modify native project configuration during Prebuild.

Examples include:

- Android manifest changes.
- iOS Info.plist settings.
- Native permission declarations.
- Gradle configuration.
- Xcode project configuration.

A config plugin does not execute as an ordinary runtime JavaScript function inside the application.

It modifies native project configuration before compilation.

A useful distinction:

| Config Plugin                              | Native Module                       |
| ------------------------------------------ | ----------------------------------- |
| Changes native project configuration       | Exposes native functionality        |
| Runs during configuration/Prebuild         | Runs in the compiled application    |
| Configures permissions or project settings | Performs native operations          |
| Does not itself provide a runtime API      | Provides an API to application code |

---

# 6. EAS Build, Update and Production Delivery

## 6.1 What is EAS?

Expo Application Services provides services for application development and delivery.

Important services include:

- EAS Build.
- EAS Submit.
- EAS Update.
- EAS Workflows.

## 6.2 EAS Build

EAS Build creates application binaries for iOS and Android.

Install the CLI:

```bash
npm install -g eas-cli
```

Authenticate:

```bash
eas login
```

Configure the project:

```bash
eas build:configure
```

Create an Android build:

```bash
eas build --platform android
```

Create an iOS build:

```bash
eas build --platform ios
```

## 6.3 Build profiles

Example `eas.json`:

```json
{
  "build": {
    "development": {
      "developmentClient": true,
      "distribution": "internal"
    },
    "preview": {
      "distribution": "internal"
    },
    "production": {
      "autoIncrement": true
    }
  }
}
```

Run a development build:

```bash
eas build --profile development --platform ios
```

Run a preview build:

```bash
eas build --profile preview --platform android
```

Run a production build:

```bash
eas build --profile production --platform all
```

A build profile defines build configuration. It is not simply another name for an operating system.

## 6.4 EAS Update

EAS Update delivers compatible JavaScript bundles and assets to installed applications.

It does not replace the native binary.

For example:

```text
Installed Application
        |
Native Runtime
        |
JavaScript Bundle
        |
Application Features
```

Suppose you fix a JavaScript validation bug.

An OTA update may be appropriate.

Suppose you add a new Swift native module.

An OTA update alone cannot install that native module. A new native binary is required.

## 6.5 Channels, branches and runtime versions

These concepts are important in enterprise environments.

```text
Installed Binary
      |
Embedded Channel
      |
   Branch
      |
 Published Updates
```

- A channel is embedded in a build.
- A channel maps to an update branch.
- A branch contains published updates.
- A runtime version determines whether an update is compatible with a native runtime.

Example:

```bash
eas update --channel preview --message "Preview release"
```

A production application should not accidentally receive an update intended for a development environment.

## 6.6 Runtime version policies

Runtime versions protect applications from incompatible updates.

For example, a binary containing native module version A should not receive a JavaScript update that requires native module version B.

Expo supports runtime version strategies such as:

- `appVersion`
- `nativeVersion`
- `fingerprint`

The fingerprint policy derives compatibility from relevant project inputs.

The exact strategy should match the team's release process.

## 6.7 OTA release strategy

A responsible release workflow:

```text
Developer Change
       |
Code Review
       |
Automated Tests
       |
Preview Build / Update
       |
QA Validation
       |
Release Approval
       |
Controlled Production Rollout
       |
Crash and Error Monitoring
       |
Rollback if Required
```

An OTA update is not a replacement for application-store review when native binary changes are involved.

## 6.8 EAS Submit

EAS Submit uploads application binaries to distribution platforms.

The distinction:

| Service    | Responsibility                 |
| ---------- | ------------------------------ |
| EAS Build  | Creates application binary     |
| EAS Submit | Uploads binary to store        |
| EAS Update | Publishes compatible JS/assets |

---

# 7. Expo Router and Mobile Navigation

## 7.1 File-based routing

Expo Router uses the filesystem to define application routes.

Example:

```text
app/
├── _layout.tsx
├── index.tsx
├── login.tsx
└── accounts/
    ├── index.tsx
    └── [id].tsx
```

This creates routes such as:

```text
/
 /login
 /accounts
 /accounts/123
```

## 7.2 Root layout

```tsx
import { Stack } from "expo-router";

export default function RootLayout() {
  return (
    <Stack>
      <Stack.Screen name="index" options={{ title: "Home" }} />

      <Stack.Screen name="login" options={{ title: "Login" }} />
    </Stack>
  );
}
```

## 7.3 Navigation

```tsx
import { router } from "expo-router";

router.push("/accounts");
```

Replace the current route:

```tsx
router.replace("/login");
```

Navigate with a parameter:

```tsx
router.push({
  pathname: "/accounts/[id]",
  params: { id: "123" },
});
```

Read the parameter:

```tsx
import { useLocalSearchParams } from "expo-router";

const { id } = useLocalSearchParams<{ id: string }>();
```

## 7.4 Authentication navigation

A banking application might use:

```text
                 Application
                      |
                Authentication
                      |
              -----------------
              |               |
          Unauthenticated   Authenticated
              |               |
          Login Screen     Dashboard
              |               |
         Verification      Accounts
                              |
                           Transfers
```

The application can use route groups:

```text
app/
├── (auth)/
│   ├── login.tsx
│   └── verification.tsx
│
└── (app)/
    ├── dashboard.tsx
    └── accounts.tsx
```

Protected routes improve navigation flow, but they do not replace backend authorization.

A user must never gain access to another account merely by navigating to a different URL.

## 7.5 Deep linking

Deep linking allows external applications or websites to open a particular screen.

Example:

```text
bankingapp://accounts/123
```

A custom URL scheme is easy to configure, but custom schemes can be claimed by other applications.

For security-sensitive applications, verified HTTPS links are generally preferable where supported.

### iOS Universal Links

The application and website are associated through the Apple App Site Association file:

```text
https://example.com/.well-known/apple-app-site-association
```

### Android App Links

Android uses an asset links file:

```text
https://example.com/.well-known/assetlinks.json
```

Deep-link security considerations:

- Validate incoming parameters.
- Do not trust a user ID supplied by a link.
- Never place access or refresh tokens in URLs.
- Validate authorization on the backend.
- Validate OAuth state during authentication callbacks.

---

# 8. Networking and API Integration

## 8.1 API communication

A mobile application usually communicates with backend services using HTTPS.

```text
React Native Application
          |
       API Client
          |
         HTTPS
          |
      API Gateway
          |
    Authentication
          |
     Backend API
          |
       Database
```

Common libraries include:

- Fetch API.
- Axios.
- TanStack Query.

## 8.2 Axios instance

```ts
import axios from "axios";

export const api = axios.create({
  baseURL: "https://api.example.com",
  timeout: 15000,
  headers: {
    "Content-Type": "application/json",
  },
});
```

Avoid creating a new Axios instance for every request.

Centralizing configuration makes authentication, timeout and error handling easier to maintain.

## 8.3 Request interceptor

```ts
api.interceptors.request.use(async (config) => {
  const token = await getAccessTokenFromMemory();

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});
```

In this example, `getAccessTokenFromMemory` represents an application-specific token provider.

The access token should not automatically be persisted in insecure local storage.

## 8.4 Response interceptor

A response interceptor can handle common errors:

```ts
api.interceptors.response.use(
  (response) => response,

  async (error) => {
    if (error.response?.status === 401) {
      // Delegate to centralized session handling.
    }

    return Promise.reject(error);
  },
);
```

Do not implement refresh logic by blindly retrying every 401 response.

A 401 can mean:

- Expired access token.
- Invalid token.
- Revoked session.
- Invalid authentication context.

The backend's error contract should distinguish these cases where appropriate.

## 8.5 Token refresh concurrency

Imagine five API requests fail simultaneously because the access token expired.

Without coordination, five refresh requests may be sent.

This can cause race conditions, particularly when refresh-token rotation is enabled.

A single-flight approach ensures that concurrent requests share one refresh operation.

Conceptually:

```text
Request A ----\
Request B -----\
Request C ------> Refresh Manager
Request D -----/       |
Request E ----/        |
                        |
                  One Refresh
                        |
                  New Token
                        |
              Retry eligible requests
```

Example simplified implementation:

```ts
let refreshPromise: Promise<string> | null = null;

async function getFreshAccessToken(): Promise<string> {
  if (!refreshPromise) {
    refreshPromise = refreshAccessToken().finally(() => {
      refreshPromise = null;
    });
  }

  return refreshPromise;
}
```

Production implementation must also handle:

- Refresh failure.
- Revoked sessions.
- Retry limits.
- Request cancellation.
- Logout during refresh.
- Token rotation.
- Requests that must not be retried.
- Multiple application processes where applicable.

Never create an infinite refresh loop.

## 8.6 Request cancellation

A request may become irrelevant when a screen unmounts or a user changes filters.

Use `AbortController` where supported:

```ts
const controller = new AbortController();

fetch(url, {
  signal: controller.signal,
});

// Later:
controller.abort();
```

Cancellation avoids unnecessary work, although it does not guarantee the backend stopped processing a request already received.

## 8.7 Offline handling

Mobile applications frequently experience:

- Intermittent connectivity.
- Network transitions.
- Slow responses.
- Timeouts.
- DNS errors.
- Server outages.

A production application should distinguish network errors from business errors.

For example:

```text
Network Request
      |
   Response?
      |
  -------------
  |           |
 Success     Failure
  |           |
 Update     Classify Error
 UI             |
           --------------
           |            |
       Network       Business
        Error         Error
           |            |
       Retry or      Show useful
       Offline UI    explanation
```

Do not automatically retry non-idempotent operations such as money transfers without a carefully designed idempotency mechanism.

## 8.8 Idempotency

An idempotent operation can be repeated without producing additional unintended effects.

For financial transactions, a client may provide an idempotency key:

```http
POST /transfers
Idempotency-Key: 5b8f7d2a-unique-value
```

The backend must enforce the key and return the result of the original operation for duplicate submissions.

Client-side button disabling is useful but is not a substitute for backend idempotency.

---

# 9. Authentication and Authorization

## 9.1 Authentication vs authorization

Authentication answers:

**Who are you?**

Authorization answers:

**What are you allowed to do?**

For example, a user may successfully authenticate but still be unauthorized to access another customer's bank account.

The backend must enforce authorization for every sensitive operation.

## 9.2 OAuth 2.0 Authorization Code Flow with PKCE

Native mobile applications are public clients.

They cannot reliably protect an embedded client secret.

PKCE protects the authorization-code exchange.

Flow:

```text
Mobile Application
       |
Generate code_verifier
       |
Generate code_challenge
       |
Open Authorization Server
       |
User Authenticates
       |
Authorization Code
       |
Mobile Application
       |
Send code + verifier
       |
Authorization Server
       |
Validate PKCE
       |
Issue Tokens
```

For the S256 method:

\[
\text{code_challenge}
=
\operatorname{BASE64URL}
\left(
\operatorname{SHA256}(\text{code_verifier})
\right)
\]

The application should also validate the OAuth `state` parameter to protect the authorization transaction against CSRF-style attacks.

Use a maintained OAuth/OIDC implementation rather than manually constructing a security-sensitive flow unless there is a compelling reason.

## 9.3 Access and refresh tokens

| Token         | Purpose                                   |
| ------------- | ----------------------------------------- |
| Access token  | Authorizes API requests                   |
| Refresh token | Obtains a new access token                |
| ID token      | Carries identity claims in OpenID Connect |

An ID token is not a general-purpose API access token.

A typical design:

```text
Login
  |
OAuth / Authentication
  |
Access Token + Refresh Token
  |
Access Token in Memory
  |
Refresh Token in Secure Storage
  |
API Requests
  |
Refresh When Necessary
```

Use short-lived access tokens and controlled refresh-token rotation according to the backend's security design.

## 9.4 Secure token storage

### iOS Keychain

The Keychain stores sensitive information using Apple's security services.

### Android Keystore

Android Keystore provides cryptographic key management. Keys can be hardware-backed on supported devices.

### Expo SecureStore

Expo SecureStore offers a cross-platform interface.

Install:

```bash
npx expo install expo-secure-store
```

Store a refresh token:

```ts
import * as SecureStore from "expo-secure-store";

await SecureStore.setItemAsync("refresh_token", refreshToken);
```

Read it:

```ts
const refreshToken = await SecureStore.getItemAsync("refresh_token");
```

Delete it:

```ts
await SecureStore.deleteItemAsync("refresh_token");
```

Important considerations:

- SecureStore is not a database.
- Android encryption relies on Android security mechanisms and platform capabilities.
- Not every device guarantees hardware-backed protection for every stored value.
- iOS Keychain data can persist across application reinstall scenarios depending on the item and platform behavior.
- Avoid logging credentials.
- Define logout and revocation behavior explicitly.

## 9.5 Biometrics

Expo provides `expo-local-authentication`.

Install:

```bash
npx expo install expo-local-authentication
```

Check hardware support:

```ts
import * as LocalAuthentication from "expo-local-authentication";

const hardwareAvailable = await LocalAuthentication.hasHardwareAsync();

const enrolled = await LocalAuthentication.isEnrolledAsync();
```

Authenticate:

```ts
const result = await LocalAuthentication.authenticateAsync({
  promptMessage: "Authenticate to continue",
});

if (result.success) {
  // Continue the protected local workflow.
}
```

A successful biometric prompt does not automatically authenticate the user with the backend.

For stronger transaction approval, biometrics can authorize use of a cryptographic private key.

The backend then verifies the resulting signature.

## 9.6 Certificate pinning

Certificate pinning restricts the certificates or public keys accepted by an application for a particular service.

It can reduce the risk of certain interception attacks, but introduces operational complexity.

Consider:

- Certificate rotation.
- Backup pins.
- Recovery mechanisms.
- Certificate authority changes.
- Debug and test environments.
- Incident response.

Pinning is not a replacement for TLS certificate validation.

It should be implemented only with a well-designed rotation and recovery strategy.

## 9.7 BOLA and IDOR

Broken Object Level Authorization is a major API security concern.

Example:

```http
GET /api/accounts/12345
Authorization: Bearer <valid-token>
```

A malicious user changes the account ID:

```http
GET /api/accounts/67890
Authorization: Bearer <valid-token>
```

If the backend returns another customer's information, authorization is broken.

The mobile application must never be the only layer preventing this attack.

The backend must verify that the authenticated user is authorized to access the requested account.

---

# 10. Banking-Grade Transaction Security

## 10.1 Why login security is not enough

A user who successfully logs in should not automatically be able to perform every sensitive operation without additional controls.

Financial transactions may require:

- Step-up authentication.
- Transaction limits.
- Risk assessment.
- Biometric confirmation.
- Transaction signing.
- Server-side fraud detection.
- Idempotency.
- Audit logging.

## 10.2 Transaction approval architecture

```text
User Initiates Transfer
          |
Application Validates Input
          |
Backend Creates Transaction
          |
Backend Returns Challenge
          |
User Reviews Transaction
          |
Biometric / Device Authentication
          |
Private Key Signs Challenge
          |
Signed Response Sent to Backend
          |
Backend Verifies Signature
          |
Backend Checks Transaction State
          |
Transfer Authorized
```

The exact architecture depends on the bank's authentication and transaction-authorization platform.

## 10.3 Why sign the transaction?

A digital signature can bind approval to a specific transaction.

For example, the signed data may include:

```json
{
  "transactionId": "tx-123",
  "amount": 250.0,
  "currency": "CAD",
  "destination": "account-456",
  "nonce": "server-generated-value",
  "expiresAt": "2026-12-04T18:00:00Z"
}
```

The backend verifies the signature and ensures that the transaction has not been modified or replayed.

The backend must independently validate the transaction details. A mobile client cannot be trusted to enforce transaction rules.

## 10.4 Replay protection

A signed request should not be reusable indefinitely.

Possible controls include:

- Nonces.
- Expiration times.
- Unique transaction identifiers.
- Server-side state.
- One-time challenges.
- Idempotency keys.

A signature alone does not prevent replay.

---

# 11. Native Modules and Platform Integration

## 11.1 What is a native module?

A native module exposes platform functionality to JavaScript.

Examples:

- Biometric authentication.
- Secure hardware operations.
- NFC.
- Bluetooth.
- Device security capabilities.
- Custom camera processing.
- Specialized cryptographic operations.

## 11.2 Expo Modules API

Expo provides an API for building native modules.

Simplified Swift example:

```swift
import ExpoModulesCore

public class CryptoModule: Module {
  public func definition() -> ModuleDefinition {
    Name("CryptoModule")

    Function("getPlatform") {
      return "iOS"
    }
  }
}
```

Simplified Kotlin example:

```kotlin
package expo.modules.cryptomodule

import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class CryptoModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("CryptoModule")

    Function("getPlatform") {
      return "Android"
    }
  }
}
```

The production module also needs correct package registration, native build integration and TypeScript definitions.

## 11.3 Calling a native module

Conceptually:

```ts
import { requireNativeModule } from "expo-modules-core";

const CryptoModule = requireNativeModule("CryptoModule");

const platform = CryptoModule.getPlatform();
```

The module must be compiled into the application's native binary.

It cannot simply be downloaded as ordinary JavaScript.

## 11.4 Native code versus JavaScript

Use JavaScript for:

- Business workflows.
- Application state.
- UI.
- API orchestration.
- Navigation.
- Form validation.

Use native code when:

- The required platform API is not exposed.
- A native library is required.
- Performance or hardware access requires native integration.
- Platform-specific behavior is necessary.

## 11.5 Platform-specific files

React Native supports platform-specific file extensions.

```text
PaymentService.ios.ts
PaymentService.android.ts
```

Or:

```ts
import { Platform } from "react-native";

if (Platform.OS === "ios") {
  // iOS-specific behavior
}
```

Avoid duplicating entire screens when only a small platform-specific operation differs.

## 11.6 Native build troubleshooting

Useful commands:

```bash
npx expo prebuild
npx expo run:ios
npx expo run:android
npx expo start --dev-client
```

Android debugging:

```bash
adb devices
adb logcat
```

iOS debugging:

- Xcode build logs.
- Xcode device console.
- Instruments.
- Crash reports.

Android debugging:

- Android Studio.
- Gradle output.
- Logcat.
- Android Profiler.

Remember that a JavaScript error, native crash, Gradle failure and signing failure require different debugging approaches.

---

# 12. Application Lifecycle and Background Processing

## 12.1 AppState

React Native provides `AppState`.

Common states:

- `active`
- `background`
- `inactive` on iOS transition scenarios

Example:

```tsx
import { AppState } from "react-native";
import { useEffect } from "react";

export function useAppLifecycle() {
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        console.log("Application active");
      }

      if (state === "background") {
        console.log("Application backgrounded");
      }
    });

    return () => subscription.remove();
  }, []);
}
```

Possible banking use cases:

- Refresh session state.
- Require reauthentication after inactivity.
- Refresh dashboard data.
- Clear sensitive UI from view.
- Resume pending workflows.

AppState is not a security boundary.

The backend must still validate session expiration and authorization.

## 12.2 Background tasks

Mobile operating systems restrict background execution.

An application should not assume it can run continuously after the user leaves it.

Background work may be interrupted, delayed or terminated by the operating system.

Use platform-supported background task mechanisms and design work to tolerate interruptions.

For example, a banking application should not rely on a background JavaScript timer to enforce security-sensitive session expiration.

Session policy must also be enforced by the backend and application foreground checks.

## 12.3 Notifications

Expo provides notification APIs through `expo-notifications`.

Install:

```bash
npx expo install expo-notifications
```

Push notifications require platform configuration and credentials.

Security considerations:

- Do not include sensitive account details in notification payloads.
- Validate notification data before navigation.
- Do not treat notification receipt as authorization.
- Consider lock-screen privacy.
- Handle notification taps safely.

A notification should direct the application to retrieve authorized data from the backend rather than contain sensitive financial information.

---

# 13. Permissions and Device Capabilities

## 13.1 Permission workflow

A mobile application should request only the permissions it needs.

```text
Feature Requested
       |
Permission Required?
       |
Explain Purpose
       |
Request Permission
       |
-----------------------
|                     |
Granted              Denied
|                     |
Continue           Graceful UI
```

Examples:

- Camera.
- Location.
- Notifications.
- Biometrics.
- Contacts.
- Microphone.

## 13.2 Permission handling

A permission may be:

- Not requested.
- Granted.
- Denied.
- Restricted.
- Permanently denied or requiring Settings, depending on platform and permission.

Do not assume a permission prompt will always be available.

Users may have previously denied access.

## 13.3 Least privilege

A banking application should not request camera, location or contacts permissions without a clear product requirement.

Least privilege reduces unnecessary access and improves user trust.

---

# 14. React Native Performance Engineering

## 14.1 Identify the source of a performance problem

Start by determining whether the issue is caused by:

- JavaScript execution.
- Excessive React rendering.
- Native rendering.
- Layout.
- Image processing.
- Network latency.
- Memory pressure.

Do not optimize blindly.

## 14.2 React.memo

`React.memo` can prevent unnecessary component rendering when props remain equal.

```tsx
const AccountCard = React.memo(function AccountCard({ account }: Props) {
  return (
    <View>
      <Text>{account.accountNumber}</Text>
    </View>
  );
});
```

It is useful when a component renders frequently and its props are stable.

It is not automatically beneficial for every component.

## 14.3 useMemo

```tsx
const sortedAccounts = useMemo(() => {
  return [...accounts].sort((a, b) => b.balance - a.balance);
}, [accounts]);
```

Use it for calculations where memoization meaningfully reduces work.

Do not use `useMemo` everywhere.

## 14.4 useCallback

```tsx
const handleSelect = useCallback((id: string) => {
  setSelectedId(id);
}, []);
```

It can stabilize callback references, particularly when passed to memoized children.

## 14.5 FlatList vs ScrollView

`ScrollView` renders its content as a scrollable view.

`FlatList` virtualizes large lists by rendering a limited window of items.

| Feature         | ScrollView                    | FlatList                      |
| --------------- | ----------------------------- | ----------------------------- |
| Small content   | Good                          | Good                          |
| Large lists     | Can use substantial memory    | Virtualized                   |
| Item rendering  | All content generally mounted | Windowed rendering            |
| Pagination      | Manual                        | Supports common list patterns |
| Dynamic content | Supported                     | Supported                     |

Example:

```tsx
<FlatList
  data={transactions}
  keyExtractor={(item) => item.id}
  renderItem={({ item }) => <TransactionRow transaction={item} />}
  initialNumToRender={10}
  windowSize={7}
/>
```

Additional tuning options:

- `getItemLayout`
- `maxToRenderPerBatch`
- `updateCellsBatchingPeriod`
- `windowSize`
- `removeClippedSubviews`

Use `removeClippedSubviews` carefully because it can create rendering issues in some layouts.

## 14.6 Image optimization

Large images can consume significant memory.

Consider:

- Correct image dimensions.
- Appropriate compression.
- Caching.
- Lazy loading.
- Avoiding unnecessary duplicate images.
- Using thumbnails in lists.

## 14.7 Animations

React Native supports animations through Animated and other libraries.

The native driver can move supported animation work away from the JavaScript thread.

Example:

```tsx
const opacity = useRef(new Animated.Value(0)).current;

useEffect(() => {
  Animated.timing(opacity, {
    toValue: 1,
    duration: 300,
    useNativeDriver: true,
  }).start();
}, [opacity]);
```

The native driver supports specific properties, particularly transforms and opacity, rather than every layout property.

Reanimated provides more advanced animation capabilities, including worklets that execute on a UI runtime.

## 14.8 Memory management

Watch for:

- Unremoved event listeners.
- Timers that are not cleared.
- Large cached objects.
- Unnecessary image retention.
- Long-lived subscriptions.
- Repeatedly created native resources.

Clean up subscriptions:

```tsx
useEffect(() => {
  const subscription = someEmitter.addListener("event", handler);

  return () => subscription.remove();
}, [handler]);
```

---

# 15. Testing Strategy

## 15.1 Testing pyramid

```text
             E2E Tests
                /\
               /  \
              /    \
       Integration Tests
            /        \
           /          \
        Component Tests
         /              \
        /                \
          Unit Tests
```

A healthy testing strategy uses many focused unit and component tests, supported by integration and end-to-end tests.

## 15.2 Unit testing

Jest is commonly used for JavaScript and TypeScript tests.

Example:

```ts
function calculateTotal(amount: number, fee: number) {
  return amount + fee;
}

test("calculates total", () => {
  expect(calculateTotal(100, 5)).toBe(105);
});
```

## 15.3 Component testing

React Native Testing Library tests component behavior.

Example:

```tsx
import { render, screen, fireEvent } from "@testing-library/react-native";

test("button invokes callback", () => {
  const onPress = jest.fn();

  render(<PrimaryButton title="Continue" onPress={onPress} />);

  fireEvent.press(screen.getByText("Continue"));

  expect(onPress).toHaveBeenCalled();
});
```

Test behavior rather than implementation details.

## 15.4 Integration testing

Integration tests validate that multiple parts work together.

Examples:

- Login form plus authentication service.
- API client plus token refresh.
- Account screen plus query cache.
- Secure storage plus session restoration.

## 15.5 End-to-end testing

Tools include:

- Maestro.
- Detox.

An E2E test might:

1. Launch the application.
2. Enter test credentials.
3. Complete authentication.
4. Open the dashboard.
5. Open an account.
6. Verify account details.

E2E tests are useful for critical user journeys but can be slower and more fragile than unit tests.

## 15.6 Security testing

For a banking application, test:

- Expired access tokens.
- Invalid refresh tokens.
- Refresh-token replay.
- Logout and revocation.
- Unauthorized account access.
- Deep-link manipulation.
- Session expiration.
- Permission denial.
- Sensitive information in logs.
- Duplicate transaction submissions.
- Background/foreground transitions.

A successful login test does not prove that API authorization is correct.

---

# 16. Debugging and Production Monitoring

## 16.1 Debugging layers

```text
        Application Problem
                |
       ---------------------
       |         |         |
    JavaScript  Native   Network
       |         |         |
     Metro     Xcode     API Logs
              Gradle
```

Use the appropriate tool for the failure.

### JavaScript debugging

- React Native DevTools.
- Metro.
- Source maps.
- Console logs.
- React component inspection.

### iOS debugging

- Xcode.
- Device console.
- Instruments.
- Native crash reports.

### Android debugging

- Android Studio.
- Logcat.
- Gradle.
- Android Profiler.

## 16.2 Production monitoring

Common monitoring solutions include:

- Sentry.
- Firebase Crashlytics.
- Platform-specific crash reporting.
- Backend observability platforms.

Useful metrics:

- Crash-free sessions.
- Application startup time.
- API latency.
- Network failure rate.
- Authentication failure rate.
- Transaction workflow failure rate.
- Memory usage.
- ANR rate on Android.

## 16.3 Logging security

Never log:

- Access tokens.
- Refresh tokens.
- Passwords.
- One-time passwords.
- Private keys.
- Full payment or account details.
- Sensitive personal information.

Logs should be structured, sanitized and useful for debugging.

---

# 17. CI/CD and Release Engineering

## 17.1 Typical mobile CI/CD workflow

```text
          Git Push
             |
        Pull Request
             |
       Code Review
             |
       Lint + Typecheck
             |
          Tests
             |
       Build Validation
             |
        Preview Build
             |
       QA / Approval
             |
      Production Build
             |
       Store Submission
             |
       Release Monitoring
```

## 17.2 GitHub Actions example

Simplified workflow:

```yaml
name: Mobile CI

on:
  pull_request:
  push:
    branches:
      - main

jobs:
  validate:
    runs-on: ubuntu-latest

    steps:
      - uses: actions/checkout@v4

      - uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: npm

      - run: npm ci
      - run: npx tsc --noEmit
      - run: npm test -- --runInBand
```

This is a basic validation workflow, not a complete mobile release pipeline.

A production pipeline may also need:

- Platform build runners.
- EAS credentials.
- Signing configuration.
- Secret management.
- Dependency auditing.
- Artifact retention.
- Approval gates.
- Store submission.
- OTA release controls.

## 17.3 Versioning

Mobile versioning involves several different concepts:

- Application version.
- iOS build number.
- Android version code.
- Expo runtime version.
- Native dependency versions.

They serve different purposes.

A new JavaScript update does not necessarily require an application version increment, while a store-distributed binary release normally requires appropriate build/version metadata.

## 17.4 Release safety

A production release should include:

- Testing on physical devices.
- Compatibility validation.
- Controlled rollout.
- Monitoring.
- Rollback strategy.
- Incident ownership.
- Release notes.

Never assume that a successful local development build proves production readiness.

---

# 18. Accessibility and User Experience

Accessibility is part of engineering quality, not merely visual design.

Important React Native considerations:

- `accessibilityLabel`
- `accessibilityRole`
- `accessibilityHint`
- Screen-reader behavior.
- Touch target size.
- Text scaling.
- Contrast.
- Keyboard navigation where applicable.
- Dynamic content announcements.

Example:

```tsx
<Pressable
  accessibilityRole="button"
  accessibilityLabel="View account details"
  accessibilityHint="Opens your account information"
  onPress={handlePress}
>
  <Text>View Account</Text>
</Pressable>
```

Banking applications should be usable by customers with different accessibility needs.

---

# 19. Application Configuration and Environment Management

## 19.1 Environment separation

Common environments:

```text
Development
     |
   Testing
     |
   Staging
     |
 Production
```

Different environments may use different:

- API base URLs.
- OAuth clients.
- Backend services.
- Analytics settings.
- Feature flags.

Do not embed private API keys or credentials in a client application.

## 19.2 EXPO_PUBLIC variables

Example:

```env
EXPO_PUBLIC_API_URL=https://api.example.com
```

Use:

```ts
const API_URL = process.env.EXPO_PUBLIC_API_URL;
```

Anything prefixed with `EXPO_PUBLIC_` is intended to be available to client-side application code.

It must not contain secrets.

EAS environment variables and build-time secrets need to be handled according to their visibility and usage. A secret used during compilation can still become exposed if it is embedded in the application bundle.

## 19.3 Feature flags

Feature flags allow controlled activation of functionality.

Example:

```ts
if (featureFlags.newTransferFlow) {
  // New experience
} else {
  // Existing experience
}
```

For banking applications, feature flags should not be treated as authorization controls.

The backend must still enforce access to sensitive operations.

---

# 20. Offline Data and Persistence

## 20.1 Different storage choices

| Storage        | Appropriate use           |
| -------------- | ------------------------- |
| useState       | Temporary UI state        |
| Zustand        | Shared client state       |
| TanStack Query | Server-state cache        |
| AsyncStorage   | Non-sensitive persistence |
| SecureStore    | Sensitive small values    |
| SQLite         | Structured local data     |

Never assume AsyncStorage is encrypted secure storage.

## 20.2 Offline-first considerations

A mobile application may need to support:

- Cached account summaries.
- Recently viewed content.
- Offline transaction history.
- Pending non-sensitive actions.

However, financial operations require special care.

An application should not represent an offline transfer as completed before the backend confirms it.

## 20.3 Cache invalidation

When the user logs out:

- Clear authentication state.
- Remove refresh credentials.
- Clear sensitive query caches.
- Cancel outstanding requests.
- Remove user-specific persisted data.
- Reset navigation to the unauthenticated flow.

A useful logout sequence:

```text
Logout Requested
       |
Backend Session Revocation
       |
Clear Secure Credentials
       |
Clear In-Memory Tokens
       |
Clear Query Cache
       |
Cancel Requests
       |
Reset Application State
       |
Navigate to Login
```

The exact order depends on whether the backend is reachable and the session architecture. Local cleanup must still happen if network revocation fails.

---

# 21. Common Enterprise Engineering Scenarios

These scenarios are particularly useful for senior-level interviews.

## Scenario 1: Five API requests receive 401 simultaneously

**Question:** How would you prevent five refresh-token requests?

**Answer:**

Use a centralized refresh manager with a single-flight promise or equivalent synchronization mechanism.

All eligible requests wait for the same refresh operation. When it succeeds, retry requests once with the new access token.

Handle refresh failure centrally and prevent infinite retries.

## Scenario 2: A new native module is added

**Question:** Can you deploy it using EAS Update?

**Answer:**

No. EAS Update distributes compatible JavaScript bundles and assets. A new native module changes the native runtime and normally requires a new binary.

The application must be rebuilt and distributed through the appropriate channel.

## Scenario 3: An application works in Expo Go but fails in production

**Possible causes:**

- Native dependency missing from the production build.
- Incorrect app configuration.
- Different environment variables.
- Signing or entitlement issue.
- Runtime version mismatch.
- Production-only initialization problem.
- Platform permission configuration.

**Approach:**

Reproduce using a development or preview build that matches the production native dependencies, inspect native logs and compare configuration.

## Scenario 4: A transaction list becomes slow

**Possible causes:**

- Rendering too many rows.
- Expensive calculations inside render.
- Unstable callbacks.
- Large images.
- Excessive state updates.
- Poor pagination.
- Repeated network requests.

**Approach:**

Profile first, use FlatList, optimize row rendering, paginate data and avoid unnecessary computations.

## Scenario 5: A user changes an account ID in a request

**Question:** How do you protect the account?

**Answer:**

The backend must enforce object-level authorization for the authenticated user and requested account.

The mobile application can improve the user experience but cannot be trusted to enforce access control.

## Scenario 6: A refresh token is compromised

**Answer:**

The backend should revoke or invalidate the affected session, rotate refresh tokens where appropriate, and detect token reuse.

The application should clear local credentials and require reauthentication.

The incident response process may also require revoking related sessions.

## Scenario 7: A user backgrounds the app during a transfer

**Answer:**

The application must not assume that the transfer was cancelled or completed.

When returning to the foreground, it should retrieve the transaction's authoritative status from the backend.

The backend should handle idempotency and transaction state transitions.

## Scenario 8: A production OTA update introduces a crash

**Answer:**

First assess the affected runtime and rollout. Stop further rollout, investigate telemetry and use the supported rollback or corrective update mechanism.

If the issue requires native changes, publish a new binary.

OTA rollback cannot repair every native crash.

---

# 22. Advanced Interview Questions and Answers

## Expo and architecture

**Q1. Is Expo a replacement for React Native?**

No. Expo is built on React Native and provides tooling, APIs and services around it.

**Q2. Can Expo use native Swift and Kotlin code?**

Yes. Expo applications can integrate native modules, including custom native code.

**Q3. What is the difference between Expo Go and a Development Build?**

Expo Go contains a predefined native runtime. A Development Build contains the project's compiled native dependencies.

**Q4. What is CNG?**

Continuous Native Generation creates native projects from application configuration and config plugins.

**Q5. What happens if you add a new native dependency?**

The native application generally needs to be rebuilt so the dependency is included in the binary.

## EAS

**Q6. What does EAS Build do?**

It creates native application binaries.

**Q7. What does EAS Update do?**

It distributes compatible JavaScript bundles and assets.

**Q8. What is a runtime version?**

It identifies the native runtime compatibility required by an update.

**Q9. Can OTA updates install new Swift code?**

No. Native code requires a new native binary.

**Q10. What is the difference between a channel and a branch?**

A channel is embedded in a binary and points to an update branch. A branch contains published updates.

## React Native

**Q11. What is JSI?**

The JavaScript Interface is the mechanism that allows JavaScript and native code to interact in the New Architecture.

**Q12. What is Fabric?**

Fabric is React Native's rendering system.

**Q13. What are TurboModules?**

They are the New Architecture's native module system.

**Q14. What is Hermes?**

Hermes is a JavaScript engine optimized for React Native.

**Q15. Is React Native a WebView?**

No. React Native renders native platform UI components.

## Security

**Q16. Why does a native mobile application use PKCE?**

Native applications are public clients and cannot reliably protect embedded client secrets. PKCE protects the authorization-code exchange.

**Q17. Is SecureStore enough to secure a banking application?**

No. Secure storage is one layer. The application also needs secure authentication, backend authorization, TLS, session management, transaction controls and secure coding practices.

**Q18. Does biometric authentication prove the user's identity to the backend?**

Not by itself. Local biometric authentication can unlock a local operation or authorize key use. The backend needs an appropriate authentication or cryptographic verification mechanism.

**Q19. What is BOLA?**

Broken Object Level Authorization occurs when an API fails to verify whether the authenticated user is authorized to access a particular object.

**Q20. Does certificate pinning eliminate MITM attacks?**

No. It can reduce some interception risks, but implementation, rotation and recovery must be carefully managed.

## Performance and testing

**Q21. When should you use FlatList?**

For larger or dynamically sized collections where virtualization is useful.

**Q22. Should every component use React.memo?**

No. Memoization has costs and should be used when profiling shows it provides value.

**Q23. What is the difference between unit and E2E testing?**

Unit tests validate small isolated pieces. E2E tests validate complete user workflows through the application.

**Q24. How would you investigate a native crash?**

Use platform-native tools such as Xcode, Instruments, Android Studio and Logcat, along with production crash reports.

**Q25. How would you debug a slow screen?**

Measure the problem first, identify whether the bottleneck is JavaScript, React rendering, native UI, networking or memory, and optimize the actual source.

---

# 23. Practical Engineering Exercises

Reading about these topics is not enough. Implementing them will make the knowledge much stronger.

## Exercise 1: Create a banking application

Create:

- Login screen.
- Verification screen.
- Dashboard.
- Account list.
- Account details.
- Transaction history.

Use Expo Router and TypeScript.

## Exercise 2: Implement authentication

Implement:

- OAuth 2.0 Authorization Code Flow with PKCE.
- Access token in memory.
- Refresh token in SecureStore.
- Centralized API client.
- Single-flight token refresh.
- Logout and session cleanup.

Use a test backend or mock authentication server.

## Exercise 3: Build an EAS pipeline

Implement:

- Development build.
- Preview build.
- Production build profile.
- Separate update channels.
- Runtime version policy.
- Preview OTA update.
- Production update with controlled rollout.

Document which changes require a binary rebuild.

## Exercise 4: Implement native integration

Create a simple Expo native module with:

- A Swift implementation.
- A Kotlin implementation.
- A TypeScript interface.
- A Development Build.
- A test demonstrating the native function.

## Exercise 5: Secure a transaction workflow

Implement a simulated transfer flow with:

- Transaction creation.
- Server challenge.
- User confirmation.
- Idempotency key.
- Transaction status retrieval.
- Duplicate submission handling.

Do not use real banking credentials or financial accounts.

## Exercise 6: Performance optimization

Create a list containing at least 1,000 mock transactions.

Measure:

- Initial rendering.
- Scrolling performance.
- Memory behavior.
- Re-render frequency.

Compare ScrollView and FlatList.

## Exercise 7: Automated testing

Write tests for:

- Login validation.
- API error handling.
- Token refresh.
- Logout.
- Account rendering.
- Transfer submission.
- Duplicate transaction prevention.

Add at least one end-to-end workflow.

---

# 24. Final Engineering Checklist

Use this checklist when reviewing your understanding.

## React Native

- [ ] Explain React Native rendering.
- [ ] Explain the New Architecture.
- [ ] Understand JSI, Fabric and TurboModules.
- [ ] Understand Hermes and Metro.
- [ ] Build reusable typed components.
- [ ] Understand hooks and rendering behavior.
- [ ] Choose appropriate state-management tools.
- [ ] Optimize large lists and complex screens.

## Expo

- [ ] Create an Expo project.
- [ ] Configure app.json or app.config.ts.
- [ ] Understand Expo Go limitations.
- [ ] Create a Development Build.
- [ ] Understand Prebuild and CNG.
- [ ] Understand Config Plugins.
- [ ] Integrate a native dependency.
- [ ] Use Expo Router and deep linking.

## EAS

- [ ] Configure EAS Build.
- [ ] Create development, preview and production profiles.
- [ ] Understand signing credentials.
- [ ] Configure update channels.
- [ ] Understand branches and runtime versions.
- [ ] Publish a compatible OTA update.
- [ ] Understand rollback and binary rebuild requirements.

## Security

- [ ] Explain OAuth 2.0 and PKCE.
- [ ] Distinguish access, refresh and ID tokens.
- [ ] Understand Keychain, Keystore and SecureStore.
- [ ] Implement centralized token refresh.
- [ ] Understand biometric authentication.
- [ ] Explain certificate pinning trade-offs.
- [ ] Understand BOLA/IDOR.
- [ ] Explain transaction signing and replay protection.
- [ ] Avoid exposing secrets in application bundles and logs.

## Production Engineering

- [ ] Implement API error handling.
- [ ] Handle offline and interrupted workflows.
- [ ] Understand AppState.
- [ ] Implement automated tests.
- [ ] Debug iOS and Android native issues.
- [ ] Understand CI/CD.
- [ ] Monitor crashes and application performance.
- [ ] Design safe release and rollback workflows.

---

# 25. How to Approach a Senior React Native / Expo Interview

For an enterprise React Native role, interviewers are not only evaluating whether you know the APIs.

They are evaluating whether you can make sound engineering decisions.

When answering a technical question, structure your response around:

1. **Requirement:** What problem are we solving?
2. **Architecture:** Which components and services are involved?
3. **Implementation:** How would you implement it?
4. **Security:** What could go wrong?
5. **Failure handling:** What happens when the network, native module or service fails?
6. **Testing:** How would you verify the implementation?
7. **Production:** How would you release and monitor it?

For example, if asked how you would implement secure mobile authentication, don't stop at saying you would use JWT and SecureStore.

Explain:

- OAuth Authorization Code Flow with PKCE.
- Access-token lifetime.
- Refresh-token rotation.
- Secure credential storage.
- Concurrent refresh handling.
- Session revocation.
- Backend authorization.
- Logout behavior.
- Deep-link validation.
- Testing and monitoring.

That demonstrates engineering understanding rather than familiarity with package names.

## Final perspective

React Native and Expo engineering is broader than building screens. A production mobile engineer must understand the interaction between JavaScript, native platforms, networking, authentication, application lifecycle, build systems, deployment and production monitoring.

The six earlier articles establish the foundations. This comprehensive guide expands into the practical architecture and enterprise scenarios that connect those foundations.

**Target coverage:** approximately 90% of the major React Native / Expo engineering topics relevant to a broad technical interview. It is not an exhaustive reference to every Expo SDK package, native API or company-specific architecture.

The remaining work is practical: build, debug, test, explain and defend the engineering decisions in a working application.
