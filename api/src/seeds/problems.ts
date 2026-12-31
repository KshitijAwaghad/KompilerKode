import { loadDotEnv } from "../config/env";
import { closeMongoClient, getMongoDb } from "../db/mongo";
import { ProblemDocument } from "../models/problem";
import { MongoProblemRepository } from "../repositories/problemRepo";
import { SEED_PROBLEMS } from "./problemsData";

export async function seedProblems(): Promise<{ upserted: number; modified: number; total: number }> {
  loadDotEnv();
  const db = await getMongoDb();
  const collection = db.collection<ProblemDocument>("problems");
  const repo = new MongoProblemRepository();
  await repo.ensureIndexes();

  let upserted = 0;
  let modified = 0;
  const now = new Date();

  for (const problem of SEED_PROBLEMS) {
    const result = await collection.updateOne(
      { slug: problem.slug },
      {
        $set: {
          ...problem,
          updatedAt: now,
        },
        $setOnInsert: {
          createdAt: now,
        },
      },
      { upsert: true }
    );

    if (result.upsertedCount > 0) {
      upserted += 1;
    } else if (result.modifiedCount > 0) {
      modified += 1;
    }
  }

  return { upserted, modified, total: SEED_PROBLEMS.length };
}

async function main(): Promise<void> {
  try {
    const summary = await seedProblems();
    console.log(
      `[seed:problems] Completed: total=${summary.total}, inserted=${summary.upserted}, updated=${summary.modified}`
    );
  } catch (err) {
    console.error("[seed:problems] Failed to seed problems:", err);
    process.exitCode = 1;
  } finally {
    await closeMongoClient();
  }
}

if (require.main === module) {
  void main();
}
