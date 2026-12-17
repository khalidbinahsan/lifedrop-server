import cors from "cors";
import express from "express";
import { env } from "./config/env.js";
import { errorHandler, notFound } from "./middlewares/errors.js";
import chatRoutes from "./modules/chat/chat.routes.js";
import contactRoutes from "./modules/contact/contact.routes.js";
import donationRoutes from "./modules/donations/donations.routes.js";
import fundingRoutes from "./modules/fundings/fundings.routes.js";
import statsRoutes from "./modules/stats/stats.routes.js";
import userRoutes from "./modules/users/users.routes.js";

const app = express();

app.disable("x-powered-by");
app.use(
  cors({
    origin(origin, callback) {
      // Allow server-to-server calls (no Origin) and the configured client origins.
      if (!origin || env.clientOrigins.includes(origin)) return callback(null, true);
      callback(null, false);
    },
    credentials: true,
  })
);
app.use(express.json({ limit: "100kb" }));

app.get("/", (_req, res) => {
  res.json({ name: "Lifedrop API", status: "ok" });
});

app.use("/api", userRoutes);
app.use("/api", donationRoutes);
app.use("/api", fundingRoutes);
app.use("/api", statsRoutes);
app.use("/api", chatRoutes);
app.use("/api", contactRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
