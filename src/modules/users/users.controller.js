import { collections } from "../../config/db.js";
import {
  BLOOD_GROUPS,
  HttpError,
  getPagination,
  paged,
  pickString,
  publicUser,
  toObjectId,
} from "../../utils/http.js";

const ROLES = ["donor", "volunteer", "admin"];
const STATUSES = ["active", "blocked"];

export async function getMe(req, res) {
  const users = await collections.users();
  const user = await users.findOne({ _id: req.user._id });
  res.json(publicUser(user));
}

export async function updateMe(req, res) {
  const { name, image, bloodGroup, district, upazila } = req.body || {};
  const update = {};
  if (name !== undefined) {
    const value = pickString(name, 80);
    if (!value) throw new HttpError(400, "Name is required");
    update.name = value;
  }
  if (image !== undefined) update.image = pickString(image, 500);
  if (bloodGroup !== undefined) {
    if (!BLOOD_GROUPS.includes(bloodGroup)) throw new HttpError(400, "Invalid blood group");
    update.bloodGroup = bloodGroup;
  }
  if (district !== undefined) update.district = pickString(district, 80);
  if (upazila !== undefined) update.upazila = pickString(upazila, 80);
  update.updatedAt = new Date();

  const users = await collections.users();
  const user = await users.findOneAndUpdate(
    { _id: req.user._id },
    { $set: update },
    { returnDocument: "after" }
  );
  res.json(publicUser(user));
}

export async function listUsers(req, res) {
  const { page, limit, skip } = getPagination(req.query);
  const filter = {};
  if (STATUSES.includes(req.query.status)) filter.status = req.query.status;

  const users = await collections.users();
  const [items, total] = await Promise.all([
    users.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).toArray(),
    users.countDocuments(filter),
  ]);
  res.json(paged(items.map(publicUser), total, { page, limit }));
}

export async function updateUserStatus(req, res) {
  const { status } = req.body || {};
  if (!STATUSES.includes(status)) throw new HttpError(400, "Invalid status");
  const _id = toObjectId(req.params.id);
  if (_id.equals(req.user._id)) throw new HttpError(400, "You cannot change your own status");

  const users = await collections.users();
  const user = await users.findOneAndUpdate(
    { _id },
    { $set: { status, updatedAt: new Date() } },
    { returnDocument: "after" }
  );
  if (!user) throw new HttpError(404, "User not found");
  res.json(publicUser(user));
}

export async function updateUserRole(req, res) {
  const { role } = req.body || {};
  if (!ROLES.includes(role)) throw new HttpError(400, "Invalid role");
  const _id = toObjectId(req.params.id);
  if (_id.equals(req.user._id)) throw new HttpError(400, "You cannot change your own role");

  const users = await collections.users();
  const user = await users.findOneAndUpdate(
    { _id },
    { $set: { role, updatedAt: new Date() } },
    { returnDocument: "after" }
  );
  if (!user) throw new HttpError(404, "User not found");
  res.json(publicUser(user));
}

/** Public donor search: active users matching blood group and location. */
export async function searchDonors(req, res) {
  const { bloodGroup, district, upazila } = req.query;
  const filter = { status: { $ne: "blocked" } };
  if (BLOOD_GROUPS.includes(bloodGroup)) filter.bloodGroup = bloodGroup;
  if (district) filter.district = pickString(district, 80);
  if (upazila) filter.upazila = pickString(upazila, 80);

  const users = await collections.users();
  const donors = await users
    .find(filter, {
      projection: { name: 1, email: 1, image: 1, bloodGroup: 1, district: 1, upazila: 1, role: 1 },
    })
    .sort({ name: 1 })
    .limit(60)
    .toArray();

  res.json(
    donors.map((d) => ({
      _id: d._id.toString(),
      name: d.name,
      email: d.email,
      image: d.image || "",
      bloodGroup: d.bloodGroup,
      district: d.district,
      upazila: d.upazila,
    }))
  );
}
