import type { NextFunction, Request, Response } from "express";
import { errors, jwtVerify, SignJWT } from "jose";
import { config, constantTimeEqual } from "./config.js";
import { ApiError } from "./errors.js";

export interface AuthenticatedUser {
  userId: string;
  username: string;
}

const secret = new TextEncoder().encode(config.jwtSecret);
const cookieOptions = {
  httpOnly: true,
  sameSite: "strict" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
};

export const issueSession = async (): Promise<string> =>
  new SignJWT({
    username: config.seedUsername,
    userId: config.seedUserId,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(config.seedUserId)
    .setIssuedAt()
    .setExpirationTime("8h")
    .sign(secret);

export const setSessionCookie = (response: Response, token: string): void => {
  response.cookie(config.cookieName, token, {
    ...cookieOptions,
    maxAge: 8 * 60 * 60 * 1000,
  });
};

export const clearSessionCookie = (response: Response): void => {
  response.clearCookie(config.cookieName, cookieOptions);
};

export const verifyCredentials = (username: unknown, password: unknown): boolean =>
  typeof username === "string" &&
  typeof password === "string" &&
  constantTimeEqual(username, config.seedUsername) &&
  constantTimeEqual(password, config.seedPassword);

export const authenticate = async (
  request: Request,
  _response: Response,
  next: NextFunction,
): Promise<void> => {
  const token = request.cookies?.[config.cookieName];
  if (typeof token !== "string") {
    next(new ApiError(401, "UNAUTHORIZED", "Authentication required"));
    return;
  }
  try {
    const { payload } = await jwtVerify(token, secret, { algorithms: ["HS256"] });
    if (
      typeof payload.userId !== "string" ||
      typeof payload.username !== "string" ||
      payload.userId !== payload.sub
    ) {
      next(new ApiError(401, "UNAUTHORIZED", "Authentication required"));
      return;
    }
    request.user = { userId: payload.userId, username: payload.username };
    next();
  } catch (error) {
    if (error instanceof errors.JOSEError) {
      next(new ApiError(401, "UNAUTHORIZED", "Authentication required"));
      return;
    }
    next(error);
  }
};
