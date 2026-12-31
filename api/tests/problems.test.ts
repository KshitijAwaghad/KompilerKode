import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../src/app";
import {
  ProblemDocument,
  PublicProblemDetail,
  SupportedLanguage,
  toProblemSummary,
  toPublicProblemDetail,
} from "../src/models/problem";
import {
  escapeRegex,
  ListProblemsQuery,
  ListProblemsResult,
  ProblemRepository,
} from "../src/repositories/problemRepo";
import { SEED_PROBLEMS } from "../src/seeds/problemsData";

class InMemoryProblemRepository implements ProblemRepository {
  private readonly docs: ProblemDocument[];

  constructor() {
    const now = new Date("2026-01-01T00:00:00Z");
    this.docs = SEED_PROBLEMS.map((p) => ({
      ...p,
      createdAt: now,
      updatedAt: now,
    }));
  }

  async listProblems(query: ListProblemsQuery): Promise<ListProblemsResult> {
    const filtered = this.docs.filter((doc) => {
      if (query.difficulty && doc.difficulty !== query.difficulty) {
        return false;
      }
      if (query.tag && !doc.tags.includes(query.tag.toLowerCase())) {
        return false;
      }
      if (query.search) {
        const pattern = new RegExp(escapeRegex(query.search), "i");
        const matches =
          pattern.test(doc.title) ||
          pattern.test(doc.slug) ||
          doc.tags.some((t) => pattern.test(t));
        if (!matches) {
          return false;
        }
      }
      return true;
    });

    const skip = (query.page - 1) * query.limit;
    const paged = filtered.slice(skip, skip + query.limit).map(toProblemSummary);

    return {
      problems: paged,
      pagination: {
        page: query.page,
        limit: query.limit,
        total: filtered.length,
        totalPages: filtered.length === 0 ? 0 : Math.ceil(filtered.length / query.limit),
      },
    };
  }

  async findProblemBySlug(slug: string): Promise<PublicProblemDetail | null> {
    const found = this.docs.find((doc) => doc.slug === slug);
    return found ? toPublicProblemDetail(found) : null;
  }
}

function makeTestApp() {
  return createApp({
    checkMySql: async () => undefined,
    checkMongo: async () => undefined,
    problemRepo: new InMemoryProblemRepository(),
    nodeEnv: "test",
  });
}

describe("Problem APIs", () => {
  it("GET /api/problems returns all 3 seeded problems with pagination", async () => {
    const app = makeTestApp();
    const res = await request(app).get("/api/problems");

    expect(res.status).toBe(200);
    expect(res.body.problems).toHaveLength(3);
    expect(res.body.pagination).toEqual({
      page: 1,
      limit: 20,
      total: 3,
      totalPages: 1,
    });
    expect(res.body.problems.map((p: { slug: string }) => p.slug)).toEqual([
      "two-sum",
      "valid-parentheses",
      "merge-intervals",
    ]);
  });

  it("filters problems by difficulty, tag, search, and paginates", async () => {
    const app = makeTestApp();

    const byDifficulty = await request(app).get("/api/problems?difficulty=medium");
    expect(byDifficulty.status).toBe(200);
    expect(byDifficulty.body.problems).toHaveLength(1);
    expect(byDifficulty.body.problems[0].slug).toBe("merge-intervals");

    const byTag = await request(app).get("/api/problems?tag=stack");
    expect(byTag.status).toBe(200);
    expect(byTag.body.problems).toHaveLength(1);
    expect(byTag.body.problems[0].slug).toBe("valid-parentheses");

    const bySearch = await request(app).get("/api/problems?search=two");
    expect(bySearch.status).toBe(200);
    expect(bySearch.body.problems).toHaveLength(1);
    expect(bySearch.body.problems[0].slug).toBe("two-sum");

    const paged = await request(app).get("/api/problems?page=2&limit=2");
    expect(paged.status).toBe(200);
    expect(paged.body.problems).toHaveLength(1);
    expect(paged.body.pagination.totalPages).toBe(2);
  });

  it("returns 400 for invalid query parameters", async () => {
    const app = makeTestApp();
    const res = await request(app).get("/api/problems?difficulty=impossible");

    expect(res.status).toBe(400);
    expect(res.body.error).toBe("Request Error");
  });

  it("GET /api/problems/:slug returns problem details without hiddenTests or editorial", async () => {
    const app = makeTestApp();
    const res = await request(app).get("/api/problems/two-sum");

    expect(res.status).toBe(200);
    expect(res.body.problem.slug).toBe("two-sum");
    expect(res.body.problem.examples.length).toBeGreaterThan(0);
    expect(res.body.problem.starterCode.python).toContain("def solve()");
    expect(res.body.problem.hiddenTests).toBeUndefined();
    expect(res.body.problem.editorial).toBeUndefined();

    const serialized = JSON.stringify(res.body);
    expect(serialized).not.toContain("-3 4 3 90 1");
  });

  it("returns 404 when problem slug does not exist and 400 for invalid slug format", async () => {
    const app = makeTestApp();

    const missing = await request(app).get("/api/problems/does-not-exist");
    expect(missing.status).toBe(404);

    const invalid = await request(app).get("/api/problems/BAD_SLUG!");
    expect(invalid.status).toBe(400);
  });
});

describe("Seed data and helpers", () => {
  it("SEED_PROBLEMS has 3 valid problems with all 5 language starters and hidden tests", () => {
    expect(SEED_PROBLEMS).toHaveLength(3);
    const languages: SupportedLanguage[] = ["python", "c", "cpp", "java", "javascript"];

    const slugs = new Set<string>();
    for (const problem of SEED_PROBLEMS) {
      expect(slugs.has(problem.slug)).toBe(false);
      slugs.add(problem.slug);
      expect(problem.examples.length).toBeGreaterThanOrEqual(2);
      expect(problem.hiddenTests.length).toBeGreaterThanOrEqual(4);
      expect(problem.editorial.length).toBeGreaterThan(10);
      for (const lang of languages) {
        expect(problem.starterCode[lang].trim().length).toBeGreaterThan(0);
      }

      const safeDetail = toPublicProblemDetail({
        ...problem,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      expect("hiddenTests" in safeDetail).toBe(false);
      expect("editorial" in safeDetail).toBe(false);
    }
  });

  it("escapeRegex escapes regex special characters safely", () => {
    expect(escapeRegex("a+b.(c)*?[0]")).toBe("a\\+b\\.\\(c\\)\\*\\?\\[0\\]");
  });
});
