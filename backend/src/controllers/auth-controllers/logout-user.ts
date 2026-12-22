import { Request, Response } from "express";
import { db } from "../../db/db-conn";
import { tokens } from "../../db/schema";
import { eq } from "drizzle-orm";
import jwt from "jsonwebtoken";

export const logout = async (req: Request, res: Response) => {
  const refreshToken = req.cookies.refreshToken;

  if (!refreshToken) {
    res.status(401).json({ message: "No refresh token" });
    return;
  }

  try {
    const payload = jwt.verify(
      refreshToken,
      process.env.REFRESH_JWT_SECRET!,
    ) as { id: number; role: string };

    const userId = payload.id;
    if (typeof userId !== "number") {
      res.status(400).json({ message: "Invalid payload" });
      return;
    }

    await db.delete(tokens).where(eq(tokens.userId, userId)).execute();

    res.clearCookie("refreshToken", {
      httpOnly: true,
      secure: process.env.NODE_ENV !== "development",
      sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
      path: "/",
    });

    res.status(200).json({ message: "Logged out successfully" });
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      // Invalid/expired cookie — clear it anyway so the client isn't stuck
      res.clearCookie("refreshToken", {
        httpOnly: true,
        secure: process.env.NODE_ENV !== "development",
        sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
        path: "/",
      });
      res.status(401).json({ message: "Invalid refresh token" });
      return;
    }
    console.error("Error during logout:", error);
    res.status(500).json({ message: "Error logging out" });
  }
};
