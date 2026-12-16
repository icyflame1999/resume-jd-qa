import { SKILLS } from "./skills.mjs";

const WEAK_PHRASES = [
  "responsible for",
  "worked on",
  "helped with",
  "various tasks",
  "team player",
  "hard worker",
  "detail-oriented",
  "go-getter",
  "synergy",
  "duties included",
];

const SECTION_PATTERNS = {
  summary: /^(summary|professional summary|profile|objective)\b/im,
  experience: /^(experience|work experience|professional experience|employment history)\b/im,
  skills: /^(skills|technical skills|core skills|technologies)\b/im,
  education: /^education\b/im,
  projects: /^projects\b/im,
};

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Count whole-token occurrences of an alias in text. */
export function countMentions(text, alias) {
  const pattern = new RegExp(
    `(?<![A-Za-z0-9+#.])${escapeRegExp(alias)}(?![A-Za-z0-9+#])(?!\\.[A-Za-z])`,
    "gi",
  );
  return [...text.matchAll(pattern)].length;
}

/** Return [{skill, mentions}] for every known skill mentioned in text. */
export function extractSkills(text, dictionary = SKILLS) {
  const found = [];
  for (const [skill, aliases] of Object.entries(dictionary)) {
    // Longest alias first so "react native" wins over "react" counting
    // is still independent: both may legitimately be present.
    const mentions = Math.max(
      0,
      ...aliases.map((alias) => countMentions(text, alias)),
    );
    if (mentions > 0) found.push({ skill, mentions });
  }
  return found.sort(
    (a, b) => b.mentions - a.mentions || a.skill.localeCompare(b.skill),
  );
}

export function detectSections(resumeText) {
  return Object.fromEntries(
    Object.entries(SECTION_PATTERNS).map(([name, pattern]) => [
      name,
      pattern.test(resumeText),
    ]),
  );
}

export function bulletStats(resumeText) {
  const bullets = resumeText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => /^[-*•·]/.test(line));
  const quantified = bullets.filter((line) => /\d/.test(line));
  return {
    bullets: bullets.length,
    quantified: quantified.length,
    quantifiedRatio:
      bullets.length === 0 ? 0 : quantified.length / bullets.length,
  };
}

export function findWeakPhrases(resumeText) {
  const lower = resumeText.toLowerCase();
  return WEAK_PHRASES.filter((phrase) => lower.includes(phrase));
}

/**
 * Compare a resume against a job description.
 * Coverage is weighted by JD mentions (capped at 3 per skill so a JD that
 * repeats one keyword cannot dominate the score).
 */
export function analyze(resumeText, jdText) {
  if (!resumeText?.trim()) throw new Error("resume text is empty");
  if (!jdText?.trim()) throw new Error("job description text is empty");

  const jdSkills = extractSkills(jdText);
  const resumeSkills = new Map(
    extractSkills(resumeText).map(({ skill, mentions }) => [skill, mentions]),
  );

  const present = [];
  const missing = [];
  let totalWeight = 0;
  let coveredWeight = 0;
  for (const { skill, mentions } of jdSkills) {
    const weight = Math.min(mentions, 3);
    totalWeight += weight;
    if (resumeSkills.has(skill)) {
      coveredWeight += weight;
      present.push({ skill, jdMentions: mentions, resumeMentions: resumeSkills.get(skill) });
    } else {
      missing.push({ skill, jdMentions: mentions });
    }
  }

  const sections = detectSections(resumeText);
  const bullets = bulletStats(resumeText);
  const weakPhrases = findWeakPhrases(resumeText);
  const wordCount = resumeText.trim().split(/\s+/).length;

  const warnings = [];
  for (const required of ["experience", "skills", "education"]) {
    if (!sections[required]) warnings.push(`missing "${required}" section heading`);
  }
  if (bullets.bullets > 0 && bullets.quantifiedRatio < 0.3) {
    warnings.push(
      `only ${Math.round(bullets.quantifiedRatio * 100)}% of bullets are quantified (aim for 30%+)`,
    );
  }
  if (weakPhrases.length > 0) {
    warnings.push(`weak phrases found: ${weakPhrases.join(", ")}`);
  }
  if (wordCount < 250) warnings.push(`resume is short (${wordCount} words)`);
  if (wordCount > 1400) warnings.push(`resume is long (${wordCount} words); consider trimming`);
  if (jdSkills.length === 0) {
    warnings.push("no known skills detected in the job description; coverage score is not meaningful");
  }

  return {
    coverageScore:
      totalWeight === 0 ? null : Math.round((coveredWeight / totalWeight) * 100),
    jdSkillCount: jdSkills.length,
    present,
    missing,
    sections,
    bullets,
    weakPhrases,
    wordCount,
    warnings,
  };
}

export function formatReport(result) {
  const lines = [];
  lines.push(
    result.coverageScore === null
      ? "Keyword coverage: n/a (no known skills in JD)"
      : `Keyword coverage: ${result.coverageScore}% (${result.present.length}/${result.jdSkillCount} JD skills present)`,
  );
  if (result.missing.length > 0) {
    lines.push("", "Missing JD skills (most mentioned first):");
    for (const { skill, jdMentions } of result.missing) {
      lines.push(`  - ${skill} (JD mentions: ${jdMentions})`);
    }
  }
  if (result.present.length > 0) {
    lines.push("", "Present:");
    for (const { skill, jdMentions, resumeMentions } of result.present) {
      lines.push(`  + ${skill} (JD: ${jdMentions}, resume: ${resumeMentions})`);
    }
  }
  lines.push(
    "",
    `Sections: ${Object.entries(result.sections)
      .map(([name, ok]) => `${name}=${ok ? "yes" : "no"}`)
      .join(", ")}`,
    `Bullets: ${result.bullets.bullets} (${result.bullets.quantified} quantified)`,
    `Words: ${result.wordCount}`,
  );
  if (result.warnings.length > 0) {
    lines.push("", "Warnings:");
    for (const warning of result.warnings) lines.push(`  ! ${warning}`);
  }
  lines.push(
    "",
    "Note: only add a missing skill to your resume if you have genuinely used it.",
  );
  return lines.join("\n");
}
