import {
  Router,
  type NextFunction,
  type Request,
  type Response,
} from "express";
import multer from "multer";
import { interviewController } from "./interview.controller.js";
import { authenticate } from "../auth/auth.middleware.js";

const router = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024 },
});

router.use(authenticate);

router.post("/start", (req: Request, res: Response, next: NextFunction) =>
  interviewController.start(req, res, next),
);
router.post(
  "/:sessionId/turn",
  (req: Request, res: Response, next: NextFunction) =>
    interviewController.turn(req, res, next),
);
router.post(
  "/:sessionId/end",
  (req: Request, res: Response, next: NextFunction) =>
    interviewController.end(req, res, next),
);

router.get("/", (req:Request, res:Response, next:NextFunction) => interviewController.getAll(req, res, next));

router.get("/:sessionId", (req: Request, res: Response, next: NextFunction) =>
  interviewController.getOne(req, res, next),
);

export default router;
