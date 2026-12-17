import { ObjectId } from "mongodb";

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
export const DONATION_STATUSES = ["pending", "inprogress", "done", "canceled"];

export function toObjectId(id) {
  if (!ObjectId.isValid(id)) throw new HttpError(400, "Invalid id");
  return new ObjectId(id);
}

export function getPagination(query, defaultLimit = 10) {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, Number.parseInt(query.limit, 10) || defaultLimit));
  return { page, limit, skip: (page - 1) * limit };
}

export function paged(items, total, { page, limit }) {
  return { items, total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) };
}

export function pickString(value, max = 500) {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, max);
}

/** Shape a Better Auth user document for API responses. */
export function publicUser(user) {
  if (!user) return null;
  return {
    _id: user._id?.toString(),
    name: user.name,
    email: user.email,
    image: user.image || "",
    role: user.role || "donor",
    status: user.status || "active",
    bloodGroup: user.bloodGroup || "",
    district: user.district || "",
    upazila: user.upazila || "",
    createdAt: user.createdAt,
  };
}
