// app.js — SPA entry module: loads data, sets up theme + hash router, and renders views.
//
// Routes (hash-based, portable across any static host):
//   #/                -> home (exam overview + domain cards)
//   #/domain/:id      -> domain view (topics + scenario + practice link)
//   #/study/:topicId  -> topic study (explanation, concepts, snippets, lab task)
//   #/practice/:id    -> practice mode (study-mode questions with feedback)
//   #/exam            -> full mock exam (timed, no-back, scored)

import {
  loadData, domains, domainById, topicById, questionsForDomain, examQuestionList,
} from "./data.js";
import { buildQuestion } from "./quiz.js";
import { runExam } from "./exam.js";

const view = document.getElementById("view");
let DATA = null;

async function boot() {
  try {
    DATA = await loadData();
  } catch (err) {
    view.innerHTML = `<p class="callout warn">Could not load course data: ${escapeHtml(err.message)}.
      Run <code>wrangler dev</code> or serve <code>public/</code> over HTTP.</p>`;
    return;
  }
  setupTheme();
  setupRouter();
  route();
}

// --- theme ---------------------------------------------------------------

function setupTheme() {
  const saved = localStorage.getItem("ccie-theme");
  if (saved === "dark" || saved === "light") document.documentElement.dataset.theme = saved;
  const btn = document.getElementById("theme-toggle");
  if (!btn) return;
  btn.addEventListener("click", () => {
    const cur = document.documentElement.dataset.theme || "light";
    const next = cur === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    localStorage.setItem("ccie-theme", next);
  });
}

// --- router --------------------------------------------------------------

function setupRouter() {
  window.addEventListener("hashchange", route);
}

function route() {
  const hash = (location.hash || "#/").replace(/^#/, "");
  const parts = hash.split("/").filter(Boolean);

  let el;
  if (parts.length === 0) {
    el = renderHome();
  } else if (parts[0] === "domain" && parts[1]) {
    el = renderDomain(parts[1]);
  } else if (parts[0] === "study" && parts[1]) {
    el = renderTopic(parts[1]);
  } else if (parts[0] === "practice" && parts[1]) {
    el = renderPractice(parts[1]);
  } else if (parts[0] === "exam") {
    el = renderExam();
  } else {
    el = renderNotFound(hash);
  }

  view.innerHTML = "";
  view.appendChild(el);
  setActiveNav(parts[0]);
  view.focus();
}

function setActiveNav(first) {
  const links = document.querySelectorAll("[data-nav]");
  links.forEach((a) => {
    const nav = a.dataset.nav;
    let active = false;
    if (nav === "home" && (!first || first === "")) active = true;
    if (nav === "domains" && ["domain", "study", "practice"].includes(first)) active = true;
    if (nav === "exam" && first === "exam") active = true;
    a.classList.toggle("active", active);
  });
}

// --- views ---------------------------------------------------------------

function renderHome() {
  const frag = document.createDocumentFragment();

  const head = el("div", "page-head");
  head.appendChild(el("div", "eyebrow", "CCIE Automation Practical v1.2"));
  const h1 = el("h1");
  h1.textContent = "Interactive exam-prep course";
  head.appendChild(h1);
  head.appendChild(el("p", "subtitle",
    "Scenario-driven practice in the real exam's item types, plus a timed mock exam. Work through the domains below, or jump straight to the full mock exam."));
  frag.appendChild(head);

  // exam facts
  const facts = el("div", "card");
  const factsTitle = el("h3");
  factsTitle.textContent = "Exam at a glance";
  facts.appendChild(factsTitle);
  const table = document.createElement("table");
  table.className = "kv-table";
  const ex = DATA.course.exam || {};
  const rows = [
    ["Format", ex.format || "8-hour hands-on, pass/fail, closed book"],
    ["Modules", "Design (3h, web items) · Develop/Test/Deploy/Maintain (5h, hybrid)"],
    ["First test date", ex.firstDate || "March 23, 2027"],
    ["Price", ex.price || "$1,600 USD (or Cisco Learning Credits)"],
    ["Prerequisite", ex.prerequisite || "350-901 DEVCOR"],
    ["Result", ex.result || "Pass/fail, typically within 48h"],
  ];
  rows.forEach(([k, v]) => {
    const tr = document.createElement("tr");
    const th = document.createElement("th");
    th.textContent = k;
    const td = document.createElement("td");
    td.textContent = v;
    tr.appendChild(th);
    tr.appendChild(td);
    table.appendChild(tr);
  });
  facts.appendChild(table);
  frag.appendChild(facts);

  // domain cards
  const gridHead = el("div", "eyebrow", "Domains (syllabus order & weights)");
  gridHead.style.marginTop = "24px";
  frag.appendChild(gridHead);

  const grid = el("div", "card-grid");
  grid.style.marginTop = "12px";
  domains(DATA.course).forEach((d) => {
    const card = el("div", "card");
    const numBadge = el("span", "weight-badge", `${d.weight}%`);
    const h3 = el("h3");
    h3.textContent = `${d.num} ${d.title}`;
    const meta = el("div", "card-meta",
      `${d.topics.length} topics · ${questionsForDomain(DATA.questions, d.id).length} practice questions`);
    const link = document.createElement("a");
    link.href = `#/domain/${d.id}`;
    link.textContent = "Open domain →";
    link.style.fontWeight = "600";
    card.appendChild(numBadge);
    card.appendChild(h3);
    card.appendChild(meta);
    card.appendChild(link);
    grid.appendChild(card);
  });
  frag.appendChild(grid);

  // quick links
  const actions = el("div", "row");
  actions.style.marginTop = "24px";
  const examBtn = document.createElement("a");
  examBtn.className = "btn btn-primary";
  examBtn.href = "#/exam";
  examBtn.textContent = "Full mock exam →";
  const practiceBtn = document.createElement("a");
  practiceBtn.className = "btn";
  practiceBtn.href = "#/practice/1";
  practiceBtn.textContent = "Practice Domain 1 →";
  actions.appendChild(examBtn);
  actions.appendChild(practiceBtn);
  frag.appendChild(actions);

  return frag;
}

function renderDomain(id) {
  const d = domainById(DATA.course, id);
  if (!d) return renderNotFound(`domain/${id}`);

  const frag = document.createDocumentFragment();
  const head = el("div", "page-head");
  head.appendChild(el("div", "eyebrow", `Domain ${d.num} · ${d.weight}% of exam`));
  const h1 = el("h1");
  h1.textContent = d.title;
  head.appendChild(h1);
  if (d.summary) head.appendChild(el("p", "subtitle", d.summary));
  frag.appendChild(head);

  if (d.scenario) {
    const callout = el("div", "callout");
    const strong = document.createElement("strong");
    strong.textContent = "Shared scenario: ";
    callout.appendChild(strong);
    callout.appendChild(document.createTextNode(d.scenario));
    frag.appendChild(callout);
  }

  const listHead = el("div", "eyebrow", "Topics");
  listHead.style.marginTop = "20px";
  frag.appendChild(listHead);

  const list = el("ul", "topic-list");
  list.style.marginTop = "10px";
  d.topics.forEach((t) => {
    const li = el("li", "topic-item");
    li.appendChild(el("span", "topic-num", t.num));
    const titleWrap = el("div", "topic-title");
    const link = document.createElement("a");
    link.href = `#/study/${t.id}`;
    link.textContent = t.title;
    titleWrap.appendChild(link);
    li.appendChild(titleWrap);
    const studyLink = document.createElement("a");
    studyLink.href = `#/study/${t.id}`;
    studyLink.className = "btn btn-sm";
    studyLink.textContent = "Study";
    li.appendChild(studyLink);
    list.appendChild(li);
  });
  frag.appendChild(list);

  const actions = el("div", "row");
  actions.style.marginTop = "20px";
  const practiceBtn = document.createElement("a");
  practiceBtn.className = "btn btn-primary";
  practiceBtn.href = `#/practice/${d.id}`;
  practiceBtn.textContent = "Practice this domain →";
  actions.appendChild(practiceBtn);
  frag.appendChild(actions);

  return frag;
}

function renderTopic(topicId) {
  const found = topicById(DATA.course, topicId);
  if (!found) return renderNotFound(`study/${topicId}`);
  const { domain: d, topic: t } = found;

  const frag = document.createDocumentFragment();
  const head = el("div", "page-head");
  head.appendChild(el("div", "eyebrow", `Domain ${d.num} · Topic ${t.num}`));
  const h1 = el("h1");
  h1.textContent = t.title;
  head.appendChild(h1);
  const back = document.createElement("a");
  back.href = `#/domain/${d.id}`;
  back.textContent = `← Back to Domain ${d.num}`;
  back.className = "muted";
  head.appendChild(back);
  frag.appendChild(head);

  const prose = el("div", "prose");

  if (t.what) {
    prose.appendChild(el("h3", undefined, "What it is / why it matters"));
    const p = document.createElement("p");
    p.textContent = t.what;
    prose.appendChild(p);
  }
  if (t.why) {
    const p = document.createElement("p");
    p.className = "muted";
    p.textContent = t.why;
    prose.appendChild(p);
  }

  if (t.concepts && t.concepts.length) {
    prose.appendChild(el("h3", undefined, "Key concepts"));
    const ul = document.createElement("ul");
    t.concepts.forEach((c) => {
      const li = document.createElement("li");
      const strong = document.createElement("strong");
      strong.textContent = c.term;
      li.appendChild(strong);
      li.appendChild(document.createTextNode(" — " + c.detail));
      if (c.tool) {
        const tool = document.createElement("span");
        tool.className = "pill";
        tool.style.marginLeft = "8px";
        tool.textContent = c.tool;
        li.appendChild(tool);
      }
      ul.appendChild(li);
    });
    prose.appendChild(ul);
  }

  // Installation & setup steps for the topic's toolchain
  if (t.install && t.install.length) {
    t.install.forEach((inst) => {
      prose.appendChild(el("h3", undefined, `Installation & setup — ${inst.tool}`));
      const ol = document.createElement("ol");
      ol.className = "install-steps";
      (inst.steps || []).forEach((st) => {
        const li = document.createElement("li");
        const strong = document.createElement("strong");
        strong.textContent = st.title || "";
        li.appendChild(strong);
        if (st.code) {
          const pre = document.createElement("pre");
          const code = document.createElement("code");
          code.textContent = st.code;
          pre.appendChild(code);
          li.appendChild(pre);
        }
        if (st.note) {
          const note = el("div", "muted");
          note.style.fontSize = "0.85rem";
          note.textContent = st.note;
          li.appendChild(note);
        }
        ol.appendChild(li);
      });
      prose.appendChild(ol);
    });
  }

  // Deep content sections (rich blocks: para/list/olist/code/table/callout/details)
  if (t.sections && t.sections.length) {
    t.sections.forEach((sec) => {
      if (sec.heading) prose.appendChild(el("h3", undefined, sec.heading));
      (sec.blocks || []).forEach((b) => renderBlock(b, prose));
    });
  }

  // Subtopic breakdown — each lettered syllabus subtopic (or thematic component)
  // with its own explanation + real code examples
  if (t.subtopics && t.subtopics.length) {
    prose.appendChild(el("h3", undefined, "Subtopic breakdown"));
    t.subtopics.forEach((s) => {
      const h = document.createElement("h4");
      h.className = "subtopic-head";
      h.textContent = s.id ? `${s.id} — ${s.title}` : s.title;
      prose.appendChild(h);
      (s.blocks || []).forEach((b) => renderBlock(b, prose));
    });
  }

  if (t.table) {
    if (t.table.caption) prose.appendChild(el("h3", undefined, t.table.caption));
    const table = document.createElement("table");
    table.className = "kv-table";
    const thead = document.createElement("thead");
    const hr = document.createElement("tr");
    t.table.columns.forEach((col) => {
      const th = document.createElement("th");
      th.textContent = col;
      hr.appendChild(th);
    });
    thead.appendChild(hr);
    table.appendChild(thead);
    const tbody = document.createElement("tbody");
    t.table.rows.forEach((row) => {
      const tr = document.createElement("tr");
      row.forEach((cell) => {
        const td = document.createElement("td");
        td.textContent = cell;
        tr.appendChild(td);
      });
      tbody.appendChild(tr);
    });
    table.appendChild(tbody);
    prose.appendChild(table);
  }

  if (t.snippets && t.snippets.length) {
    prose.appendChild(el("h3", undefined, "Snippets / pseudocode"));
    t.snippets.forEach((s) => {
      if (s.caption) {
        const cap = el("div", "muted");
        cap.style.fontSize = "0.8rem";
        cap.textContent = `${s.lang || "text"} — ${s.caption}`;
        prose.appendChild(cap);
      }
      const pre = document.createElement("pre");
      const code = document.createElement("code");
      code.textContent = s.code;
      pre.appendChild(code);
      prose.appendChild(pre);
    });
  }

  if (t.lab) {
    const callout = el("div", "callout");
    const labTitle = document.createElement("strong");
    labTitle.textContent = `Hands-on lab task — ${t.lab.title}: `;
    callout.appendChild(labTitle);
    callout.appendChild(document.createTextNode(t.lab.task));
    prose.appendChild(callout);
    if (t.lab.solution) {
      const pre = document.createElement("pre");
      const code = document.createElement("code");
      code.textContent = t.lab.solution;
      pre.appendChild(code);
      prose.appendChild(pre);
    }
    if (t.lab.verification) {
      const ver = el("div", "muted");
      ver.style.fontSize = "0.85rem";
      ver.textContent = "Verification: " + t.lab.verification;
      prose.appendChild(ver);
    }
  }

  if (t.summary) {
    const callout = el("div", "callout");
    const strong = document.createElement("strong");
    strong.textContent = "Summary: ";
    callout.appendChild(strong);
    callout.appendChild(document.createTextNode(t.summary));
    prose.appendChild(callout);
  }

  frag.appendChild(prose);

  // practice link for this topic's questions
  const topicQuestions = DATA.questions.questions.filter((q) => String(q.topic) === String(t.id));
  if (topicQuestions.length) {
    const actions = el("div", "row");
    actions.style.marginTop = "20px";
    const practiceBtn = document.createElement("a");
    practiceBtn.className = "btn btn-primary";
    practiceBtn.href = `#/practice/${d.id}`;
    practiceBtn.textContent = `Practice ${topicQuestions.length} questions →`;
    actions.appendChild(practiceBtn);
    frag.appendChild(actions);
  }

  return frag;
}

// renderBlock — renders one deep-content block from a topic section into `parent`.
// Supported kinds: para, list, olist, code, table, callout (tip|warn|default), details.
function renderBlock(b, parent) {
  if (!b || !b.kind) return;
  if (b.kind === "para") {
    const p = document.createElement("p");
    p.textContent = b.text || "";
    parent.appendChild(p);
    return;
  }
  if (b.kind === "list" || b.kind === "olist") {
    const listEl = document.createElement(b.kind === "list" ? "ul" : "ol");
    (b.items || []).forEach((item) => {
      const li = document.createElement("li");
      li.textContent = item;
      listEl.appendChild(li);
    });
    parent.appendChild(listEl);
    return;
  }
  if (b.kind === "code") {
    if (b.caption) {
      const cap = el("div", "muted");
      cap.style.fontSize = "0.8rem";
      cap.textContent = `${b.lang || "text"} — ${b.caption}`;
      parent.appendChild(cap);
    }
    const pre = document.createElement("pre");
    const code = document.createElement("code");
    code.textContent = b.code || "";
    pre.appendChild(code);
    parent.appendChild(pre);
    return;
  }
  if (b.kind === "table") {
    if (b.caption) parent.appendChild(el("h3", undefined, b.caption));
    const table = document.createElement("table");
    table.className = "kv-table";
    const thead = document.createElement("thead");
    const hr = document.createElement("tr");
    (b.columns || []).forEach((col) => {
      const th = document.createElement("th");
      th.textContent = col;
      hr.appendChild(th);
    });
    thead.appendChild(hr);
    table.appendChild(thead);
    const tbody = document.createElement("tbody");
    (b.rows || []).forEach((row) => {
      const tr = document.createElement("tr");
      row.forEach((cell) => {
        const td = document.createElement("td");
        td.textContent = cell;
        tr.appendChild(td);
      });
      tbody.appendChild(tr);
    });
    table.appendChild(tbody);
    parent.appendChild(table);
    return;
  }
  if (b.kind === "callout") {
    const callout = el("div", "callout" + (b.style === "warn" ? " warn" : b.style === "tip" ? " tip" : ""));
    callout.appendChild(document.createTextNode(b.text || ""));
    parent.appendChild(callout);
    return;
  }
  if (b.kind === "details") {
    const det = document.createElement("details");
    det.className = "explanation";
    const summary = document.createElement("summary");
    summary.textContent = b.summary || "Details";
    det.appendChild(summary);
    const body = el("div", "expl-body");
    (b.blocks || [{ kind: "para", text: b.text || "" }]).forEach((inner) => renderBlock(inner, body));
    det.appendChild(body);
    parent.appendChild(det);
    return;
  }
}

function renderPractice(domainId) {
  const d = domainById(DATA.course, domainId);
  if (!d) return renderNotFound(`practice/${domainId}`);
  const qs = questionsForDomain(DATA.questions, domainId);

  const frag = document.createDocumentFragment();
  const head = el("div", "page-head");
  head.appendChild(el("div", "eyebrow", `Practice · Domain ${d.num}`));
  const h1 = el("h1");
  h1.textContent = `${d.title} — practice`;
  head.appendChild(h1);
  head.appendChild(el("p", "subtitle",
    "Answer each question, then reveal the explanation. These mirror the real exam's item types (single-choice, multiple-answer, drag-and-drop, matrix)."));
  frag.appendChild(head);

  const list = el("div");
  qs.forEach((q) => {
    const { el: qEl } = buildQuestion(q, "study");
    list.appendChild(qEl);
  });
  frag.appendChild(list);

  const actions = el("div", "row");
  actions.style.marginTop = "20px";
  const back = document.createElement("a");
  back.className = "btn";
  back.href = `#/domain/${d.id}`;
  back.textContent = "← Back to domain";
  const examBtn = document.createElement("a");
  examBtn.className = "btn btn-primary";
  examBtn.href = "#/exam";
  examBtn.textContent = "Full mock exam →";
  actions.appendChild(back);
  actions.appendChild(examBtn);
  frag.appendChild(actions);

  return frag;
}

function renderExam() {
  const frag = document.createDocumentFragment();
  const head = el("div", "page-head");
  head.appendChild(el("div", "eyebrow", "Full mock exam"));
  const h1 = el("h1");
  h1.textContent = DATA.exam.name || "CCIE Automation v1.2 — Full Mock Exam";
  head.appendChild(h1);
  if (DATA.exam.description) head.appendChild(el("p", "subtitle", DATA.exam.description));
  frag.appendChild(head);

  const examContainer = el("div");
  examContainer.id = "exam-root";
  // Render synchronously — runExam populates the container and does NOT require it to
  // already be in the document. route() appends the fragment (container included) right after.
  runExam(examQuestionList(DATA.questions, DATA.exam, DATA.course), DATA.exam, examContainer);
  frag.appendChild(examContainer);

  return frag;
}

function renderNotFound(hash) {
  const frag = document.createDocumentFragment();
  const head = el("div", "page-head");
  const h1 = el("h1");
  h1.textContent = "Page not found";
  head.appendChild(h1);
  head.appendChild(el("p", "subtitle", `No view matches "#/${escapeHtml(hash)}".`));
  frag.appendChild(head);
  const back = document.createElement("a");
  back.className = "btn";
  back.href = "#/";
  back.textContent = "← Back to home";
  frag.appendChild(back);
  return frag;
}

// --- helpers ---------------------------------------------------------------

function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text != null) node.textContent = text;
  return node;
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[c]));
}

boot();