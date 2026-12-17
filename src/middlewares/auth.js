import { createRemoteJWKSet, jwtVerify } from "jose";
import { env } from "../config/env.js";
import { collections } from "../config/db.js";
import { HttpError } from "../utils/http.js";

// Keys are fetched from the Next.js app (Better Auth JWT plugin) and cached.
const JWKS = createRemoteJWKSet(new URL(env.jwksUrl), {
  cooldownDuration: 30_000,
  cacheMaxAge: 10 * 60_000,
});

/** Verifies the Bearer JWT and loads the current user (with fresh role and status). */
export async function verifyToken(req, _res, next) {
  const header = req.headers.authorization || "";
  const [scheme, token] = header.split(" ");
  if (scheme !== "Bearer" || !token) {
    return next(new HttpError(401, "Unauthorized: missing token"));
  }

  let payload;
  try {
    ({ payload } = await jwtVerify(token, JWKS));
  } catch {
    return next(new HttpError(401, "Unauthorized: invalid or expired token"));
  }

  const users = await collections.users();
  const user = await users.findOne({ email: payload.email });
  if (!user) return next(new HttpError(401, "Unauthorized: user not found"));

  req.user = {
    _id: user._id,
    name: user.name,
    email: user.email,
    image: user.image,
    role: user.role || "donor",
    status: user.status || "active",
  };
  next();
}

/** Allows the request only when the user's role is in the list. */
export const allowRoles =
  (...roles) =>
  (req, _res, next) => {
    if (!roles.includes(req.user?.role)) {
      return next(new HttpError(403, "Forbidden: insufficient role"));
    }
    next();
  };

export function requireActive(req, _res, next) {
  if (req.user?.status !== "active") {
    return next(new HttpError(403, "Your account is blocked. Please contact an admin."));
  }
  next();
}
