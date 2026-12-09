import express, { type NextFunction, type Request, type Response } from "express";
import { errorHandler } from "./shared/middleware/error-handler";
import { NotFound } from "./shared/errors/custom-errors";
import authRoutes from '../src/modules/auth/auth.routes'

const app = express();

app.use(express.json())

app.get("/", (req: Request, res: Response) => {
  return res.status(200).json({
    message: "Server is healthy",
  });
});

app.use('/api/auth',authRoutes);

app.use((req: Request, res: Response, next: NextFunction) => {
  next(
    new NotFound(`Route ${req.route} ${req.originalUrl} was not found`),
  );
});

app.use(errorHandler)

const PORT = 9000;

app.listen(PORT, () => {
  console.log(`Listining to PORT : http://localhost:${PORT}`);
});
