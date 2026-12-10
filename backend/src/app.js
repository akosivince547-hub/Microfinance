import express from "express";
import helmet from "helmet";
import rateLimit from "express-rate-limit";

import areaRoutes from "./modules/areas/areas.routes.js";
import authRoutes from "./modules/auth/auth.routes.js";
import collectorsRoutes from "./modules/collectors/collectors.routes.js";
import slotsRoutes from "./modules/slots/slots.routes.js";
import borrowerRoutes from "./modules/borrowers/borrowers.routes.js";
import loansRoutes from "./modules/loans/loans.routes.js";
import draftsRoutes from "./modules/drafts/drafts.routes.js";
import paymentsRoutes from "./modules/payments/payments.routes.js";
import reportsRoutes from "./modules/reports/reports.routes.js";
import logsRoutes from "./modules/logs/logs.routes.js";
import healthRoutes from "./modules/health/health.routes.js";

import { notFound, errorHandler } from "./middleware/error.middleware.js";

const app = express();

app.use(helmet());
app.disable("x-powered-by");

// Request middleware
app.use(express.json({ limit: "10kb" }));

// Rate limiter
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: "draft-8",
  legacyHeaders: false,
});

app.use("/api", apiLimiter);

// API routes
app.use("/api/health", healthRoutes);
app.use("/api/auth", authRoutes);

app.use("/api/areas", areaRoutes);
app.use("/api/areas/:area_id/slots", slotsRoutes);
//PATCH
app.use("/api/areas/:area_id/borrowers", borrowerRoutes);
app.use("/api/areas/:area_id/drafts", draftsRoutes);
app.use("/api/payments", paymentsRoutes);
app.use("/api/reports", reportsRoutes);
app.use("/api/logs", logsRoutes);

app.use("/api/collectors", collectorsRoutes);
app.use("/api/borrowers", loansRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
