// data.js — loads the course/question/exam JSON assets.
// Static SPA: content lives as JSON under ./data, fetched at runtime.
// Cloudflare serves .json with the correct MIME type, so fetch works in production
// and under `wrangler dev`.

const cache = {};

async function fetchJSON(url) {
  if (cache[url]) return cache[url];
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to load ${url}: ${res.status}`);
  const data = await res.json();
  cache[url] = data;
  return data;
}

export async function loadData() {
  const [course, questions, exam] = await Promise.all([
    fetchJSON("./data/course.json"),
    fetchJSON("./data/questions.json"),
    fetchJSON("./data/exam.json"),
  ]);
  return { course, questions, exam };
}

// --- Accessors -------------------------------------------------------------

export function domains(course) {
  return course.domains;
}

export function domainById(course, id) {
  return course.domains.find((d) => String(d.id) === String(id)) || null;
}

export function topicById(course, topicId) {
  for (const d of course.domains) {
    const t = d.topics.find((t) => String(t.id) === String(topicId));
    if (t) return { domain: d, topic: t };
  }
  return null;
}

export function questionsForDomain(questions, domainId) {
  return questions.questions.filter((q) => String(q.domain) === String(domainId));
}

export function allQuestions(questions) {
  return questions.questions;
}

// Assemble the exam question list grouped by domain, in the order from exam.domainOrder.
// Falls back to the order domains appear in questions.json if exam.json omits domainOrder.
export function examQuestionList(questions, exam, course) {
  const order =
    (exam && exam.domainOrder) ||
    deriveDomainOrder(questions);
  const list = [];
  for (const id of order) {
    list.push(...questionsForDomain(questions, id));
  }
  return list;
}

function deriveDomainOrder(questions) {
  const seen = [];
  for (const q of questions.questions) {
    if (!seen.includes(q.domain)) seen.push(q.domain);
  }
  return seen;
}