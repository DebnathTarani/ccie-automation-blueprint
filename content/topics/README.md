# Topic content fragments — deep course source

These fragments are the **source of truth** for the deep course content. Each domain has one file
(`domain1.json` … `domain5.json`). `tools/build_course.py` merges them into
`public/data/course.json` (what the SPA renders) and regenerates `content/course/*.md`.

## Why fragments instead of editing course.json directly

- One file per domain → no merge conflicts, easy to review/extend per domain.
- The build script validates structure and regenerates both the JSON and the Markdown in one step.

## Fragment file shape

```json
{
  "domain": {
    "id": "1", "num": "1.0", "title": "…", "weight": 20,
    "summary": "…", "scenario": "…"
  },
  "topics": [ { …topic objects… } ]
}
```

The canonical shape puts `topics` as a **sibling** of `domain`. `tools/build_course.py` also
accepts topics inside the `domain` object (it normalizes both), but if both are present they
must be identical.

The `domain` object's `id/num/title/weight/summary/scenario` **must be copied verbatim** from
`public/data/course.json` (they are already correct). Only the `topics` array is rewritten/deepened.

## Topic object schema

| Field | Required | Depth target |
|---|---|---|
| `id`, `num`, `title` | yes | copy verbatim from current course.json |
| `what` | yes | 2–4 sentences: precise definition + role in the exam |
| `why` | yes | 1–3 sentences: exam relevance (module, item types) |
| `concepts` | yes | **5–9** entries `{term, detail, tool?}`; `detail` = 1–3 technically precise sentences |
| `install` | yes | **array** of `{tool, steps[]}` — official installation/setup steps for the topic's toolchain (see below) |
| `sections` | yes | **4–6** sections (see below) — the deep teaching body |
| `subtopics` | yes | **per-subtopic breakdown** (see below) — every lettered syllabus subtopic (or thematic component) with explanation + real code examples |
| `table`, `snippets` | no | legacy/optional; prefer putting tables & code inside `sections` |
| `lab` | yes | `{title, task, lang, solution, verification}`; solution = multi-step, 15–40 lines of real code/commands |
| `summary` | yes | 2–3 sentence recap |

> **Additive-only rule:** deepening a fragment must never remove or rewrite existing fields —
> `subtopics` and `install` are appended alongside the existing content.

## `install` schema

```json
"install": [
  {
    "tool": "Ansible",
    "steps": [
      { "title": "Install Ansible (pip)", "code": "python3 -m pip install --user ansible", "note": "…" },
      { "title": "Verify", "code": "ansible --version", "note": "…" }
    ]
  }
]
```

- One entry per relevant tool (e.g. Terraform **and** OpenTofu for 2.8; pyATS **and** Netmiko for 3.2).
- 2–6 steps per tool: official install method (pip/apt/package docs), config/setup where relevant,
  and a **verification** command. `note` optional. No invented package names.

## `subtopics` schema

```json
"subtopics": [
  { "id": "2.7.a", "title": "Loop control", "blocks": [ …rich blocks… ] }
]
```

- **Topics with lettered syllabus subtopics** (1.1.a–c, 2.3.a–b, 2.4.a–e, 2.7.a–d, 2.8.a–f,
  2.9.a–b, 3.2.a–g, 3.3.a–c, 3.5.a–e, 4.1.a–f, 4.2.a–b, 5.1.a–f): one entry per letter, with the
  **official id + title verbatim**.
- **Topics without lettered subtopics**: thematic component breakdowns (descriptive titles only —
  do NOT invent official lettered ids; omit `id`).
- Each entry: 1–3 explanation paragraphs (what/why/how it works in practice) + **at least one real
  code example block** (10–30 lines) + optional pitfall callout / exam-tip details block.
- Same rich block kinds as sections (`para/list/olist/code/table/callout/details`).

## Section schema

```json
{ "heading": "How it works", "blocks": [ …block objects… ] }
```

Block kinds:

| Kind | Shape | Renders as |
|---|---|---|
| `para` | `{kind, text}` | paragraph |
| `list` | `{kind, items[]}` | bulleted list |
| `olist` | `{kind, items[]}` | numbered list (workflows) |
| `code` | `{kind, lang, caption, code}` | caption + fenced code (`python/yaml/bash/json/text/…`) |
| `table` | `{kind, caption, columns[], rows[][]}` | comparison table |
| `callout` | `{kind, style, text}` | `style: "tip" \| "warn"` (omit = info) |
| `details` | `{kind, summary, blocks[]}` (or `text`) | collapsible deep-dive / worked example |

## Required section themes per topic

Every topic must include sections covering:

1. **Core mechanics / how it works** — para + list + real code.
2. **Step-by-step workflow** (where applicable) — `olist` + code/table.
3. **Code & configuration in practice** — at least one real, syntactically correct code block
   (no toy pseudocode; use real Python/Ansible YAML/Terraform HCL/Dockerfile/OpenSSL CLI/etc.).
4. **Common pitfalls & troubleshooting** — list/table + a `warn` callout.
5. **Exam tips** — list + 1–2 `details` blocks with worked mini-examples (scenario → reasoning → answer).

Plus: weave the **Acme Corp scenario** where it aids understanding (the exam is scenario-driven),
and cover **every lettered subtopic** from the official syllabus (`/tmp/topics.txt`,
`content/references/exam-overview.md`) explicitly — e.g. 2.7.a–d, 2.8.a–f, 3.2.a–g, 3.3.a–c,
3.5.a–e, 4.1.a–f, 5.1.a–f.

## Quality gates

- Total depth per topic: ~900–1600 words of student-facing content.
- All code blocks must be correct and runnable-shaped; elide only with explicit `# …` comments.
- No placeholder text ("TBD", "…", lorem). No duplication between sections and legacy fields.
- Validate with `python3 -c "import json; json.load(open('content/topics/domainN.json'))"`.