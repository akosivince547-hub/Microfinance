import express from "express";
import helmet from "helmet";
import rateLimit from "express-rate-limit";

import areaRoutes from "./modules/areas/areas.routes.js";
import authRoutes from "./modules/auth/auth.routes.js";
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

app.use(notFound);
app.use(errorHandler);

export default app;
