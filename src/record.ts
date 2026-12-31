import { readFile, readdir } from "node:fs/promises";
import path from "node:path";

/** One accomplishment from brag/entries/. */
export interface Highlight {
  what: string;
  impact: string;
  artifact: string;
}

export interface Job {
  title: string;
  org: string;
  location: string;
  start: string;
  end: string;
  highlights: Highlight[];
}

export interface Project {
  name: string;
  oneLiner: string;
  org: string;
  url: string;
  highlights: Highlight[];
}

/** The master record that the site, resume and LinkedIn are all based on. */
export interface CareerRecord {
  role: string;
  summary: string;
  skills: { group: string; items: string[] }[];
  jobs: Job[];
  projects: Project[];
  education: string[];
}

/** The parts of portfolio.json that the site uses. */
interface PortfolioFile {
  profile: { target_role: string; summary: string };
  skills: { group: string; items: string[] }[];
  experience: (Omit<Job, "highlights"> & { highlights: string[] })[];
  artifacts: { name: string; one_liner: string; org: string; url: string }[];
  education_line: string;
}

/** Must match `slug` in the job kit, which resolves the same references. */
function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/** Reads each `### accomplishment`, keyed by `<file>#<slug>`. */
async function readHighlights(dir: string): Promise<Map<string, Highlight>> {
  const highlights = new Map<string, Highlight>();
  const names = (await readdir(dir)).filter((name) => name.endsWith(".md"));

  for (const name of names.sort()) {
    const text = await readFile(path.join(dir, name), "utf8");
    // This is published, so only take entries that someone has reviewed.
    if (!/^status:\s*curated\s*$/m.test(text)) {
      throw new Error(`${name}: entries must have "status: curated"`);
    }
    if (text.includes("[ask:")) {
      throw new Error(`${name}: fill in the [ask: ...] placeholders first`);
    }

    let current: Highlight | undefined;
    for (const line of text.split(/\r?\n/)) {
      if (line.startsWith("### ")) {
        const what = line.slice(4).trim();
        const key = `${name}#${slugify(what)}`;
        if (highlights.has(key)) throw new Error(`Duplicate entry: ${key}`);
        current = { what, impact: "", artifact: "" };
        highlights.set(key, current);
      } else if (line.startsWith("## ")) {
        current = undefined;
      } else if (current) {
        const field = /^\s*-\s*(Impact|Portfolio artifact):\s*(.*)$/i.exec(
          line
        );
        if (field?.[1]?.toLowerCase() === "impact") {
          current.impact = field[2]!.trim();
        } else if (field) {
          current.artifact = field[2]!.trim();
        }
      }
    }
  }
  return highlights;
}

export async function readCareerRecord(root: string): Promise<CareerRecord> {
  const [json, highlights] = await Promise.all([
    readFile(path.join(root, "portfolio.json"), "utf8"),
    readHighlights(path.join(root, "brag/entries"))
  ]);
  const file = JSON.parse(json) as PortfolioFile;
  const unused = new Map(highlights);

  const jobs = file.experience.map((job) => ({
    ...job,
    highlights: job.highlights.map((ref) => {
      const key = path.basename(ref);
      const highlight = highlights.get(key);
      if (!highlight) throw new Error(`portfolio.json: no entry for ${ref}`);
      unused.delete(key);
      return highlight;
    })
  }));

  const projects = file.artifacts.map((artifact) => ({
    name: artifact.name,
    oneLiner: artifact.one_liner,
    org: artifact.org,
    url: artifact.url,
    highlights: [...unused]
      .filter(
        ([, { artifact: name }]) => slugify(name) === slugify(artifact.name)
      )
      .map(([key, highlight]) => {
        unused.delete(key);
        return highlight;
      })
  }));

  for (const key of unused.keys()) {
    console.warn(`Not on the site, link it from portfolio.json: ${key}`);
  }

  return {
    role: file.profile.target_role,
    summary: file.profile.summary,
    skills: file.skills,
    jobs,
    projects,
    education: file.education_line.split(";").map((line) => line.trim())
  };
}
