#!/usr/bin/env node
import { readFile } from "node:fs/promises";
import { analyze, formatReport } from "./analyze.mjs";

const HELP = `resume-jd-qa — check how well a resume covers a job description's skills

Usage:
  resume-jd-qa --resume <file.txt|.md> --jd <file.txt|.md> [options]

Options:
  --json             Print the full result as JSON
  --min-score <n>    Exit 1 if keyword coverage is below n (0-100)
  --help             Show this help

Exit codes: 0 = ok, 1 = below --min-score, 2 = usage or file error.
Only add a missing skill to your resume if you have genuinely used it.`;

export function parseArgs(argv) {
  const args = { json: false, minScore: null, resume: null, jd: null, help: false };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--help" || arg === "-h") args.help = true;
    else if (arg === "--json") args.json = true;
    else if (arg === "--resume") args.resume = argv[++i];
    else if (arg === "--jd") args.jd = argv[++i];
    else if (arg === "--min-score") {
      args.minScore = Number(argv[++i]);
      if (!Number.isFinite(args.minScore) || args.minScore < 0 || args.minScore > 100) {
        throw new Error("--min-score must be a number between 0 and 100");
      }
    } else {
      throw new Error(`unknown argument: ${arg}`);
    }
  }
  return args;
}

export async function main(argv = process.argv.slice(2)) {
  let args;
  try {
    args = parseArgs(argv);
  } catch (error) {
    console.error(`error: ${error.message}\n\n${HELP}`);
    return 2;
  }
  if (args.help) {
    console.log(HELP);
    return 0;
  }
  if (!args.resume || !args.jd) {
    console.error(`error: --resume and --jd are required\n\n${HELP}`);
    return 2;
  }
  let resumeText;
  let jdText;
  try {
    [resumeText, jdText] = await Promise.all([
      readFile(args.resume, "utf8"),
      readFile(args.jd, "utf8"),
    ]);
  } catch (error) {
    console.error(`error: could not read input file: ${error.message}`);
    return 2;
  }
  let result;
  try {
    result = analyze(resumeText, jdText);
  } catch (error) {
    console.error(`error: ${error.message}`);
    return 2;
  }
  console.log(args.json ? JSON.stringify(result, null, 2) : formatReport(result));
  if (
    args.minScore !== null &&
    (result.coverageScore === null || result.coverageScore < args.minScore)
  ) {
    return 1;
  }
  return 0;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  process.exitCode = await main();
}
