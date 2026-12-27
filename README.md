# CCIE Automation v1.2 — Interactive Course

A **fully interactive, hostable website** for the CCIE Automation Practical v1.2 exam. It teaches
the syllabus in order, with **scenario-driven practice questions in the real exam's item types**,
plus a **timed full mock exam**. Built as a static single-page app (SPA) with a self-contained quiz
engine, and deployed to **Cloudflare Workers** via static assets.

> **Exam:** CCIE Automation Practical v1.2 · 8-hour hands-on · pass/fail · closed book
> **First test date:** March 23, 2027 · **Prerequisite:** 350-901 DEVCOR
> **Source of truth:** official syllabus PDF + exam metadata in `content/references/`

## What this is

- **Study course** in syllabus order (Domains 1.0 → 5.0). Each topic has an explanation, key
  concepts, snippets/pseudocode, and a **hands-on lab task** (Module 2 style).
- **Practice questions** mirroring the real CCIE Automation Module 1 item types:
  **single-choice, multiple-answer, drag-and-drop (ordering + matching), and matrix decision
  tables** — scenario-driven, with business context so several options look plausible.
- **Two modes:**
  - **Study mode** — answer a question, reveal the explanation, see correct/incorrect marking.
  - **Exam mode** — timed, forward-only (no going back, like Module 1), scored at the end with a
    pass/fail verdict and a per-question review.

## Architecture

Static SPA + quiz engine — **vanilla HTML/CSS/JS, zero backend**, hosted on **Cloudflare Workers**
via static assets. Content lives as structured JSON that the engine consumes.

```
ccie-automation-blueprint/
├── README.md               ← you are here (overview + deploy guide)
├── wrangler.jsonc          ← Cloudflare Workers config (static assets + SPA fallback)
├── package.json            ← wrangler dev/deploy scripts
├── .gitignore
├── public/                 ← the website (served by the Worker)
│   ├── index.html          ← SPA entry
│   ├── css/styles.css      ← styling (light/dark theming, responsive)
│   ├── js/
│   │   ├── app.js          ← router + views + state (entry module)
│   │   ├── quiz.js         ← quiz engine (all item types + grading + feedback)
│   │   ├── exam.js         ← exam engine (timer, no-back, scoring, review)
│   │   └── data.js         ← JSON loader + accessors
│   └── data/
│       ├── course.json     ← domains → topics → explanations/concepts/snippets/lab tasks
│       ├── questions.json  ← question bank (item types / answers / explanations)
│       └── exam.json       ← full mock-exam config (duration, pass %, domain order)
├── src/                    ← (reserved) Worker script for future dynamic features
└── content/                ← Markdown source material (human-readable reference)
    ├── course/             ← per-domain course write-ups
    ├── mock-exam/          ← per-domain question banks + answer keys
    ├── resources/          ← gathered learning library per domain
    └── references/         ← official syllabus PDF + exam-overview.md
```

**Why this shape?** A static SPA is fully interactive (quiz engine, drag-and-drop, matrix, timer,
scoring) yet needs **no backend** — so it hosts cleanly on Cloudflare Workers (or any static host).
Content is separated from presentation as JSON, making it easy to extend domain-by-domain.

## Quick start (local)

```bash
npm install          # installs wrangler
npm run dev          # wrangler dev — serves public/ (assets-only Worker)
```

Open the printed URL (typically `http://localhost:8787`). The assets-only Worker has **no request
billing**; Cloudflare serves the files directly.

**Quick preview without wrangler** (any static server works — JSON is fetched with correct MIME):

```bash
cd public && python3 -m http.server 8000
# open http://localhost:8000
```

## Deploy to Cloudflare Workers

```bash
npm install
npx wrangler login        # first time only — authenticate with Cloudflare
npm run deploy            # wrangler deploy — uploads public/ + config
```

The site is served at a `*.workers.dev` URL (or attach a custom route/domain in `wrangler.jsonc`).
`wrangler.jsonc` configures an **assets-only Worker** with `not_found_handling:
single-page-application`, so client-side routing works.

### Config notes (`wrangler.jsonc`)

- `assets.directory: ./public` — the files uploaded by Wrangler.
- `not_found_handling: single-page-application` — returns `index.html` for unknown paths, enabling
  the hash-based router in `js/app.js`.
- No `main` script → assets-only Worker (no request billing). Add a `src/index.ts` + `main` later if
  you want dynamic features (APIs, auth, etc.).

### CI/CD (GitHub Actions)

`.github/workflows/ci-cd.yml` validates and deploys on every push to `main`:

1. **validate** — `npm ci`, course-data validation (`python3 tools/build_course.py --check`: schema,
   sections/subtopics/install blocks, question→topic references), and JS syntax checks.
2. **deploy** — `npx wrangler deploy` uploads `public/` to Cloudflare Workers (skipped for PRs).

Required repository secrets (Settings → Secrets and variables → Actions):

| Secret | Value |
|---|---|
| `CLOUDFLARE_API_TOKEN` | API token with **Workers Scripts: Edit** permission |
| `CLOUDFLARE_ACCOUNT_ID` | account id (Cloudflare dashboard overview page) |

## Content source (`content/`)

The Markdown in `content/` is the human-readable source material. The website consumes the JSON in
`public/data/`. When you extend the course, update **both**:
- `content/topics/domainN.json` — **deep topic content fragments (source of truth)**: 5–9 key
  concepts, per-subtopic breakdowns (lettered syllabus subtopics + thematic components), toolchain
  installation steps, 6–8 rich sections per topic (mechanics, workflows, real code, pitfalls, exam
  tips with worked examples), and a Module-2-style lab with full solution + verification
- `content/course/<domain>.md` — the write-up, **generated from the fragments** by
  `python3 tools/build_course.py` (which also merges them into `public/data/course.json`)
- `public/data/course.json` + `public/data/questions.json` — the structured content the SPA renders

`content/references/exam-overview.md` documents the real exam structure (two fixed-time modules,
item types, scenario model, scoring). The official syllabus PDF is in `content/references/`.

## Status / roadmap

| Domain | Weight | Course | Depth | Questions | Status |
|---|---|---|---|---|---|
| 1.0 Software Design, Development & Deployment | 20% | ✅ | ✅ 6 topics · 40 sections · 21 subtopics · 22 install tools · ~13.5k prose words | ✅ 27 | built |
| 2.0 Infrastructure as Code | 30% | ✅ | ✅ 9 topics · 63 sections · 32 subtopics · 21 install tools · ~21.1k prose words | ✅ 37 | built (biggest domain) |
| 3.0 Network Programmability & Automation | 25% | ✅ | ✅ 5 topics · 30 sections · 23 subtopics · 14 install tools · ~12.9k prose words | ✅ 23 | built |
| 4.0 Containers | 10% | ✅ | ✅ 3 topics · 20 sections · 12 subtopics · 4 install tools · ~9.8k prose words | ✅ 13 | built |
| 5.0 Security | 15% | ✅ | ✅ 5 topics · 31 sections · 25 subtopics · 9 install tools · ~13.2k prose words | ✅ 20 | built |

The full syllabus is built — all 5 domains (28 topics, **184 deep sections, 237 concepts, 113
subtopic breakdowns (51 lettered), 70 installation entries / 188 steps, 931 rich blocks, ~70.5k
prose words (code/question text excluded)**, 120 questions) are present in `course.json`/`questions.json`, and the full mock exam
(`exam.json` `domainOrder` `["1","2","3","4","5"]`) expands automatically to include every domain.
Every lettered syllabus subtopic (1.1.a–c, 2.3–2.9 lettered lists, 3.2.a–g, 3.3.a–c, 3.5.a–e,
4.1.a–f, 4.2.a–b, 5.1.a–f) is covered explicitly with official id + title verbatim (audited
against `content/references/CCIE_Automation_v1.2_Exam_Topics.pdf`), with real code (not
pseudocode) throughout.

## Exam reference

- Official exam topics page: https://learningnetwork.cisco.com/s/ccie-automation-v1-2-exam-topics
- Exam structure & item types: `content/references/exam-overview.md`
- Official syllabus PDF: `content/references/CCIE_Automation_v1.2_Exam_Topics.pdf`