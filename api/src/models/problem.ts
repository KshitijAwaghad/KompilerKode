export type Difficulty = "easy" | "medium" | "hard";

export type SupportedLanguage = "python" | "c" | "cpp" | "java" | "javascript";

export interface ProblemExample {
  input: string;
  output: string;
  explanation?: string;
}

export interface HiddenTest {
  input: string;
  expectedOutput: string;
}

export type StarterCodeMap = Record<SupportedLanguage, string>;

export interface ProblemDocument {
  slug: string;
  title: string;
  difficulty: Difficulty;
  tags: string[];
  statement: string;
  constraints: string[];
  timeLimitMs: number;
  memoryLimitMb: number;
  examples: ProblemExample[];
  hiddenTests: HiddenTest[];
  starterCode: StarterCodeMap;
  editorial: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface ProblemSummary {
  slug: string;
  title: string;
  difficulty: Difficulty;
  tags: string[];
  timeLimitMs: number;
  memoryLimitMb: number;
}

export interface PublicProblemDetail extends ProblemSummary {
  statement: string;
  constraints: string[];
  examples: ProblemExample[];
  starterCode: StarterCodeMap;
}

/**
 * Maps a full MongoDB problem document to a list-view summary.
 * Intentionally excludes statement, editorial, and hidden tests.
 */
export function toProblemSummary(doc: ProblemDocument): ProblemSummary {
  return {
    slug: doc.slug,
    title: doc.title,
    difficulty: doc.difficulty,
    tags: doc.tags,
    timeLimitMs: doc.timeLimitMs,
    memoryLimitMb: doc.memoryLimitMb,
  };
}

/**
 * Maps a full MongoDB problem document to a browser-safe problem detail.
 * Defense-in-depth: strips hiddenTests and editorial even if present on the object.
 */
export function toPublicProblemDetail(doc: ProblemDocument): PublicProblemDetail {
  return {
    slug: doc.slug,
    title: doc.title,
    difficulty: doc.difficulty,
    tags: doc.tags,
    timeLimitMs: doc.timeLimitMs,
    memoryLimitMb: doc.memoryLimitMb,
    statement: doc.statement,
    constraints: doc.constraints,
    examples: doc.examples,
    starterCode: doc.starterCode,
  };
}
