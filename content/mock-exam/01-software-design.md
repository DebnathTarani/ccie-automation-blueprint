# Mock Exam — Domain 1.0 Software Design, Development & Deployment (20%)

A scenario-driven question bank mirroring the real CCIE Automation Module 1 item types:
**single-choice, multiple-answer, drag-and-drop, and matrix decision tables.** Attempt all questions
first (no going back, as in the real exam), then check the answer key at the bottom. Each question
references the topic it covers so you can jump back to the course for review.

> **Shared scenario (Domain 1):** *Acme Corp operates a multivendor IP transport network for a
> service-provider division, plus a campus ACI fabric and a fleet of IOS-XE access switches. A CTO
> email, chat transcripts, and compliance requirements evolve question-by-question. Use the context in
> each stem to choose the right answer — several options will look plausible.*

---

### Questions

**D1-Q1.** *(Topic 1.1 · single-choice)* CTO email: "We need intent-based VPN service provisioning,
closed-loop remediation, and AI-driven insights across IP, optical, and microwave layers — single pane
of glass, vendor-agnostic at the transport layer." Which solution?
- A. pyATS
- B. Cisco Crosswork Network Controller
- C. Netmiko
- D. Terraform

**D1-Q2.** *(Topic 1.1 · multiple-answer)* Campus team wants ACI fabric config treated as code. Which
statements are correct? *(Select two)*
- A. Use Cisco Network as Code (NaC) for ACI
- B. Use Cisco NSO service packages as the primary v1.2 approach
- C. `nac-validate` provides syntactic/semantic validation
- D. Use Netmiko `send_config_set` for templated IaC

**D1-Q3.** *(Topic 1.1 · drag-and-drop)* Arrange the connection-layer selection workflow in correct
order:
```
[ ] Verify whether diff/commit/rollback is needed
[ ] Estimate fleet size and cadence
[ ] Decide sync vs async and transport
[ ] Choose Netmiko or Scrapli async
```

**D1-Q4.** *(Topic 1.1 · matrix)* Tick the correct tool for each requirement row:

| Requirement | Netmiko | Scrapli | NAPALM | Nornir |
|---|---|---|---|---|
| Run across 800 devices on a schedule with cheap concurrency | | | | |
| Need OpenSSH ProxyJump / ssh config inheritance | | | | |
| Need diff/commit/rollback | | | | |
| Ad hoc script, <50 devices, unusual vendor | | | | |

**D1-Q5.** *(Topic 1.1 · single-choice)* Customer requires controlled, audited, fully authorized device
access that works in an air-gapped environment, using certificate-based authentication. Which solution?
- A. Netmiko
- B. Cisco RADKit
- C. NAPALM
- D. Ansible network_cli

**D1-Q6.** *(Topic 1.2 · single-choice)* A team hand-edits device configs per device; a new compliance
requirement says changes must be driven consistently from an authoritative store and validated before
deploy. An engineer proposes "just document the hand-edits." Correct approach?
- A. Keep hand-editing but document it
- B. Refactor so the solution is driven by a source of truth, with validation before deploy
- C. Replace Netmiko with NAPALM
- D. Add more Python scripts per device

**D1-Q7.** *(Topic 1.2 · multiple-answer)* Which are valid "source of truth" stores? *(Select all that
apply)*
- A. NetBox / Nautobot (IPAM/CMDB)
- B. A Git repo holding the automation code + vars
- C. Each engineer's local notes file
- D. The running-config on each device, edited manually

**D1-Q8.** *(Topic 1.2 · drag-and-drop)* Match each requirement to the gap it exposes:

| Requirement | Gap exposed |
|---|---|
| "Changes must be consistent" | (match) |
| "Validate before deploy" | (match) |
| "Repeatable changes" | (match) |

Options: *no source of truth drives config · no validation gate in pipeline · not idempotent*

**D1-Q9.** *(Topic 1.3 · single-choice)* Where should API credentials/tokens be stored for a CI/CD
pipeline?
- A. Hardcoded in the Python scripts and committed
- B. In a CI secret store / vault, injected at runtime (never committed)
- C. In a comment in the YAML
- D. In the device running-config

**D1-Q10.** *(Topic 1.3 · drag-and-drop)* Arrange the safe CI stage order:
```
[ ] Deploy
[ ] Lint
[ ] Test
[ ] Dry-run / plan
```

**D1-Q11.** *(Topic 1.3 · matrix)* Tick where each secret belongs:

| Secret type | Repo (committed) | CI secret store / vault | Device running-config |
|---|---|---|---|
| API token for NetBox | | | |
| SSH password for devices | | | |
| Terraform cloud token | | | |

**D1-Q12.** *(Topic 1.4 · single-choice)* A pipeline's `test` step fails with
`ModuleNotFoundError: nornir` in CI but passes locally; chat shows runner pinned to Python 3.11. Most
likely cause?
- A. The test code is broken
- B. The CI runner image lacks the dependency / wrong Python version
- C. Git is broken
- D. The device is unreachable

**D1-Q13.** *(Topic 1.4 · multiple-answer)* After upgrading Terraform, the pipeline fails with a
provider schema mismatch. Which fixes are correct? *(Select two)*
- A. Pin compatible tool versions
- B. Update the provider config to match the new schema
- C. Ignore it and deploy anyway
- D. Hand-edit devices

**D1-Q14.** *(Topic 1.4 · drag-and-drop)* Arrange the pipeline-failure triage in correct order:
```
[ ] Fix the failing layer (code / config / version)
[ ] Identify the failing step
[ ] Re-run CI and confirm green
[ ] Reproduce the failing step locally
```

**D1-Q15.** *(Topic 1.5 · single-choice)* An automation job opens 500 simultaneous SSH sessions and
devices start rejecting logins. Most likely root cause and fix?
- A. Device CPU overload — add more devices
- B. VTY/AAA connection limits exhausted — cap concurrency and back off
- C. Wrong Python version
- D. Git merge conflict

**D1-Q16.** *(Topic 1.5 · matrix)* Match each symptom to its diagnostic domain:

| Symptom | Auth/authz | Connection limits | Long-running task | Control-plane | Data-plane |
|---|---|---|---|---|---|
| "Permission denied" on login | | | | | |
| Devices reject new logins | | | | | |
| Task hangs, never completes | | | | | |
| BGP neighbor down, route missing | | | | | |
| Traffic blackholed, forwarding broken | | | | | |

**D1-Q17.** *(Topic 1.6 · single-choice)* Which design enables an LLM to *act* on the network?
- A. A static FAQ document
- B. An MCP server exposing network-automation tools the LLM can call, with validation + auditing
- C. Hand-edited device configs
- D. A spreadsheet of commands

**D1-Q18.** *(Topic 1.6 · multiple-answer)* Which are key safety guardrails for an agentic automation
solution? *(Select all that apply)*
- A. Validate tool inputs
- B. Constrain tool scope (least privilege)
- C. Log/audit every call
- D. Allow private-data access + untrusted content + external comms in one agent

**D1-Q19.** *(Topic 1.6 · drag-and-drop)* Match each MCP capability (topic 2.4) to its purpose:

| Capability | Purpose |
|---|---|
| 2.4.a Authentication/Authorization | (match) |
| 2.4.b Elicitations | (match) |
| 2.4.c Logging/Auditing | (match) |
| 2.4.d Custom metadata | (match) |
| 2.4.e Structured I/O | (match) |

Options: *control who may call the tool · gather missing input mid-call · record every call for
accountability · carry context between client/server · shape data inputs/outputs*

**D1-Q20.** *(Topic 1.6 · single-choice)* Which MCP server capability is most important for *auditing*
agent activity against the network?
- A. Custom metadata between client/server
- B. Logging/auditing of activity
- C. Elicitations
- D. Structured data inputs/outputs

---

## Answer Key

| Q | Type | Answer | Topic | Explanation |
|---|---|---|---|---|
| D1-Q1 | single | **B** | 1.1 | Crosswork Network Controller (CNC) is the SDN controller for IP transport networks providing intent-based L2/L3VPN provisioning, optimization, health monitoring, workflow automation, and AI insights toward closed-loop operations, multilayer/multivendor (HCO for optical/microwave). pyATS tests, Netmiko connects, Terraform is general IaC. |
| D1-Q2 | multi | **A, C** | 1.1 | NaC applies IaC principles; NaC ACI is the ACI IaC solution with `nac-validate` for validation. NSO (B) was the v1.1 approach, replaced by NaC in v1.2. Netmiko (D) sends raw CLI, not templated IaC. |
| D1-Q3 | drag | **Estimate fleet/cadence → Decide sync/async & transport → Verify diff/commit/rollback → Choose Netmiko or Scrapli async** | 1.1 | Scope the job first, then concurrency model/transport, then check whether SSH layer provides what you need (diff/commit/rollback → NAPALM/Ansible), then pick the concrete library. Top-down avoids rework. |
| D1-Q4 | matrix | 800-dev scheduled → Scrapli (and/or Nornir orchestrates); OpenSSH ProxyJump → Scrapli `system`; diff/commit/rollback → NAPALM; ad hoc <50 unusual vendor → Netmiko | 1.1 | Netmiko is sync-only and Paramiko-based (no ssh config); NAPALM lacks cheap async; Nornir orchestrates but delegates connections; Scrapli async + system transport covers large/scheduled and OpenSSH features. |
| D1-Q5 | single | **B** | 1.1 | RADKit provides controlled, audited, fully authorized device access via a lightweight service with certificate-based authentication, and its Client runs scripts even in air-gapped environments. |
| D1-Q6 | single | **B** | 1.2 | The solution should be driven by a source of truth rather than hand-edited per device, giving consistency and repeatability. "Document the hand-edits" (A) is the tempting wrong answer; switching SSH libraries (C) doesn't address the gap. |
| D1-Q7 | multi | **A, B** | 1.2 | NetBox/Nautobot and a Git repo (plus YANG model / NaC-Ansible vars) are authoritative, versioned stores. Local notes (C) and manual running-config (D) are not authoritative/versioned sources of truth. |
| D1-Q8 | drag | "Changes consistent" → no source of truth drives config; "Validate before deploy" → no validation gate in pipeline; "Repeatable changes" → not idempotent | 1.2 | Gap analysis enumerates missing capabilities, then you add the capability via the source of truth. |
| D1-Q9 | single | **B** | 1.3 | Secrets belong in a CI secret store/vault, injected at runtime — never committed. Hardcoding (A) leaks credentials; comments (C) and running-config (D) are not secure secret storage. |
| D1-Q10 | drag | **Lint → Test → Dry-run/plan → Deploy** | 1.3 | Validation catches breakage before production; deploying first or skipping validation risks outages. Classic drag-and-drop ordering item. |
| D1-Q11 | matrix | All three secrets → CI secret store / vault | 1.3 | Committing secrets to the repo or baking them into device config is the failure mode this topic tests; the vault is the correct home for all. |
| D1-Q12 | single | **B** | 1.4 | A failure only in CI (not locally) points to the runner environment — missing dependency or wrong interpreter/version. Chat transcript (Python 3.11) is the context clue. |
| D1-Q13 | multi | **A, B** | 1.4 | Tool incompatibility (version/schema drift) is fixed by pinning compatible versions or updating config to match the new schema. Deploying anyway (C) or hand-editing (D) bypasses IaC. |
| D1-Q14 | drag | **Identify failing step → Reproduce locally → Fix the failing layer → Re-run CI & confirm green** | 1.4 | Isolate before fixing, then verify. Guessing or deleting steps hides the root cause. |
| D1-Q15 | single | **B** | 1.5 | Too many sessions exhaust VTY lines / trigger AAA login rate limiting — a self-inflicted outage. Cap concurrency (semaphore) and back off. |
| D1-Q16 | matrix | Permission denied → auth/authz; reject new logins → connection limits; task hangs → long-running task; BGP down/route missing → control-plane; blackholed traffic → data-plane | 1.5 | Control-plane affects routing/protocol state; data-plane affects forwarding. Use assurance/telemetry data to confirm. |
| D1-Q17 | single | **B** | 1.6 | Agentic capability requires the LLM to call tools. An MCP server exposes actions as tools (auth, structured I/O, auditing) so the LLM can act. |
| D1-Q18 | multi | **A, B, C** | 1.6 | Guardrails: validate inputs, constrain scope, log/audit. D is the "lethal trifecta" you must avoid, not a guardrail. |
| D1-Q19 | drag | 2.4.a → control who may call; 2.4.b → gather missing input mid-call; 2.4.c → record every call for accountability; 2.4.d → carry context client/server; 2.4.e → shape data I/O | 1.6 | This mapping is the heart of topic 2.4 and a common drag-and-drop/match item. |
| D1-Q20 | single | **B** | 1.6 | Logging/auditing of activity (topic 2.4.c) records every agent/tool call for accountability. Custom metadata carries context; elicitation gathers input; structured I/O shapes data — auditing specifically is logging. |