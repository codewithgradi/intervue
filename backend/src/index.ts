import express, { type Request, type Response } from "express";

const app = express();

app.get("/", (req: Request, res: Response) => {
  return res.status(200).json({
    message: "Server is healthy",
  });
});

const PORT = 9000;

app.listen(PORT, () => {
  console.log(`Listining to PORT : http://localhost:${PORT}`);
});
