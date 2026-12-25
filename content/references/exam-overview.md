# CCIE Automation Practical v1.2 — Exam Overview

This file captures the exam logistics and the v1.1 → v1.2 changes so you always have the
authoritative metadata at hand. The full topic list lives in the official PDF
(`references/CCIE_Automation_v1.2_Exam_Topics.pdf`) and is reproduced topic-by-topic in
`course/`.

## Exam logistics

| Attribute | Value |
|---|---|
| Exam name | CCIE Automation Practical v1.2 |
| Format | 8-hour, hands-on, **closed book** (no outside reference materials) |
| Result type | Pass/fail (typically online within 48 hours) |
| Price | $1,600 USD, or redeemable with Cisco Learning Credits |
| Language | English |
| Recertification | Eligible |
| Last date for v1.1 | March 22, 2027 |
| First date for v1.2 | **March 23, 2027** |

## What the exam tests

Planning, designing, developing, testing, deploying, and maintaining infrastructure automation
solutions within complex network environments. Passing this exam fulfills the practical exam
requirement for the CCIE Automation certification.

> **Prerequisite:** you must first pass **350-901 DEVCOR** (DevCor) before sitting the CCIE Automation lab.

## Exam structure — two fixed-time modules (8 hours total)

The exam is split into two independently-scored modules with **fixed** time (you can't bank leftover
time from one module into the other):

| Module | Time | Focus | Format |
|---|---|---|---|
| **1. Design** | **3 hours (fixed)** | Planning, architecture, tool/technology selection against business + technical requirements | **Web-based items** (see question types below) |
| **2. Develop, Test, Deploy & Maintain** | **5 hours (fixed)** | Hands-on coding, APIs, Ansible/Terraform, NETCONF/RESTCONF, CI/CD troubleshooting | **Hybrid** — mostly hands-on coding tasks; some web-based items |

### Module 1 (Design) — question types

Module 1 uses a web-based interface like the CCNA/CCNP written exams, but far more complex. The
question item types are:

- **Single-choice** (single-answer multiple choice)
- **Multiple-choice / Multiple-answer** (select all that apply)
- **Drag-and-drop** (arrange steps/commands or match terms to definitions)
- **Matrix-style decision tables** (grid of options vs. criteria)

Two critical Module 1 rules:

- **No going back** — once you submit an answer it's final.
- **Point values are NOT shown** during Module 1.

### Module 2 (Develop/Test/Deploy/Maintain) — rules

- **Backward navigation is enabled** — you can move between questions freely.
- **Point values ARE shown** — use them to time-box; grab low-hanging fruit if time is short.
- Most tasks are **hands-on coding** (Python scripts, REST/NETCONF APIs, Ansible/Terraform, Git CI/CD,
  troubleshooting broken code/pipelines).

### The scenario model

A **single scenario persists across the whole exam** and evolves question-by-question: new context
(arrives as emails, chat transcripts, business requirements, etc.). A question that looks like every
option could be right is only resolvable by combining the scenario + supporting resources with the
**business requirements** — not just technical knowledge. This is why the practice questions in this
course are written scenario-first.

### Scoring

Each module has its own **minimum score** and there is a **combined pass score**:

- Below the minimum in **either** module → **automatic fail**, regardless of the other module.
- Above the minimum in both → scores combine (a strong module can offset a weak one), **but** you must
  also clear the **combined** pass score.
- Cisco does not publish the exact passing score; candidates commonly target **~80% task completion**.

## v1.1 → v1.2 changes (highlights)

The v1.2 revision is a **minor revision** (<20% change) meant to keep the exam relevant. Key moves:

- **Added:** Python-based **Model Context Protocol (MCP) servers** for LLM integration (topic 2.4),
  and AI/agentic solution design (topic 1.6).
- **Replaced:** Cisco NSO → **Cisco Network as Code (NaC)** for ACI and SD-WAN environments (topic 2.9).
- **Updated API targets:** now include **Splunk** and **Catalyst SD-WAN** (topic 3.1).
- **Removed:** Kubernetes deployment tasks (v1.1 topic 4.3), and some telemetry subtasks.
- **Clarified:** topic 1.1 shifted from deployment-factor design to *comparing/evaluating/recommending*
  automation solutions.

### Equipment & software (v1.2)

| Category | Items |
|---|---|
| Virtual machines | IOLL2-XE/IOL-XE 17.18, Catalyst 8000V 17.18, Nexus 9300v 10.6, Splunk Enterprise 10.2, Secure Firewall Management Center 10.0, Secure Threat Defense Firewall 10.0, Catalyst SD-WAN 20.18 |
| Candidate workstation | kubectl 1.33, NSO local install 6.5, NSO IOS CLI NED 6.109.4, NSO NX-OS CLI NED 5.27.3 |
| Third-party software | Kubernetes 1.33, NetBox 4.5.8, Cisco NaC ACI 1.2.0, Cisco NaC Catalyst SD-WAN 1.4.0 |
| Cloud | Cisco AppDynamics, Cisco ThousandEyes |

## Official resources

- Exam topics page: https://learningnetwork.cisco.com/s/ccie-automation-v1-2-exam-topics
- Release notes article: https://ciscolearningservices.my.site.com/cln/s/article/CCIE-Automation-Practical-Exam-Revision-1-2
- Certification roadmap: https://learningnetwork.cisco.com/s/cisco-certification-roadmaps
- Learning plan (v1.2): https://learningnetwork.cisco.com/s/study-materials/a1cQO00000Gc9nRYAR/ccie-automation-practical-exam-v12