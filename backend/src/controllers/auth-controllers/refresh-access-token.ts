import { Request, Response } from "express";
import jwt from "jsonwebtoken";
import { randomUUID } from "node:crypto";
import { db } from "../../db/db-conn";
import { tokens } from "../../db/schema";
import { eq } from "drizzle-orm";

export const getAccessToken = async (
  req: Request,
  res: Response,
): Promise<void> => {
  // CHANGED: no header — read the cookie only
  const refreshToken = req.cookies.refreshToken;

  if (!refreshToken) {
    res.status(401).json({ message: "No refresh token" });
    return;
  }

  try {
    // CHANGED: verify the cookie up front (await promisified), so we can
    // use userId to look up the session row
    const payload = await new Promise<any>((resolve, reject) => {
      jwt.verify(
        refreshToken,
        process.env.REFRESH_JWT_SECRET!,
        (
          err: jwt.VerifyErrors | null,
          decoded: string | jwt.JwtPayload | undefined,
        ) => {
          if (err) reject(err);
          else resolve(decoded);
        },
      );
    });

    const userId = payload.id;
    const role = payload.role;

    if (typeof userId !== "number") {
      res.status(400).json({ message: "Invalid payload ID" });
      return;
    }

    // CHANGED: lookup by userId (not tokenId). Check .length, not truthiness.
    const rows = await db
      .select()
      .from(tokens)
      .where(eq(tokens.userId, userId))
      .execute();

    if (rows.length === 0) {
      res.status(403).json({ message: "Session revoked" });
      return;
    }

    // Rotate tokens
    const newRefreshToken = jwt.sign(
      { id: userId, role },
      process.env.REFRESH_JWT_SECRET!,
      { expiresIn: "5d" },
    );

    const newRefreshTokenId = randomUUID();

    const newAccessToken = jwt.sign(
      { id: userId, role },
      process.env.ACCESS_JWT_SECRET!,
      { expiresIn: "15m" },
    );

    await db.transaction(async (tx) => {
      await tx.delete(tokens).where(eq(tokens.userId, userId)).execute();
      await tx.insert(tokens).values({
        userId,
        tokenId: newRefreshTokenId,
      });
    });

    res.setHeader("Authorization", `Bearer ${newAccessToken}`);
    res.setHeader("Refresh-Token-ID", newRefreshTokenId);

    res.cookie("refreshToken", newRefreshToken, {
      httpOnly: process.env.NODE_ENV !== "development",
      secure: process.env.NODE_ENV !== "development",
      maxAge: 5 * 24 * 60 * 60 * 1000,
      sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
    });

    res.json({ message: "Tokens refreshed successfully" });
  } catch (error) {
    // CHANGED: distinguish JWT errors (401) from server errors (500)
    if (error instanceof jwt.JsonWebTokenError) {
      res.status(401).json({ message: "Invalid refresh token" });
      return;
    }
    console.error("Error refreshing access token:", error);
    res.status(500).json({ message: "Error refreshing access token" });
  }
};
