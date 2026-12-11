import { Router } from "express";
import { profileController } from "./profile.controller.js";
import { authenticate } from "../auth/auth.middleware.js";

const router = Router();

router.use(authenticate);

router.get("/me", profileController.get.bind(profileController));
router.post("/", profileController.create.bind(profileController));
router.patch("/", profileController.update.bind(profileController));
router.put("/", profileController.update.bind(profileController));

export default router;
