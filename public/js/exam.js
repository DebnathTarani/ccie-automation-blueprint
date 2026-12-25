// exam.js — the timed exam-mode engine.
// Simulates the CCIE Automation lab: fixed timer, forward-only navigation (no going back,
// like Module 1), per-question capture, and end-of-exam scoring with a pass/fail verdict
// and a per-question review (with explanations) so candidates can study afterward.

import { buildQuestion, gradeAnswer } from "./quiz.js";

export function runExam(questions, config, container) {
  const total = questions.length;
  const state = {
    questions,
    index: 0,
    answers: {},          // qid -> answer state
    views: [],            // built question views (parallel to questions)
    seconds: (config.durationMinutes || 480) * 60,
    timerId: null,
    finished: false,
  };

  container.innerHTML = "";

  // ---- exam bar ----------------------------------------------------------
  const bar = document.createElement("div");
  bar.className = "exam-bar";

  const timer = document.createElement("span");
  timer.className = "exam-timer";

  const progressWrap = document.createElement("div");
  progressWrap.className = "exam-progress";
  const progressFill = document.createElement("span");
  progressWrap.appendChild(progressFill);

  const count = document.createElement("span");
  count.className = "exam-count";

  bar.appendChild(timer);
  bar.appendChild(progressWrap);
  bar.appendChild(count);
  container.appendChild(bar);

  // ---- body --------------------------------------------------------------
  const body = document.createElement("div");
  body.className = "exam-body";
  container.appendChild(body);

  // ---- helpers -----------------------------------------------------------
  function fmtTime(s) {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
  }

  function updateBar() {
    timer.textContent = fmtTime(state.seconds);
    timer.classList.toggle("warn", state.seconds <= 300);
    const pct = total ? Math.round(((state.index + 1) / total) * 100) : 0;
    progressFill.style.width = `${pct}%`;
    count.textContent = `Question ${state.index + 1} / ${total}`;
  }

  function renderQuestion() {
    body.innerHTML = "";
    const q = state.questions[state.index];
    const view = buildQuestion(q, "exam");
    state.views[state.index] = view;
    body.appendChild(view.el);

    const nav = document.createElement("div");
    nav.className = "row";
    nav.style.marginTop = "14px";

    const spacer = document.createElement("div");
    spacer.className = "spacer";
    nav.appendChild(spacer);

    const isLast = state.index === total - 1;

    if (!config.noBack && state.index > 0) {
      const prev = document.createElement("button");
      prev.className = "btn btn-sm";
      prev.type = "button";
      prev.textContent = "← Previous";
      prev.addEventListener("click", () => {
        capture();
        state.index--;
        renderQuestion();
        updateBar();
      });
      nav.appendChild(prev);
    }

    const next = document.createElement("button");
    next.className = "btn btn-primary";
    next.type = "button";
    next.textContent = isLast ? "Finish exam" : "Next →";
    next.addEventListener("click", () => {
      capture();
      if (isLast) finish();
      else {
        state.index++;
        renderQuestion();
        updateBar();
      }
    });
    nav.appendChild(next);

    body.appendChild(nav);
    updateBar();
    body.focus?.();
  }

  function capture() {
    const view = state.views[state.index];
    if (view) state.answers[state.questions[state.index].id] = view.getAnswer();
  }

  function startTimer() {
    state.timerId = setInterval(() => {
      state.seconds--;
      updateBar();
      if (state.seconds <= 0) {
        finish();
      }
    }, 1000);
  }

  function finish() {
    if (state.finished) return;
    state.finished = true;
    if (state.timerId) clearInterval(state.timerId);
    capture();
    renderResults();
  }

  function renderResults() {
    bar.style.display = "none";
    body.innerHTML = "";

    let correctCount = 0;
    let partialCount = 0;
    let incorrectCount = 0;
    const perQuestion = [];

    state.questions.forEach((q) => {
      const ans = state.answers[q.id] || {};
      const result = gradeAnswer(q, ans);
      if (result.correct) correctCount++;
      else if (result.partial) partialCount++;
      else incorrectCount++;
      perQuestion.push({ q, ans, result });
    });

    const score = correctCount + partialCount * 0.5;
    const pct = total ? Math.round((score / total) * 100) : 0;
    const pass = pct >= (config.passPercent || 80);

    const summary = document.createElement("div");
    summary.className = "result-summary card " + (pass ? "pass" : "fail");

    const ring = document.createElement("div");
    ring.className = "score-ring";
    ring.textContent = `${pct}%`;

    const verdict = document.createElement("div");
    verdict.className = "verdict";
    verdict.textContent = pass ? "PASS — above the passing threshold" : "FAIL — below the passing threshold";

    const detail = document.createElement("div");
    detail.className = "muted";
    detail.style.marginTop = "8px";
    detail.textContent = `${correctCount} correct · ${partialCount} partial · ${incorrectCount} incorrect of ${total} · threshold ${config.passPercent || 80}%`;

    const actions = document.createElement("div");
    actions.className = "row";
    actions.style.justifyContent = "center";
    actions.style.marginTop = "16px";

    const restart = document.createElement("button");
    restart.className = "btn";
    restart.type = "button";
    restart.textContent = "Restart exam";
    restart.addEventListener("click", () => {
      container.innerHTML = "";
      runExam(questions, config, container);
    });
    actions.appendChild(restart);

    summary.appendChild(ring);
    summary.appendChild(verdict);
    summary.appendChild(detail);
    summary.appendChild(actions);
    body.appendChild(summary);

    // per-question review with explanations
    const reviewHead = document.createElement("h2");
    reviewHead.textContent = "Question review";
    reviewHead.style.marginTop = "24px";
    body.appendChild(reviewHead);

    perQuestion.forEach(({ q, ans, result }, i) => {
      const card = document.createElement("div");
      card.className = "quiz-question";

      const meta = document.createElement("div");
      meta.className = "quiz-meta";
      const mark = document.createElement("span");
      mark.className = "qtag " + (result.correct ? "correct" : result.partial ? "partial" : "incorrect");
      mark.style.background = result.correct ? "var(--ok-bg)" : result.partial ? "var(--warn-bg)" : "var(--bad-bg)";
      mark.style.color = result.correct ? "var(--ok)" : result.partial ? "var(--warn)" : "var(--bad)";
      mark.textContent = result.correct ? "✓ correct" : result.partial ? "◐ partial" : "✗ incorrect";
      meta.appendChild(mark);
      meta.appendChild(makeTag("topic", `Topic ${q.topic}`));
      card.appendChild(meta);

      const stem = document.createElement("p");
      stem.className = "quiz-stem";
      stem.textContent = `Q${i + 1}. ${q.stem}`;
      card.appendChild(stem);

      const expl = document.createElement("details");
      expl.className = "explanation";
      const summaryEl = document.createElement("summary");
      summaryEl.textContent = "Explanation";
      const explBody = document.createElement("div");
      explBody.className = "expl-body";
      explBody.textContent = q.explanation || "";
      expl.appendChild(summaryEl);
      expl.appendChild(explBody);
      card.appendChild(expl);

      body.appendChild(card);
    });
  }

  renderQuestion();
  startTimer();
}

function makeTag(cls, text) {
  const s = document.createElement("span");
  s.className = `qtag ${cls}`;
  s.textContent = text;
  return s;
}