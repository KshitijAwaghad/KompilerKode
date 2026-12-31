import { Collection, Filter } from "mongodb";
import { getMongoDb } from "../db/mongo";
import {
  Difficulty,
  ProblemDocument,
  ProblemSummary,
  PublicProblemDetail,
  toProblemSummary,
  toPublicProblemDetail,
} from "../models/problem";

export interface ListProblemsQuery {
  difficulty?: Difficulty;
  tag?: string;
  search?: string;
  page: number;
  limit: number;
}

export interface ListProblemsResult {
  problems: ProblemSummary[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface ProblemRepository {
  listProblems(query: ListProblemsQuery): Promise<ListProblemsResult>;
  findProblemBySlug(slug: string): Promise<PublicProblemDetail | null>;
}

/**
 * Escapes special RegExp characters in user search input to prevent invalid regexes or ReDoS.
 */
export function escapeRegex(input: string): string {
  return input.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export class MongoProblemRepository implements ProblemRepository {
  private async getCollection(): Promise<Collection<ProblemDocument>> {
    const db = await getMongoDb();
    return db.collection<ProblemDocument>("problems");
  }

  async ensureIndexes(): Promise<void> {
    const collection = await this.getCollection();
    await Promise.all([
      collection.createIndex({ slug: 1 }, { unique: true }),
      collection.createIndex({ difficulty: 1, title: 1 }),
      collection.createIndex({ tags: 1 }),
    ]);
  }

  async listProblems(query: ListProblemsQuery): Promise<ListProblemsResult> {
    const collection = await this.getCollection();
    const filter: Filter<ProblemDocument> = {};

    if (query.difficulty) {
      filter.difficulty = query.difficulty;
    }
    if (query.tag) {
      filter.tags = query.tag.toLowerCase();
    }
    if (query.search) {
      const pattern = new RegExp(escapeRegex(query.search), "i");
      filter.$or = [{ title: pattern }, { slug: pattern }, { tags: pattern }];
    }

    const skip = (query.page - 1) * query.limit;

    const [docs, total] = await Promise.all([
      collection
        .find(filter, {
          projection: {
            _id: 0,
            slug: 1,
            title: 1,
            difficulty: 1,
            tags: 1,
            timeLimitMs: 1,
            memoryLimitMb: 1,
          },
        })
        .sort({ createdAt: 1, title: 1 })
        .skip(skip)
        .limit(query.limit)
        .toArray(),
      collection.countDocuments(filter),
    ]);

    return {
      problems: docs.map((doc) => toProblemSummary(doc as ProblemDocument)),
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: total === 0 ? 0 : Math.ceil(total / query.limit),
      },
    };
  }

  async findProblemBySlug(slug: string): Promise<PublicProblemDetail | null> {
    const collection = await this.getCollection();
    const doc = await collection.findOne(
      { slug },
      {
        projection: {
          _id: 0,
          hiddenTests: 0,
          editorial: 0,
        },
      }
    );

    if (!doc) {
      return null;
    }

    return toPublicProblemDetail(doc as ProblemDocument);
  }
}
