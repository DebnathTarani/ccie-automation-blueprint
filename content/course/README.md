# Course — CCIE Automation v1.2

The course itself, written in the exact sequence of the official syllabus. Each domain file covers
its topics in order. Every topic follows the same structure:

1. **What it is / why it matters** — the concept and its role in the exam.
2. **Key concepts** — the building blocks you must understand.
3. **Deep sections** — how it works, step-by-step workflows, **real code in practice**
   (Python/YAML/HCL/Dockerfile/CLI — not toy pseudocode), common pitfalls & troubleshooting,
   and exam tips with collapsible worked examples.
4. **Hands-on lab task (Module 2 style)** — a coding/config task with a full multi-step solution
   and a verification step, since the exam is mostly hands-on.
5. **Practice questions (scenario-driven)** — the real CCIE Automation Module 1 item types:
   **single-choice, multiple-answer, drag-and-drop, and matrix decision tables**, each with a
   scenario stem + business context and a `<details>` explanation.

> **Source of truth:** the deep topic content lives in the fragments under `../topics/domainN.json`
> (schema spec in `../topics/README.md`). Run `python3 tools/build_course.py` (from the repo root)
> to merge them into `public/data/course.json` (what the SPA renders) and regenerate these
> Markdown files. Don't hand-edit the generated `.md` files — edit the fragments instead.

> **Why scenario-driven?** The real exam runs one evolving scenario across the whole lab, and items are
> written so several options look plausible — you resolve them by combining the scenario with the
> **business + technical requirements**, not by recall. Each domain file opens with a shared scenario
> you use for its items. See `../references/exam-overview.md` for the full exam structure.

| Domain | File | Weight |
|---|---|---|
| 1.0 Software Design, Development & Deployment | `01-software-design-development-deployment.md` | 20% |
| 2.0 Infrastructure as Code | `02-infrastructure-as-code.md` | 30% |
| 3.0 Network Programmability & Automation | `03-network-programmability-automation.md` | 25% |
| 4.0 Containers | `04-containers.md` | 10% |
| 5.0 Security | `05-security.md` | 15% |

The same practice questions are aggregated (with a full answer key) in `../mock-exam/`, using the
same scenario-driven item types.