import { Router } from "express";
import { authenticate } from "../auth/auth.middleware";
import emailVerificationController from "./email.verification.controller";

const emailVerificationRouter = Router();

emailVerificationRouter.post(
  "/send",
  authenticate,
  emailVerificationController.send,
);
emailVerificationRouter.get("/verify", emailVerificationController.verify);

export default emailVerificationRouter;
