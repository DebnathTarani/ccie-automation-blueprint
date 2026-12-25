#!/usr/bin/env python3
"""build_course.py — merges content/topics/domain*.json fragments into
public/data/course.json and regenerates content/course/*.md.

Usage:
  python3 tools/build_course.py          # merge + validate + export markdown
  python3 tools/build_course.py --check  # validate only (no writes)
"""
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FRAGMENT_DIR = os.path.join(ROOT, "content", "topics")
COURSE_JSON = os.path.join(ROOT, "public", "data", "course.json")
QUESTIONS_JSON = os.path.join(ROOT, "public", "data", "questions.json")
COURSE_MD_DIR = os.path.join(ROOT, "content", "course")

MD_NAMES = {
    "1": "01-software-design-development-deployment.md",
    "2": "02-infrastructure-as-code.md",
    "3": "03-network-programmability-automation.md",
    "4": "04-containers.md",
    "5": "05-security.md",
}

VALID_BLOCK_KINDS = {"para", "list", "olist", "code", "table", "callout", "details"}


def load_fragments():
    fragments = []
    for path in sorted(
        f for f in os.listdir(FRAGMENT_DIR) if f.startswith("domain") and f.endswith(".json")
    ):
        with open(os.path.join(FRAGMENT_DIR, path), encoding="utf-8") as fh:
            frag = json.load(fh)
        dom = frag["domain"]
        # Normalize: topics may live as a sibling key (canonical shape) or inside
        # the domain object. If both exist they must be identical.
        sibling = frag.get("topics")
        internal = dom.get("topics")
        if sibling is not None and internal is not None and sibling != internal:
            print(f"ERROR: {path} has conflicting sibling vs internal topics")
            sys.exit(1)
        if sibling is not None:
            dom["topics"] = sibling
        elif internal is None:
            print(f"ERROR: {path} has no topics (sibling or inside domain)")
            sys.exit(1)
        fragments.append({"domain": dom})
    fragments.sort(key=lambda f: str(f["domain"]["id"]))
    return fragments


def check_blocks(tid, blocks, errs):
    for b in blocks:
        kind = b.get("kind")
        if kind not in VALID_BLOCK_KINDS:
            errs.append(f"{tid} unknown block kind {kind}")
        if kind == "para" and "text" not in b:
            errs.append(f"{tid} para missing text")
        if kind in ("list", "olist") and not b.get("items"):
            errs.append(f"{tid} {kind} missing items")
        if kind == "code" and "code" not in b:
            errs.append(f"{tid} code missing code")
        if kind == "table" and ("columns" not in b or "rows" not in b):
            errs.append(f"{tid} table missing columns/rows")
        if kind == "callout" and "text" not in b:
            errs.append(f"{tid} callout missing text")
        if kind == "details" and "summary" not in b:
            errs.append(f"{tid} details missing summary")


def validate(fragments, questions):
    errs = []
    seen_ids = set()
    topic_ids = set()
    for frag in fragments:
        d = frag["domain"]
        for field in ("id", "num", "title", "weight", "summary", "scenario"):
            if field not in d:
                errs.append(f"domain missing {field}")
        if not d.get("topics"):
            errs.append(f"domain {d.get('id')} has no topics")
        for t in d["topics"]:
            for field in ("id", "num", "title", "what", "why", "concepts", "install",
                          "sections", "subtopics", "lab", "summary"):
                if field not in t:
                    errs.append(f"{t.get('id')} missing {field}")
            if t["id"] in seen_ids:
                errs.append(f"duplicate topic id {t['id']}")
            seen_ids.add(t["id"])
            topic_ids.add(t["id"])
            for c in t.get("concepts", []):
                if "term" not in c or "detail" not in c:
                    errs.append(f"{t['id']} concept missing term/detail")
            for inst in t.get("install", []):
                if "tool" not in inst or not inst.get("steps"):
                    errs.append(f"{t['id']} install missing tool/steps")
                for st in inst.get("steps", []):
                    if "title" not in st or "code" not in st:
                        errs.append(f"{t['id']} install step missing title/code")
            for sec in t.get("sections", []):
                if "heading" not in sec or "blocks" not in sec:
                    errs.append(f"{t['id']} section missing heading/blocks")
                check_blocks(t["id"], sec.get("blocks", []), errs)
            for s in t.get("subtopics", []):
                if "title" not in s or "blocks" not in s:
                    errs.append(f"{t['id']} subtopic missing title/blocks")
                check_blocks(t["id"], s.get("blocks", []), errs)
            if "lab" in t:
                for field in ("title", "task", "solution", "verification"):
                    if field not in t["lab"]:
                        errs.append(f"{t['id']} lab missing {field}")
    # questions must reference existing topics
    for q in questions:
        if q["topic"] not in topic_ids:
            errs.append(f"question {q['id']} references unknown topic {q['topic']}")
    return errs


# --- Markdown export ---------------------------------------------------------

def render_block_md(b):
    kind = b.get("kind")
    if kind == "para":
        return b["text"]
    if kind == "list":
        return "\n".join(f"- {i}" for i in b["items"])
    if kind == "olist":
        return "\n".join(f"{n}. {i}" for n, i in enumerate(b["items"], 1))
    if kind == "code":
        caption = f"*{b['caption']}* ({b.get('lang', 'text')})\n\n" if b.get("caption") else ""
        return caption + f"```{b.get('lang', 'text')}\n{b['code']}\n```"
    if kind == "table":
        head = "| " + " | ".join(b["columns"]) + " |"
        sep = "|" + "---|" * len(b["columns"])
        rows = "\n".join("| " + " | ".join(str(c) for c in row) + " |" for row in b["rows"])
        caption = f"**{b['caption']}**\n\n" if b.get("caption") else ""
        return caption + "\n".join([head, sep, rows])
    if kind == "callout":
        label = {"tip": "Tip", "warn": "Warning"}.get(b.get("style"), "Note")
        return f"> **{label}:** {b['text']}"
    if kind == "details":
        inner = b.get("blocks") or [{"kind": "para", "text": b.get("text", "")}]
        body = "\n\n".join(render_block_md(x) for x in inner)
        return (
            f"<details>\n<summary>{b['summary']}</summary>\n\n{body}\n\n</details>"
        )
    return ""


def render_question_md(q):
    type_label = {"single": "single-choice", "multi": "multiple-answer",
                  "drag": "drag-and-drop", "matrix": "matrix"}[q["type"]]
    lines = [f"**{q['id']}.** *(Topic {q['topic']} · {type_label})* {q['stem']}", ""]
    if q["type"] in ("single", "multi"):
        lines += [f"- {o['id']}. {o['text']}" for o in q["options"]]
        lines.append("")
    elif q["type"] == "drag" and q.get("subtype") == "order":
        lines.append("```")
        lines += [f"[ ] {i['text']}" for i in q["items"]]
        lines.append("```")
        lines.append("")
    elif q["type"] == "drag" and q.get("subtype") == "match":
        lines.append("Options: " + " · ".join(r["text"] for r in q["right"]))
        lines.append("")
    elif q["type"] == "matrix":
        lines.append("| Requirement | " + " | ".join(c["text"] for c in q["cols"]) + " |")
        lines.append("|" + "---|" * (len(q["cols"]) + 1))
        lines += [
            "| " + r["text"] + " | " + " | ".join("" for _ in q["cols"]) + " |"
            for r in q["rows"]
        ]
        lines.append("")
    answer = ", ".join(q["answer"]) if q["type"] in ("single", "multi") else None
    if q["type"] == "drag" and q.get("subtype") == "order":
        answer = " → ".join(
            next(i["text"] for i in q["items"] if i["id"] == cid) for cid in q["correctOrder"]
        )
    elif q["type"] == "drag" and q.get("subtype") == "match":
        answer = "; ".join(
            f"{next(l['text'] for l in q['left'] if l['id'] == k)} → "
            f"{next(r['text'] for r in q['right'] if r['id'] == v)}"
            for k, v in q["matches"].items()
        )
    elif q["type"] == "matrix":
        answer = "; ".join(
            f"{next(r['text'] for r in q['rows'] if r['id'] == c['row'])} → "
            f"{next(c_['text'] for c_ in q['cols'] if c_['id'] == c['col'])}"
            for c in q["correct"]
        )
    lines += [
        "<details>",
        "<summary>Answer & explanation</summary>",
        f"**{answer}.** {q['explanation']}",
        "</details>",
        "",
    ]
    return "\n".join(lines)


def render_install_md(inst):
    lines = [f"### Installation & setup — {inst['tool']}", ""]
    for n, st in enumerate(inst.get("steps", []), 1):
        lines += [f"{n}. **{st['title']}**", ""]
        lines += [f"```{st.get('lang', 'bash')}", st["code"], "```"]
        if st.get("note"):
            lines += ["", f"*{st['note']}*"]
        lines.append("")
    return "\n".join(lines)


def render_subtopics_md(t):
    lines = ["### Subtopic breakdown", ""]
    for s in t.get("subtopics", []):
        head = f"#### {s['id']} — {s['title']}" if s.get("id") else f"#### {s['title']}"
        lines += [head, ""]
        lines += [render_block_md(b) for b in s["blocks"]]
        lines.append("")
    return "\n".join(lines)


def export_markdown(fragments, questions):
    by_topic = {}
    for q in questions:
        by_topic.setdefault(q["topic"], []).append(q)
    written = []
    for frag in fragments:
        d = frag["domain"]
        lines = [f"# Domain {d['num']} — {d['title']} ({d['weight']}%)", ""]
        lines += [d["summary"], ""]
        lines += [f"> **Shared scenario:** {d['scenario']}", "", "---", ""]
        for t in d["topics"]:
            lines += [f"## Topic {t['num']} — {t['title']}", ""]
            lines += [t["what"], ""]
            lines += [f"*Why it matters:* {t['why']}", ""]
            if t.get("concepts"):
                lines += ["### Key concepts", ""]
                lines += [
                    f"- **{c['term']}** — {c['detail']}" + (f" *(tool: {c['tool']})*" if c.get("tool") else "")
                    for c in t["concepts"]
                ]
                lines.append("")
            if t.get("install"):
                for inst in t["install"]:
                    lines += [render_install_md(inst), ""]
            for sec in t["sections"]:
                lines += [f"### {sec['heading']}", ""]
                lines += [render_block_md(b) for b in sec["blocks"]]
                lines.append("")
            if t.get("subtopics"):
                lines += [render_subtopics_md(t), ""]
            if t.get("table"):
                lines += [f"### {t['table'].get('caption', 'Reference table')}", ""]
                lines += [render_block_md({**t["table"], "kind": "table"})]
                lines.append("")
            if t.get("snippets"):
                lines += ["### Snippets / pseudocode", ""]
                for s in t["snippets"]:
                    lines += [render_block_md({**s, "kind": "code"})]
                lines.append("")
            lab = t["lab"]
            lines += [
                "### Hands-on lab task (Module 2 style)",
                "",
                f"> **Task — {lab['title']}:** {lab['task']}",
                "",
                f"```{lab.get('lang', 'text')}",
                lab["solution"],
                "```",
                "",
                f"*Verification:* {lab['verification']}",
                "",
            ]
            qs = by_topic.get(t["id"], [])
            if qs:
                lines += ["### Practice questions (scenario-driven)", ""]
                lines += [render_question_md(q) for q in qs]
            lines += [f"> **Summary:** {t['summary']}", "", "---", ""]
        path = os.path.join(COURSE_MD_DIR, MD_NAMES[str(d["id"])])
        with open(path, "w", encoding="utf-8") as fh:
            fh.write("\n".join(lines))
        written.append(path)
    return written


def main():
    check_only = "--check" in sys.argv
    force = "--force" in sys.argv
    fragments = load_fragments()
    # Safety: never overwrite course.json with a partial merge — all five domain
    # fragments must exist unless --force is given (e.g. deliberate single-domain rebuild).
    if len(fragments) < 5 and not force:
        print(f"ERROR: only {len(fragments)} of 5 domain fragments present; "
              "refusing to merge (would strip domains from course.json). "
              "Use --force to override.")
        sys.exit(1)
    with open(QUESTIONS_JSON, encoding="utf-8") as fh:
        questions = json.load(fh)["questions"]
    errs = validate(fragments, questions)
    print(f"fragments: {len(fragments)} domains, "
          f"{sum(len(f['domain']['topics']) for f in fragments)} topics, "
          f"{len(questions)} questions")
    if errs:
        print(f"VALIDATION ERRORS ({len(errs)}):")
        for e in errs:
            print("  -", e)
        sys.exit(1)
    print("validation: 0 errors")
    if check_only:
        return

    # preserve the exam meta block from the existing course.json
    exam_meta = {}
    if os.path.exists(COURSE_JSON):
        with open(COURSE_JSON, encoding="utf-8") as fh:
            exam_meta = json.load(fh).get("exam", {})
    course = {"exam": exam_meta, "domains": [f["domain"] for f in fragments]}
    with open(COURSE_JSON, "w", encoding="utf-8") as fh:
        json.dump(course, fh, indent=2, ensure_ascii=False)
    print(f"wrote {COURSE_JSON}")

    written = export_markdown(fragments, questions)
    for p in written:
        print(f"wrote {p}")


if __name__ == "__main__":
    main()