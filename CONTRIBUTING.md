# Contributing

Thanks for helping improve resume-jd-qa.

## Good first contributions

- Add a skill or alias to `src/skills.mjs` (canonical name → aliases as
  they appear in real job descriptions). Keep aliases unambiguous:
  an alias that is also a common English word will cause false matches.
- Add a test case in `test/analyze.test.mjs` for matching edge cases.
- Improve warning messages or the report format.

## Before opening a pull request

1. Run `npm test` — all tests must pass (Node.js 18+, no dependencies).
2. If you add a skill, add or extend a test that covers at least one alias.
3. Keep the tool dependency-free and offline: no network calls, no
   telemetry, no reading files other than the two inputs given.

## Reporting issues

Include the resume/JD snippets that produced the wrong result if you can
share them safely — please remove personal details first. A minimal
reproduction (a few lines) is ideal.
