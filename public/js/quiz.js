// quiz.js — renders and grades question items of every type used by the exam:
//   single   : single-choice (radio)
//   multi    : multiple-answer (checkbox, partial credit possible)
//   drag     : drag-and-drop — subtype "order" (reorder) or "match" (left→right)
//   matrix   : matrix decision table (tick correct cells)
//
// buildQuestion(q, mode) returns { el, getAnswer, grade }.
//   mode = "study"  -> wires a "Check answer" button that reveals feedback + explanation
//   mode = "exam"   -> captures input only (no feedback until the exam is scored)

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

export function buildQuestion(q, mode) {
  const el = document.createElement("section");
  el.className = "quiz-question";
  el.dataset.qid = q.id;

  const meta = document.createElement("div");
  meta.className = "quiz-meta";
  meta.appendChild(tag("topic", `Topic ${q.topic}`));
  meta.appendChild(tag("type", typeLabel(q)));
  el.appendChild(meta);

  const stem = document.createElement("p");
  stem.className = "quiz-stem";
  stem.textContent = q.stem;
  el.appendChild(stem);

  const body = document.createElement("div");
  body.className = "quiz-body";
  el.appendChild(body);

  let getAnswer = () => ({});
  let gradeFn = () => ({ correct: false, partial: false });

  let content = null;
  switch (q.type) {
    case "single": { const r = buildSingle(q);  content = r.el; getAnswer = r.getAnswer; gradeFn = r.grade; break; }
    case "multi":  { const r = buildMulti(q);   content = r.el; getAnswer = r.getAnswer; gradeFn = r.grade; break; }
    case "drag":   { const r = (q.subtype === "match" ? buildDragMatch(q) : buildDragOrder(q)); content = r.el; getAnswer = r.getAnswer; gradeFn = r.grade; break; }
    case "matrix": { const r = buildMatrix(q);  content = r.el; getAnswer = r.getAnswer; gradeFn = r.grade; break; }
    default: break;
  }
  if (content) body.appendChild(content);
  else body.textContent = "(unknown question type)";

  const state = { answered: false };

  if (mode === "study") {
    const actions = document.createElement("div");
    actions.className = "row";
    actions.style.marginTop = "12px";
    const check = document.createElement("button");
    check.className = "btn btn-primary btn-sm";
    check.type = "button";
    check.textContent = "Check answer";
    check.addEventListener("click", () => {
      if (state.answered) return;
      const ans = getAnswer();
      const result = gradeFn(ans);
      state.answered = true;
      revealFeedback(q, result, el, ans);
      check.disabled = true;
      check.textContent = "Checked";
    });
    actions.appendChild(check);
    el.appendChild(actions);
  }

  return { el, getAnswer, grade: gradeFn };
}

// --- item type builders ----------------------------------------------------

function buildSingle(q) {
  const getAnswer = () => ({ selected: current.selected });
  const grade = (ans) => ({
    correct: ans.selected === q.answer[0],
    partial: false,
  });

  const ul = document.createElement("ul");
  ul.className = "options";
  const current = { selected: null };
  const opts = [];

  q.options.forEach((opt, i) => {
    const li = document.createElement("li");
    li.className = "option";
    const label = document.createElement("label");
    label.style.display = "flex";
    label.style.gap = "10px";
    label.style.alignItems = "flex-start";
    label.style.flex = "1";
    label.style.cursor = "pointer";

    const input = document.createElement("input");
    input.type = "radio";
    input.name = `q-${q.id}`;
    input.value = opt.id;
    input.addEventListener("change", () => {
      current.selected = opt.id;
      opts.forEach((o) => o.li.classList.remove("selected"));
      li.classList.add("selected");
    });

    const letter = document.createElement("span");
    letter.className = "opt-letter";
    letter.textContent = `${opt.id}.`;

    const text = document.createElement("span");
    text.textContent = opt.text;

    label.appendChild(input);
    label.appendChild(letter);
    label.appendChild(text);
    li.appendChild(label);
    ul.appendChild(li);
    opts.push({ li, input, id: opt.id });
  });

  return { el: ul, getAnswer, grade };
}

function buildMulti(q) {
  const getAnswer = () => ({ selected: current.selected.slice().sort() });
  const grade = (ans) => {
    const correctSet = new Set(q.answer);
    const selSet = new Set(ans.selected);
    const exact = correctSet.size === selSet.size && [...correctSet].every((x) => selSet.has(x));
    const overlap = [...correctSet].filter((x) => selSet.has(x)).length;
    const wrong = [...selSet].filter((x) => !correctSet.has(x)).length;
    return { correct: exact, partial: !exact && overlap > 0 && wrong === 0, wrong };
  };

  const ul = document.createElement("ul");
  ul.className = "options";
  const current = { selected: [] };
  const opts = [];

  q.options.forEach((opt) => {
    const li = document.createElement("li");
    li.className = "option";
    const label = document.createElement("label");
    label.style.display = "flex";
    label.style.gap = "10px";
    label.style.alignItems = "flex-start";
    label.style.flex = "1";
    label.style.cursor = "pointer";

    const input = document.createElement("input");
    input.type = "checkbox";
    input.name = `q-${q.id}`;
    input.value = opt.id;
    input.addEventListener("change", () => {
      if (input.checked) {
        if (!current.selected.includes(opt.id)) current.selected.push(opt.id);
      } else {
        current.selected = current.selected.filter((x) => x !== opt.id);
      }
      li.classList.toggle("selected", input.checked);
    });

    const letter = document.createElement("span");
    letter.className = "opt-letter";
    letter.textContent = `${opt.id}.`;
    const text = document.createElement("span");
    text.textContent = opt.text;

    label.appendChild(input);
    label.appendChild(letter);
    label.appendChild(text);
    li.appendChild(label);
    ul.appendChild(li);
    opts.push({ li, input, id: opt.id });
  });

  return { el: ul, getAnswer, grade };
}

function buildDragOrder(q) {
  // Render items in the user's current order; support drag-and-drop + up/down buttons.
  const getAnswer = () => ({ order: current.order.slice() });
  const grade = (ans) => ({
    correct: sameArray(ans.order, q.correctOrder),
    partial: false,
  });

  const current = { order: q.items.map((it) => it.id) };
  const ul = document.createElement("ul");
  ul.className = "drag-list";

  function render() {
    ul.innerHTML = "";
    current.order.forEach((id, idx) => {
      const item = q.items.find((it) => it.id === id);
      const li = document.createElement("li");
      li.className = "drag-item";
      li.draggable = true;
      li.dataset.id = id;
      li.dataset.idx = idx;

      const handle = document.createElement("span");
      handle.className = "drag-handle";
      handle.textContent = `${idx + 1}.`;

      const text = document.createElement("span");
      text.style.flex = "1";
      text.textContent = item.text;

      const up = document.createElement("button");
      up.className = "btn btn-ghost btn-sm";
      up.type = "button";
      up.textContent = "▲";
      up.title = "Move up";
      up.disabled = idx === 0;
      up.addEventListener("click", () => move(idx, idx - 1));

      const down = document.createElement("button");
      down.className = "btn btn-ghost btn-sm";
      down.type = "button";
      down.textContent = "▼";
      down.title = "Move down";
      down.disabled = idx === current.order.length - 1;
      down.addEventListener("click", () => move(idx, idx + 1));

      li.addEventListener("dragstart", (e) => {
        e.dataTransfer.setData("text/plain", id);
        e.dataTransfer.effectAllowed = "move";
        li.style.opacity = "0.5";
      });
      li.addEventListener("dragend", () => { li.style.opacity = "1"; });
      li.addEventListener("dragover", (e) => { e.preventDefault(); e.dataTransfer.dropEffect = "move"; });
      li.addEventListener("drop", (e) => {
        e.preventDefault();
        const draggedId = e.dataTransfer.getData("text/plain");
        const from = current.order.indexOf(draggedId);
        const to = current.order.indexOf(id);
        if (from === -1 || to === -1 || from === to) return;
        current.order.splice(to, 0, current.order.splice(from, 1)[0]);
        render();
      });

      li.appendChild(handle);
      li.appendChild(text);
      li.appendChild(up);
      li.appendChild(down);
      ul.appendChild(li);
    });
  }

  function move(from, to) {
    if (to < 0 || to >= current.order.length) return;
    current.order.splice(to, 0, current.order.splice(from, 1)[0]);
    render();
  }

  render();
  return { el: ul, getAnswer, grade };
}

function buildDragMatch(q) {
  // Each left item gets a dropdown of right options; grade by checking the mapping.
  const getAnswer = () => ({ matches: { ...current.matches } });
  const grade = (ans) => {
    let allCorrect = true;
    let correctCount = 0;
    for (const left of q.left) {
      const chosen = ans.matches[left.id];
      const expected = q.matches[left.id];
      if (chosen === expected) correctCount++;
      else allCorrect = false;
    }
    return { correct: allCorrect, partial: correctCount > 0 && !allCorrect };
  };

  const current = { matches: {} };
  const grid = document.createElement("div");
  grid.className = "match-grid";

  const leftCol = document.createElement("div");
  leftCol.className = "match-col";
  const rightCol = document.createElement("div");
  rightCol.className = "match-col";

  q.left.forEach((left) => {
    const pair = document.createElement("div");
    pair.className = "match-pair";

    const leftBox = document.createElement("div");
    leftBox.className = "match-left";
    leftBox.textContent = left.text;

    const select = document.createElement("select");
    select.dataset.left = left.id;
    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = "— choose —";
    select.appendChild(placeholder);
    q.right.forEach((right) => {
      const o = document.createElement("option");
      o.value = right.id;
      o.textContent = right.text;
      select.appendChild(o);
    });
    select.addEventListener("change", () => {
      current.matches[left.id] = select.value || null;
    });

    pair.appendChild(leftBox);
    pair.appendChild(select);
    leftCol.appendChild(pair);
  });

  // Right options shown as a reference list (selectable via the dropdowns).
  const rightList = document.createElement("div");
  rightList.className = "match-col";
  const rightHead = document.createElement("div");
  rightHead.className = "eyebrow";
  rightHead.textContent = "Options";
  rightList.appendChild(rightHead);
  q.right.forEach((right) => {
    const box = document.createElement("div");
    box.className = "match-left";
    box.style.background = "var(--bg-soft)";
    box.textContent = `${right.id}. ${right.text}`;
    rightList.appendChild(box);
  });

  grid.appendChild(leftCol);
  grid.appendChild(rightList);
  return { el: grid, getAnswer, grade };
}

function buildMatrix(q) {
  // Table of rows x cols; each cell is a checkbox. Grade by selected cell set.
  const getAnswer = () => ({ cells: current.cells.slice() });
  const grade = (ans) => {
    const correctSet = new Set(q.correct.map((c) => `${c.row}|${c.col}`));
    const selSet = new Set(ans.cells.map((c) => `${c.row}|${c.col}`));
    const exact = correctSet.size === selSet.size && [...correctSet].every((x) => selSet.has(x));
    const overlap = [...correctSet].filter((x) => selSet.has(x)).length;
    const wrong = [...selSet].filter((x) => !correctSet.has(x)).length;
    return { correct: exact, partial: !exact && overlap > 0 && wrong === 0, wrong };
  };

  const current = { cells: [] };
  const table = document.createElement("table");
  table.className = "matrix-table";

  const thead = document.createElement("thead");
  const hr = document.createElement("tr");
  const corner = document.createElement("th");
  corner.textContent = "";
  hr.appendChild(corner);
  q.cols.forEach((col) => {
    const th = document.createElement("th");
    th.textContent = col.text;
    hr.appendChild(th);
  });
  thead.appendChild(hr);
  table.appendChild(thead);

  const tbody = document.createElement("tbody");
  q.rows.forEach((row) => {
    const tr = document.createElement("tr");
    const rowHead = document.createElement("td");
    rowHead.className = "row-head";
    rowHead.textContent = row.text;
    tr.appendChild(rowHead);
    q.cols.forEach((col) => {
      const td = document.createElement("td");
      td.className = "matrix-cell";
      const input = document.createElement("input");
      input.type = "checkbox";
      input.dataset.row = row.id;
      input.dataset.col = col.id;
      input.addEventListener("change", () => {
        const key = `${row.id}|${col.id}`;
        if (input.checked) {
          if (!current.cells.some((c) => `${c.row}|${c.col}` === key)) {
            current.cells.push({ row: row.id, col: col.id });
          }
          td.classList.add("selected");
        } else {
          current.cells = current.cells.filter((c) => `${c.row}|${c.col}` !== key);
          td.classList.remove("selected");
        }
      });
      td.appendChild(input);
      tr.appendChild(td);
    });
    tbody.appendChild(tr);
  });
  table.appendChild(tbody);

  return { el: table, getAnswer, grade };
}

// --- feedback (study mode) -------------------------------------------------

function revealFeedback(q, result, root, ans) {
  // Mark correct/incorrect options for visual feedback.
  markOptions(q, root, ans, result);

  const fb = document.createElement("div");
  fb.className = "feedback " + (result.correct ? "correct" : result.partial ? "partial" : "incorrect");
  const head = document.createElement("div");
  head.className = "fb-head";
  head.textContent = result.correct ? "✓ Correct" : result.partial ? "◐ Partially correct" : "✗ Incorrect";
  fb.appendChild(head);

  const body = document.createElement("div");
  body.className = "fb-body";
  const expl = document.createElement("details");
  expl.className = "explanation";
  expl.open = true;
  const summary = document.createElement("summary");
  summary.textContent = "Explanation";
  const explBody = document.createElement("div");
  explBody.className = "expl-body";
  explBody.textContent = q.explanation || "";
  expl.appendChild(summary);
  expl.appendChild(explBody);
  body.appendChild(expl);
  fb.appendChild(body);

  root.appendChild(fb);
}

function markOptions(q, root, ans, result) {
  const options = root.querySelectorAll(".option");
  if (options.length) {
    const correct = new Set(q.answer);
    const selected = new Set(Array.isArray(ans.selected) ? ans.selected : [ans.selected]);
    options.forEach((opt) => {
      const input = opt.querySelector("input");
      const id = input ? input.value : null;
      opt.classList.add("disabled");
      const inp = opt.querySelector("input");
      if (inp) inp.disabled = true;
      if (correct.has(id) && selected.has(id)) opt.classList.add("correct");
      else if (correct.has(id) && !selected.has(id)) opt.classList.add("missed");
      else if (!correct.has(id) && selected.has(id)) opt.classList.add("incorrect");
    });
  }

  // Drag-order: mark each position correct/incorrect.
  const dragItems = root.querySelectorAll(".drag-item");
  if (dragItems.length && q.type === "drag" && q.subtype === "order") {
    dragItems.forEach((item, idx) => {
      const expectedId = q.correctOrder[idx];
      const actualId = item.dataset.id;
      item.classList.add(actualId === expectedId ? "correct" : "incorrect");
    });
  }

  // Matrix: mark selected cells.
  const cells = root.querySelectorAll(".matrix-cell");
  if (cells.length && q.type === "matrix") {
    const correctSet = new Set(q.correct.map((c) => `${c.row}|${c.col}`));
    const selSet = new Set(ans.cells.map((c) => `${c.row}|${c.col}`));
    cells.forEach((cell) => {
      const inp = cell.querySelector("input");
      if (inp) inp.disabled = true;
      const key = `${inp.dataset.row}|${inp.dataset.col}`;
      if (correctSet.has(key) && selSet.has(key)) cell.classList.add("correct");
      else if (correctSet.has(key) && !selSet.has(key)) cell.classList.add("missed");
      else if (!correctSet.has(key) && selSet.has(key)) cell.classList.add("incorrect");
    });
  }

  // Drag-match: mark each mapping.
  const selects = root.querySelectorAll("select[data-left]");
  if (selects.length && q.type === "drag" && q.subtype === "match") {
    selects.forEach((sel) => {
      sel.disabled = true;
      const leftId = sel.dataset.left;
      const expected = q.matches[leftId];
      const chosen = sel.value;
      const parent = sel.closest(".match-pair");
      if (parent) {
        parent.querySelectorAll(".match-left").forEach((box) => {
          // highlight the select's sibling visually via border color
        });
        sel.style.borderColor = chosen === expected ? "var(--ok)" : "var(--bad)";
        sel.style.background = chosen === expected ? "var(--ok-bg)" : "var(--bad-bg)";
      }
    });
  }
}

// --- helpers ---------------------------------------------------------------

function tag(cls, text) {
  const s = document.createElement("span");
  s.className = `qtag ${cls}`;
  s.textContent = text;
  return s;
}

function typeLabel(q) {
  if (q.type === "single") return "single-choice";
  if (q.type === "multi") return "multiple-answer";
  if (q.type === "drag") return q.subtype === "match" ? "drag · match" : "drag · order";
  if (q.type === "matrix") return "matrix table";
  return q.type;
}

function sameArray(a, b) {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
  return a.every((x, i) => x === b[i]);
}

export function gradeAnswer(q, answer) {
  // Public grading used by the exam engine (re-uses the per-type grade logic).
  switch (q.type) {
    case "single":
      return { correct: answer.selected === q.answer[0], partial: false };
    case "multi": {
      const correctSet = new Set(q.answer);
      const selSet = new Set(answer.selected || []);
      const exact = correctSet.size === selSet.size && [...correctSet].every((x) => selSet.has(x));
      const overlap = [...correctSet].filter((x) => selSet.has(x)).length;
      const wrong = [...selSet].filter((x) => !correctSet.has(x)).length;
      return { correct: exact, partial: !exact && overlap > 0 && wrong === 0 };
    }
    case "drag":
      if (q.subtype === "order") return { correct: sameArray(answer.order, q.correctOrder), partial: false };
      {
        let allCorrect = true;
        for (const left of q.left) {
          if (answer.matches[left.id] !== q.matches[left.id]) allCorrect = false;
        }
        return { correct: allCorrect, partial: false };
      }
    case "matrix": {
      const correctSet = new Set(q.correct.map((c) => `${c.row}|${c.col}`));
      const selSet = new Set((answer.cells || []).map((c) => `${c.row}|${c.col}`));
      const exact = correctSet.size === selSet.size && [...correctSet].every((x) => selSet.has(x));
      const overlap = [...correctSet].filter((x) => selSet.has(x)).length;
      const wrong = [...selSet].filter((x) => !correctSet.has(x)).length;
      return { correct: exact, partial: !exact && overlap > 0 && wrong === 0 };
    }
    default:
      return { correct: false, partial: false };
  }
}