import "dotenv/config";
import express, {
  type NextFunction,
  type Request,
  type Response,
} from "express";
import { errorHandler } from "./shared/middleware/error-handler";
import { NotFound } from "./shared/errors/custom-errors";
import { createCorsMiddleware } from "./shared/cors/cors.config";
import { connectRedis } from "./modules/interview/interview.session.strore"; // update path if needed
import authRoutes from "./modules/auth/auth.routes";
import interviewRoutes from "./modules/interview/interview.routes";
import feedbackRoutes from "./modules/feeback/feedback.routes";
import profileRoutes from "./modules/profile/profile.routes";
import analyticsRoutes from "./modules/analytics/analytics.routes";
import tourRoutes from "./modules/onboarding/onboarding.routes";
import emailVarification from "./modules/email-verification/email.verification.routes";

const app = express();
const PORT = Number(process.env.PORT) || 9000;

app.use(createCorsMiddleware());
app.use(express.json());

app.get("/", (_req: Request, res: Response) => {
  return res.status(200).json({
    message: "Server is healthy",
  });
});

app.use("/api/auth", authRoutes);
app.use("/api/interview", interviewRoutes);
app.use("/api/feedback", feedbackRoutes);
app.use("/api/profile", profileRoutes);
app.use("/api/analytics", analyticsRoutes);
app.use("/api/onboarding", tourRoutes);
app.use("/api/email-verification", emailVarification);

app.use((req: Request, res: Response, next: NextFunction) => {
  next(new NotFound(`Route ${req.method} ${req.originalUrl} was not found`));
});

app.use(errorHandler);

async function bootstrap() {
  try {
    await connectRedis();
    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error("Failed to start server:", err);
    process.exit(1);
  }
}

bootstrap();
