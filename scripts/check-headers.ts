// Fails lint when a hand-written source file lacks a short header comment.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

const CHECKED = /\.(ts|tsx|css|mjs|mts)$|^\.github\/workflows\/.+\.ya?ml$/;
const SKIPPED = [/^drizzle\//, /^src\/components\/ui\//, /\.d\.ts$/, /(^|\/)next-env\.d\.ts$/];
const MAX_WORDS = 12;

export function headerProblem(content: string): string | null {
  const first = content.split(/\r?\n/).find((line) => line.trim() !== "");
  if (!first) return "file is empty";
  const match = first.trim().match(/^(?:\/\/|\/\*+|#)\s*(.*?)\s*(?:\*\/)?$/);
  if (!match || !match[1]) return "first line must be a short comment saying what the file is for";
  const words = match[1].split(/\s+/).filter(Boolean).length;
  if (words > MAX_WORDS) return `header comment has ${words} words (max ${MAX_WORDS})`;
  return null;
}

function main() {
  const files = execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard"], {
    encoding: "utf8",
  })
    .split("\n")
    .map((f) => f.trim())
    .filter((f) => f && CHECKED.test(f) && !SKIPPED.some((re) => re.test(f)));

  const failures: string[] = [];
  for (const file of files) {
    let content: string;
    try {
      content = readFileSync(file, "utf8");
    } catch {
      continue; // deleted but still listed
    }
    const problem = headerProblem(content);
    if (problem) failures.push(`${file}: ${problem}`);
  }

  if (failures.length) {
    console.error(`File header check failed (${failures.length}):\n  ${failures.join("\n  ")}`);
    process.exit(1);
  }
  console.log(`File headers OK (${files.length} files).`);
}

if (process.argv[1]?.endsWith("check-headers.ts")) main();
