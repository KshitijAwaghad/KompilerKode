import cors from "cors";
import express, { Express } from "express";
import helmet from "helmet";
import { checkMongoHealth } from "./db/mongo";
import { checkMySqlHealth } from "./db/mysql";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler";
import { MongoProblemRepository, ProblemRepository } from "./repositories/problemRepo";
import { createHealthRouter, DependencyCheckFn } from "./routes/health";
import { createProblemsRouter } from "./routes/problems";

export interface AppOptions {
  checkMySql?: DependencyCheckFn;
  checkMongo?: DependencyCheckFn;
  problemRepo?: ProblemRepository;
  nodeEnv?: string;
}

export function createApp(options: AppOptions = {}): Express {
  const app = express();
  const problemRepo = options.problemRepo ?? new MongoProblemRepository();

  app.use(helmet());
  app.use(cors());
  app.use(express.json({ limit: "1mb" }));

  app.use(
    createHealthRouter({
      checkMySql: options.checkMySql ?? checkMySqlHealth,
      checkMongo: options.checkMongo ?? checkMongoHealth,
      nodeEnv: options.nodeEnv,
    })
  );

  app.use("/api/problems", createProblemsRouter(problemRepo));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
