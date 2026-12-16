import { test } from "node:test";
import assert from "node:assert/strict";
import {
  analyze,
  countMentions,
  extractSkills,
  formatReport,
} from "../src/analyze.mjs";
import { parseArgs } from "../src/cli.mjs";

const RESUME = `Alex Example
Summary
Frontend engineer building React and TypeScript applications.

Experience
Senior Frontend Engineer, Example Corp
- Led a React migration that cut page load time by 40% for 2 million users
- Built REST APIs with Node.js serving 500 requests per second
- Mentored 4 engineers

Skills
React, TypeScript, Node.js, REST APIs, Jest, Git

Education
B.S. Computer Science, Example University
`;

const JD = `Senior Frontend Engineer
We need React, React and TypeScript experience. You will build REST APIs,
write unit testing with Jest, deploy to AWS with Docker and Kubernetes,
and use GraphQL. React Native experience is a plus.
`;

test("countMentions respects token boundaries", () => {
  assert.equal(countMentions("React, react.js and reactive", "react"), 1);
  assert.equal(countMentions("Node.js and nodejs", "node.js"), 1);
  assert.equal(countMentions("C# and CSharp", "c#"), 1);
});

test("extractSkills normalizes aliases to canonical names", () => {
  const skills = extractSkills("We use postgres, k8s and CI/CD daily.");
  assert.deepEqual(
    skills.map((s) => s.skill).sort(),
    ["CI/CD", "Kubernetes", "PostgreSQL"],
  );
});

test("analyze reports present, missing and weighted coverage", () => {
  const result = analyze(RESUME, JD);
  const present = result.present.map((s) => s.skill);
  const missing = result.missing.map((s) => s.skill);
  assert.ok(present.includes("React"));
  assert.ok(present.includes("TypeScript"));
  assert.ok(missing.includes("AWS"));
  assert.ok(missing.includes("GraphQL"));
  assert.ok(missing.includes("React Native"));
  assert.ok(result.coverageScore > 0 && result.coverageScore < 100);
  // Missing list is sorted by JD mentions, descending.
  const mentions = result.missing.map((s) => s.jdMentions);
  assert.deepEqual(mentions, [...mentions].sort((a, b) => b - a));
});

test("analyze detects sections and quantified bullets", () => {
  const result = analyze(RESUME, JD);
  assert.equal(result.sections.experience, true);
  assert.equal(result.sections.skills, true);
  assert.equal(result.sections.education, true);
  assert.equal(result.bullets.bullets, 3);
  assert.equal(result.bullets.quantified, 3);
});

test("analyze warns on missing sections and weak phrases", () => {
  const result = analyze(
    "Sam Sample\nResponsible for various tasks as a team player.",
    "We need Python and SQL.",
  );
  assert.ok(result.warnings.some((w) => w.includes("experience")));
  assert.ok(result.weakPhrases.includes("responsible for"));
  assert.equal(result.coverageScore, 0);
});

test("analyze rejects empty input", () => {
  assert.throws(() => analyze("", JD), /resume text is empty/);
  assert.throws(() => analyze(RESUME, "  "), /job description text is empty/);
});

test("coverage is null when the JD has no known skills", () => {
  const result = analyze(RESUME, "We are hiring a friendly person.");
  assert.equal(result.coverageScore, null);
  assert.match(formatReport(result), /n\/a/);
});

test("formatReport includes the honesty note", () => {
  assert.match(formatReport(analyze(RESUME, JD)), /genuinely used it/);
});

test("parseArgs handles flags and rejects bad input", () => {
  const args = parseArgs(["--resume", "r.txt", "--jd", "j.txt", "--json", "--min-score", "80"]);
  assert.equal(args.resume, "r.txt");
  assert.equal(args.minScore, 80);
  assert.equal(args.json, true);
  assert.throws(() => parseArgs(["--nope"]), /unknown argument/);
  assert.throws(() => parseArgs(["--min-score", "101"]), /between 0 and 100/);
});
