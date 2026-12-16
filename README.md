# resume-jd-qa

A small, dependency-free Node.js CLI that checks how well a resume covers
the skills named in a job description, and flags basic resume QA issues
(missing sections, unquantified bullets, weak phrases, length).

It is a keyword-coverage sanity check, not an ATS simulator and not a
score any employer uses. Its job is to answer one question quickly:
*"Which skills does this JD ask for that my resume never mentions?"*

> Only add a missing skill to your resume if you have genuinely used it.
> Keyword stuffing skills you don't have will surface in interviews.

## Requirements

- Node.js 18 or newer. No dependencies to install.

## Usage

```bash
git clone https://github.com/icyflame1999/resume-jd-qa.git
cd resume-jd-qa

node src/cli.mjs --resume examples/resume.txt --jd examples/job-description.txt
```

Example output:

```text
Keyword coverage: 53% (6/13 JD skills present)

Missing JD skills (most mentioned first):
  - GraphQL (JD mentions: 2)
  - Next.js (JD mentions: 1)
  - AWS (JD mentions: 1)
  ...
```

Inputs are plain text or Markdown. Export your resume and the job
description to `.txt`/`.md` first (most word processors and PDF tools
can do this).

### Options

| Flag | Meaning |
| --- | --- |
| `--resume <file>` | Resume text file (required) |
| `--jd <file>` | Job description text file (required) |
| `--json` | Print the full result as JSON |
| `--min-score <n>` | Exit `1` if coverage is below `n` (0-100), for CI/scripts |
| `--help` | Show help |

Exit codes: `0` ok, `1` below `--min-score`, `2` usage/file error.

### As a library

```js
import { analyze } from "resume-jd-qa";

const result = analyze(resumeText, jdText);
console.log(result.coverageScore, result.missing);
```

## How it works

- A built-in dictionary maps canonical skill names to aliases
  (`postgres` → PostgreSQL, `k8s` → Kubernetes, `react.js` → React).
- Matching is case-insensitive and whole-token, so `reactive` does not
  count as React and `Java` does not match inside `JavaScript`.
- Coverage is weighted by how often the JD mentions each skill, capped
  at 3 mentions per skill so one repeated keyword can't dominate.
- QA warnings cover missing Experience/Skills/Education headings,
  the share of bullets containing a number, common weak phrases
  ("responsible for", "team player", ...), and very short/long resumes.

## Limitations

- The skill dictionary is finite; niche tools may not be detected.
  Contributions adding skills/aliases are welcome (see CONTRIBUTING.md).
- It cannot judge depth of experience, seniority, or writing quality.
- It does not parse PDF/DOCX directly yet — convert to text first.

## Development

```bash
npm test        # node:test suite, no dependencies
npm run demo    # run against the examples/ fixtures
```

## License

MIT — see [LICENSE](LICENSE).
