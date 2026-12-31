import { NextFunction, Request, RequestHandler, Response, Router } from "express";
import { z } from "zod";
import { AppError } from "../middleware/errorHandler";
import { ProblemRepository } from "../repositories/problemRepo";

const listProblemsQuerySchema = z.object({
  difficulty: z.enum(["easy", "medium", "hard"]).optional(),
  tag: z.string().trim().min(1).max(40).optional(),
  search: z.string().trim().min(1).max(100).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

const slugParamSchema = z
  .string()
  .trim()
  .min(1)
  .max(80)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Invalid problem slug format");

function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<void>
): RequestHandler {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

function formatZodError(error: z.ZodError): string {
  return error.issues
    .map((issue) => `${issue.path.join(".") || "input"}: ${issue.message}`)
    .join("; ");
}

export function createProblemsRouter(problemRepo: ProblemRepository): Router {
  const router = Router();

  router.get(
    "/",
    asyncHandler(async (req, res) => {
      const parsed = listProblemsQuerySchema.safeParse(req.query);
      if (!parsed.success) {
        throw new AppError(`Invalid query parameters: ${formatZodError(parsed.error)}`, 400);
      }

      const result = await problemRepo.listProblems(parsed.data);
      res.json(result);
    })
  );

  router.get(
    "/:slug",
    asyncHandler(async (req, res) => {
      const parsedSlug = slugParamSchema.safeParse(req.params.slug);
      if (!parsedSlug.success) {
        throw new AppError(`Invalid problem slug: ${formatZodError(parsedSlug.error)}`, 400);
      }

      const problem = await problemRepo.findProblemBySlug(parsedSlug.data);
      if (!problem) {
        throw new AppError(`Problem "${parsedSlug.data}" not found`, 404);
      }

      res.json({ problem });
    })
  );

  return router;
}
