import { collections } from "../../config/db.js";
import {
  BLOOD_GROUPS,
  DONATION_STATUSES,
  HttpError,
  getPagination,
  paged,
  pickString,
  toObjectId,
} from "../../utils/http.js";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^\d{2}:\d{2}$/;

/** Validates the editable fields of a donation request. */
function readRequestBody(body = {}) {
  const data = {
    recipientName: pickString(body.recipientName, 80),
    recipientDistrict: pickString(body.recipientDistrict, 80),
    recipientUpazila: pickString(body.recipientUpazila, 80),
    hospitalName: pickString(body.hospitalName, 150),
    fullAddress: pickString(body.fullAddress, 200),
    bloodGroup: body.bloodGroup,
    donationDate: pickString(body.donationDate, 10),
    donationTime: pickString(body.donationTime, 5),
    requestMessage: pickString(body.requestMessage, 1500),
  };
  const missing = Object.entries(data)
    .filter(([, value]) => !value)
    .map(([key]) => key);
  if (missing.length) throw new HttpError(400, `Missing fields: ${missing.join(", ")}`);
  if (!BLOOD_GROUPS.includes(data.bloodGroup)) throw new HttpError(400, "Invalid blood group");
  if (!DATE_RE.test(data.donationDate)) throw new HttpError(400, "Invalid donation date");
  if (!TIME_RE.test(data.donationTime)) throw new HttpError(400, "Invalid donation time");
  return data;
}

function serialize(doc) {
  return doc ? { ...doc, _id: doc._id.toString(), requesterId: doc.requesterId?.toString() } : null;
}

async function findRequestOr404(id) {
  const col = await collections.donationRequests();
  const doc = await col.findOne({ _id: toObjectId(id) });
  if (!doc) throw new HttpError(404, "Donation request not found");
  return { col, doc };
}

const isOwner = (doc, user) => doc.requesterEmail === user.email;

export async function createRequest(req, res) {
  const data = readRequestBody(req.body);
  const now = new Date();
  const doc = {
    ...data,
    requesterId: req.user._id,
    requesterName: req.user.name,
    requesterEmail: req.user.email,
    status: "pending",
    donor: null,
    createdAt: now,
    updatedAt: now,
  };
  const col = await collections.donationRequests();
  const { insertedId } = await col.insertOne(doc);
  res.status(201).json(serialize({ ...doc, _id: insertedId }));
}

async function listWithFilter(baseFilter, req, res) {
  const { page, limit, skip } = getPagination(req.query);
  const filter = { ...baseFilter };
  if (DONATION_STATUSES.includes(req.query.status)) filter.status = req.query.status;

  const col = await collections.donationRequests();
  const [items, total] = await Promise.all([
    col.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).toArray(),
    col.countDocuments(filter),
  ]);
  res.json(paged(items.map(serialize), total, { page, limit }));
}

export const listMine = (req, res) => listWithFilter({ requesterEmail: req.user.email }, req, res);

export const listAll = (req, res) => listWithFilter({}, req, res);

/** Public: pending requests only. */
export async function listPending(req, res) {
  const { page, limit, skip } = getPagination(req.query, 9);
  const filter = { status: "pending" };
  if (BLOOD_GROUPS.includes(req.query.bloodGroup)) filter.bloodGroup = req.query.bloodGroup;

  const col = await collections.donationRequests();
  const projection = {
    recipientName: 1,
    recipientDistrict: 1,
    recipientUpazila: 1,
    hospitalName: 1,
    bloodGroup: 1,
    donationDate: 1,
    donationTime: 1,
    createdAt: 1,
  };
  const [items, total] = await Promise.all([
    col.find(filter, { projection }).sort({ donationDate: 1, createdAt: -1 }).skip(skip).limit(limit).toArray(),
    col.countDocuments(filter),
  ]);
  res.json(paged(items.map(serialize), total, { page, limit }));
}

export async function getRequest(req, res) {
  const { doc } = await findRequestOr404(req.params.id);
  res.json(serialize(doc));
}

export async function updateRequest(req, res) {
  const { col, doc } = await findRequestOr404(req.params.id);
  if (!isOwner(doc, req.user) && req.user.role !== "admin") {
    throw new HttpError(403, "You can only edit your own requests");
  }
  const data = readRequestBody(req.body);
  const updated = await col.findOneAndUpdate(
    { _id: doc._id },
    { $set: { ...data, updatedAt: new Date() } },
    { returnDocument: "after" }
  );
  res.json(serialize(updated));
}

export async function deleteRequest(req, res) {
  const { col, doc } = await findRequestOr404(req.params.id);
  if (!isOwner(doc, req.user) && req.user.role !== "admin") {
    throw new HttpError(403, "You can only delete your own requests");
  }
  await col.deleteOne({ _id: doc._id });
  res.json({ deleted: true, _id: doc._id.toString() });
}

/**
 * Status changes:
 * - admin / volunteer: any status
 * - requester: only inprogress -> done | canceled
 */
export async function updateStatus(req, res) {
  const { status } = req.body || {};
  if (!DONATION_STATUSES.includes(status)) throw new HttpError(400, "Invalid status");
  const { col, doc } = await findRequestOr404(req.params.id);

  const staff = ["admin", "volunteer"].includes(req.user.role);
  if (!staff) {
    if (!isOwner(doc, req.user)) throw new HttpError(403, "Not allowed");
    if (doc.status !== "inprogress" || !["done", "canceled"].includes(status)) {
      throw new HttpError(400, "Only an in-progress request can be marked done or canceled");
    }
  }

  const set = { status, updatedAt: new Date() };
  if (status === "pending") set.donor = null;
  const updated = await col.findOneAndUpdate(
    { _id: doc._id },
    { $set: set },
    { returnDocument: "after" }
  );
  res.json(serialize(updated));
}

/** A logged-in donor commits to a pending request: pending -> inprogress. */
export async function donate(req, res) {
  const { col, doc } = await findRequestOr404(req.params.id);
  if (isOwner(doc, req.user)) throw new HttpError(400, "You cannot donate to your own request");

  const updated = await col.findOneAndUpdate(
    { _id: doc._id, status: "pending" },
    {
      $set: {
        status: "inprogress",
        donor: { name: req.user.name, email: req.user.email },
        updatedAt: new Date(),
      },
    },
    { returnDocument: "after" }
  );
  if (!updated) throw new HttpError(409, "This request is no longer pending");
  res.json(serialize(updated));
}
