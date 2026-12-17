import { collections } from "../../config/db.js";

const DAY = 24 * 60 * 60 * 1000;

/** Counts requests created per period, filling empty periods with 0. */
async function countByPeriod(col, unit, periods) {
  const now = new Date();
  const start = new Date(now);
  if (unit === "day") start.setTime(now.getTime() - (periods - 1) * DAY);
  if (unit === "week") start.setTime(now.getTime() - (periods * 7 - 1) * DAY);
  if (unit === "month") start.setMonth(now.getMonth() - (periods - 1), 1);
  start.setHours(0, 0, 0, 0);

  const rows = await col
    .aggregate([
      { $match: { createdAt: { $gte: start } } },
      { $group: { _id: { $dateTrunc: { date: "$createdAt", unit, startOfWeek: "sat" } }, count: { $sum: 1 } } },
    ])
    .toArray();
  const counts = new Map(rows.map((r) => [new Date(r._id).toISOString().slice(0, 10), r.count]));

  const result = [];
  for (let i = periods - 1; i >= 0; i--) {
    const d = new Date(now);
    d.setUTCHours(0, 0, 0, 0);
    if (unit === "day") d.setUTCDate(d.getUTCDate() - i);
    if (unit === "week") {
      // Saturday-start weeks, matching $dateTrunc above.
      const offset = (d.getUTCDay() + 1) % 7;
      d.setUTCDate(d.getUTCDate() - offset - i * 7);
    }
    if (unit === "month") d.setUTCMonth(d.getUTCMonth() - i, 1);
    const key = d.toISOString().slice(0, 10);
    result.push({ period: key, count: counts.get(key) || 0 });
  }
  return result;
}

export async function dashboardStats(_req, res) {
  const [users, requests, fundings] = await Promise.all([
    collections.users(),
    collections.donationRequests(),
    collections.fundings(),
  ]);

  const [totalDonors, totalRequests, fundSum, byStatus, byBloodGroup, daily, weekly, monthly] =
    await Promise.all([
      users.countDocuments({ $or: [{ role: "donor" }, { role: { $exists: false } }] }),
      requests.countDocuments(),
      fundings.aggregate([{ $group: { _id: null, total: { $sum: "$amount" } } }]).toArray(),
      requests.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]).toArray(),
      requests.aggregate([{ $group: { _id: "$bloodGroup", count: { $sum: 1 } } }]).toArray(),
      countByPeriod(requests, "day", 14),
      countByPeriod(requests, "week", 8),
      countByPeriod(requests, "month", 6),
    ]);

  res.json({
    totalDonors,
    totalRequests,
    totalFunding: fundSum[0]?.total || 0,
    byStatus: Object.fromEntries(byStatus.map((s) => [s._id, s.count])),
    byBloodGroup: byBloodGroup.map((b) => ({ bloodGroup: b._id, count: b.count })),
    requestsOverTime: { daily, weekly, monthly },
  });
}

/** Small public counters for the home page. */
export async function publicStats(_req, res) {
  const [users, requests] = await Promise.all([collections.users(), collections.donationRequests()]);
  const [donors, pending, completed, districts] = await Promise.all([
    users.countDocuments({ status: { $ne: "blocked" } }),
    requests.countDocuments({ status: "pending" }),
    requests.countDocuments({ status: "done" }),
    users.distinct("district"),
  ]);
  res.json({ donors, pending, completed, districts: districts.filter(Boolean).length });
}
