# Full Mock Exam — CCIE Automation v1.2 (All Domains)

A single mixed exam aggregating **all 5 domains** (92 questions) in syllabus order, mirroring the real
CCIE Automation Module 1 item types: **single-choice, multiple-answer, drag-and-drop, and matrix
decision tables.** Attempt all questions first (no going back, as in the real exam), then check the
answer key at the bottom of each domain section.

> **Scenario model:** each domain opens with its own shared scenario (Acme Corp). Several answer
> options look plausible — resolve them by combining the scenario with the business + technical
> requirements, not by recall.


---


## Domain 1.0 Software Design, Development & Deployment (20%) — 20 questions

**D1-Q1.** *(Topic 1.1 · single-choice)* Given the CTO's email (intent-based VPN provisioning, closed-loop remediation, AI insights across IP/optical/microwave, single pane of glass), which solution addresses the service-provider division's needs?

- A. pyATS
- B. Cisco Crosswork Network Controller
- C. Netmiko
- D. Terraform

**D1-Q2.** *(Topic 1.1 · multiple-answer)* The campus team wants ACI fabric config treated as code. Which statements are correct? (Select two)

- A. Use Cisco Network as Code (NaC) for ACI
- B. Use Cisco NSO service packages as the primary v1.2 approach
- C. nac-validate provides syntactic/semantic validation
- D. Use Netmiko send_config_set for templated IaC

**D1-Q3.** *(Topic 1.1 · drag-and-drop)* Arrange the connection-layer selection workflow in correct order:

```
[ ] Verify whether diff/commit/rollback is needed
[ ] Estimate fleet size and cadence (ad hoc vs scheduled, <50 vs >500)
[ ] Decide sync vs async and transport (system OpenSSH vs ssh2 vs telnet)
[ ] Choose Netmiko (small/ad hoc) or Scrapli async (large/scheduled)
```

**D1-Q4.** *(Topic 1.1 · matrix)* Tick the correct tool for each requirement row:


| Requirement | Netmiko | Scrapli | NAPALM | Nornir |
|---|---|---|---|
| Run across 800 devices on a schedule with cheap concurrency |  |  |  |  |
| Need OpenSSH ProxyJump / ssh config inheritance |  |  |  |  |
| Need diff/commit/rollback |  |  |  |  |
| Ad hoc script, <50 devices, unusual vendor |  |  |  |  |

**D1-Q5.** *(Topic 1.1 · single-choice)* A customer requires controlled, audited, fully authorized device access that works in an air-gapped environment, using certificate-based authentication. Which solution?

- A. Netmiko
- B. Cisco RADKit
- C. NAPALM
- D. Ansible network_cli

**D1-Q6.** *(Topic 1.2 · single-choice)* A team hand-edits device configs per device; a new compliance requirement says changes must be driven consistently from an authoritative store and validated before deploy. An engineer proposes "just document the hand-edits." Correct approach?

- A. Keep hand-editing but document it
- B. Refactor so the solution is driven by a source of truth, with validation before deploy
- C. Replace Netmiko with NAPALM
- D. Add more Python scripts per device

**D1-Q7.** *(Topic 1.2 · multiple-answer)* Which are valid "source of truth" stores? (Select all that apply)

- A. NetBox / Nautobot (IPAM/CMDB)
- B. A Git repo holding the automation code + vars
- C. Each engineer's local notes file
- D. The running-config on each device, edited manually

**D1-Q8.** *(Topic 1.2 · drag-and-drop)* Match each requirement to the gap it exposes:

Options: no source of truth drives config · no validation gate in pipeline · not idempotent

**D1-Q9.** *(Topic 1.3 · single-choice)* Where should API credentials/tokens be stored for a CI/CD automation pipeline?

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


| Requirement | Repo (committed) | CI secret store / vault | Device running-config |
|---|---|---|
| API token for NetBox |  |  |  |
| SSH password for devices |  |  |  |
| Terraform cloud token |  |  |  |

**D1-Q12.** *(Topic 1.4 · single-choice)* A pipeline's test step fails with ModuleNotFoundError: nornir in CI but passes locally; chat shows the runner pinned to Python 3.11. Most likely cause?

- A. The test code is broken
- B. The CI runner image lacks the dependency / wrong Python version
- C. Git is broken
- D. The device is unreachable

**D1-Q13.** *(Topic 1.4 · multiple-answer)* After upgrading Terraform, the pipeline fails with a provider schema mismatch. Which fixes are correct? (Select two)

- A. Pin compatible tool versions
- B. Update the provider config to match the new schema
- C. Ignore it and deploy anyway
- D. Hand-edit devices

**D1-Q14.** *(Topic 1.4 · drag-and-drop)* Arrange the pipeline-failure triage in correct order:

```
[ ] Fix the failing layer (code / config / version)
[ ] Identify the failing step (lint? test? build? deploy?)
[ ] Re-run CI and confirm green
[ ] Reproduce the failing step locally
```

**D1-Q15.** *(Topic 1.5 · single-choice)* An automation job opens 500 simultaneous SSH sessions and devices start rejecting logins. Most likely root cause and fix?

- A. Device CPU overload — add more devices
- B. VTY/AAA connection limits exhausted — cap concurrency and back off
- C. Wrong Python version
- D. Git merge conflict

**D1-Q16.** *(Topic 1.5 · matrix)* Match each symptom to its diagnostic domain:


| Requirement | Auth/authz | Connection limits | Long-running task | Control-plane | Data-plane |
|---|---|---|---|---|
| "Permission denied" on login |  |  |  |  |  |
| Devices reject new logins |  |  |  |  |  |
| Task hangs, never completes |  |  |  |  |  |
| BGP neighbor down, route missing |  |  |  |  |  |
| Traffic blackholed, forwarding broken |  |  |  |  |  |

**D1-Q17.** *(Topic 1.6 · single-choice)* Which design enables an LLM to act on the network (not just answer questions)?

- A. A static FAQ document
- B. An MCP server exposing network-automation tools the LLM can call, with validation + auditing
- C. Hand-edited device configs
- D. A spreadsheet of commands

**D1-Q18.** *(Topic 1.6 · multiple-answer)* Which are key safety guardrails for an agentic automation solution? (Select all that apply)

- A. Validate tool inputs
- B. Constrain tool scope (least privilege)
- C. Log/audit every call
- D. Allow private-data access + untrusted content + external comms in one agent

**D1-Q19.** *(Topic 1.6 · drag-and-drop)* Match each MCP capability (topic 2.4) to its purpose:

Options: control who may call the tool · gather missing input mid-call · record every call for accountability · carry context between client/server · shape data inputs/outputs

**D1-Q20.** *(Topic 1.6 · single-choice)* Which MCP server capability is most important for auditing agent activity against the network?

- A. Custom metadata between client/server
- B. Logging/auditing of activity
- C. Elicitations
- D. Structured data inputs/outputs


### Answer key

| Q | Type | Answer | Topic | Explanation |
|---|---|---|---|---|
| D1-Q1 | single | **B** | 1.1 | B. Cisco Crosswork Network Controller (CNC). CNC is the SDN controller for IP transport networks providing intent-based L2/L3VPN provisioning, optimization, health monitoring, workflow automation, and AI insights toward closed-loop operations, multilayer/multivendor (HCO for optical/microwave). pyATS is for testing, Netmiko is a connection library, Terraform is general IaC. |
| D1-Q2 | multi | **A, C** | 1.1 | A and C. NaC applies IaC principles; NaC ACI is the ACI IaC solution with nac-validate for validation. B is wrong — NSO was the v1.1 approach, replaced by NaC in v1.2. D is wrong — Netmiko sends raw CLI, not templated IaC. |
| D1-Q3 | drag | **Estimate fleet size and cadence (ad hoc vs scheduled, <50 vs >500) → Decide sync vs async and transport (system OpenSSH vs ssh2 vs telnet) → Verify whether diff/commit/rollback is needed → Choose Netmiko (small/ad hoc) or Scrapli async (large/scheduled)** | 1.1 | Correct order: Estimate fleet/cadence → Decide sync/async & transport → Verify diff/commit/rollback → Choose Netmiko or Scrapli async. Scope the job first, then concurrency model/transport, then check whether the SSH layer provides what you need (diff/commit/rollback → NAPALM/Ansible), then pick the concrete library. Top-down avoids rework. |
| D1-Q4 | matrix | **Run across 800 devices on a schedule with cheap concurrency → Scrapli; Need OpenSSH ProxyJump / ssh config inheritance → Scrapli; Need diff/commit/rollback → NAPALM; Ad hoc script, <50 devices, unusual vendor → Netmiko** | 1.1 | 800-dev scheduled + cheap concurrency → Scrapli async (Nornir can orchestrate it, which delegates connections). OpenSSH ProxyJump/ssh config → Scrapli system transport (runs system OpenSSH). diff/commit/rollback → NAPALM (or Ansible); SSH libraries don't provide commit semantics. Ad hoc <50 devices, unusual vendor → Netmiko (widest built-in platform drivers, simplest). |
| D1-Q5 | single | **B** | 1.1 | B. RADKit provides controlled, audited, fully authorized device access via a lightweight service with certificate-based authentication, and its Client runs scripts even in air-gapped environments. |
| D1-Q6 | single | **B** | 1.2 | B. The solution should be driven by a source of truth rather than hand-edited per device, giving consistency and repeatability. "Document the hand-edits" (A) is the tempting wrong answer; switching SSH libraries (C) doesn't address the gap. |
| D1-Q7 | multi | **A, B** | 1.2 | A and B. NetBox/Nautobot and a Git repo (plus YANG model / NaC-Ansible vars) are authoritative, versioned stores. Local notes (C) and manual running-config (D) are not authoritative/versioned sources of truth. |
| D1-Q8 | drag | **Changes must be consistent → no source of truth drives config; Validate before deploy → no validation gate in pipeline; Repeatable changes → not idempotent** | 1.2 | "Changes consistent" → no source of truth drives config (hand-edits). "Validate before deploy" → pipeline lacks a validation gate. "Repeatable changes" → not idempotent. Gap analysis enumerates these, then you add the capability via the source of truth. |
| D1-Q9 | single | **B** | 1.3 | B. Secrets belong in a CI secret store/vault, injected at runtime — never committed. Hardcoding (A) leaks credentials; comments (C) and running-config (D) are not secure secret storage. |
| D1-Q10 | drag | **Lint → Test → Dry-run / plan → Deploy** | 1.3 | Correct order: Lint → Test → Dry-run/plan → Deploy. Validation catches breakage before production; deploying first or skipping validation risks outages. Classic drag-and-drop ordering item. |
| D1-Q11 | matrix | **API token for NetBox → CI secret store / vault; SSH password for devices → CI secret store / vault; Terraform cloud token → CI secret store / vault** | 1.3 | All three belong in the CI secret store/vault (injected at runtime), never committed to the repo or baked into device config. Committing secrets is the failure mode this topic tests. |
| D1-Q12 | single | **B** | 1.4 | B. A failure only in CI (not locally) points to the runner environment — missing dependency or wrong interpreter/version. The chat transcript (Python 3.11) is the context clue. |
| D1-Q13 | multi | **A, B** | 1.4 | A and B. Tool incompatibility (version/schema drift) is fixed by pinning compatible versions or updating config to match the new schema. Deploying anyway (C) or hand-editing (D) bypasses IaC. |
| D1-Q14 | drag | **Identify the failing step (lint? test? build? deploy?) → Reproduce the failing step locally → Fix the failing layer (code / config / version) → Re-run CI and confirm green** | 1.4 | Correct order: Identify failing step → Reproduce locally → Fix the failing layer → Re-run CI & confirm green. Isolate before fixing, then verify. Guessing or deleting steps hides the root cause. |
| D1-Q15 | single | **B** | 1.5 | B. Too many sessions exhaust VTY lines / trigger AAA login rate limiting — a self-inflicted outage. Cap concurrency (semaphore) and back off. |
| D1-Q16 | matrix | **"Permission denied" on login → Auth/authz; Devices reject new logins → Connection limits; Task hangs, never completes → Long-running task; BGP neighbor down, route missing → Control-plane; Traffic blackholed, forwarding broken → Data-plane** | 1.5 | Permission denied → auth/authz. Reject new logins → connection limits. Task hangs → long-running task. BGP down/route missing → control-plane. Blackholed traffic → data-plane. Use assurance/telemetry data to confirm. |
| D1-Q17 | single | **B** | 1.6 | B. Agentic capability requires the LLM to call tools. An MCP server exposes actions as tools (auth, structured I/O, auditing) so the LLM can act. |
| D1-Q18 | multi | **A, B, C** | 1.6 | A, B, C. Guardrails: validate inputs, constrain scope, log/audit. D is the "lethal trifecta" you must avoid, not a guardrail. |
| D1-Q19 | drag | **2.4.a Authentication/Authorization → control who may call the tool; 2.4.b Elicitations → gather missing input mid-call; 2.4.c Logging/Auditing → record every call for accountability; 2.4.d Custom metadata → carry context between client/server; 2.4.e Structured I/O → shape data inputs/outputs** | 1.6 | 2.4.a → control who may call; 2.4.b → gather missing input mid-call; 2.4.c → record every call for accountability; 2.4.d → carry context client/server; 2.4.e → shape data I/O. This mapping is the heart of topic 2.4. |
| D1-Q20 | single | **B** | 1.6 | B. Logging/auditing of activity (topic 2.4.c) records every agent/tool call for accountability. Custom metadata carries context; elicitation gathers input; structured I/O shapes data — auditing specifically is logging. |

---


## Domain 2.0 Infrastructure as Code (30%) — 24 questions

**D2-Q1.** *(Topic 2.1 · single-choice)* Which HTTP verb + status code pair correctly creates a new device resource?

- A. GET, 200
- B. POST, 201
- C. PUT, 404
- D. DELETE, 204

**D2-Q2.** *(Topic 2.1 · multiple-answer)* Which are correct OpenAPI/REST concepts? (Select all that apply)

- A. OpenAPI describes the API contract (paths, methods, schemas)
- B. A 401 status means "unauthorized"
- C. REST resources are modeled as URLs
- D. OpenAPI requires the server to be written in Java

**D2-Q3.** *(Topic 2.1 · drag-and-drop)* Arrange the REST request lifecycle in correct order:

```
[ ] Return structured JSON + status code
[ ] Parse the incoming request (path, method, body, headers)
[ ] Route the request to the matching endpoint handler
[ ] Validate the request payload
```

**D2-Q4.** *(Topic 2.2 · single-choice)* How should a CLI obtain the API token it uses to call the REST API?

- A. Hardcode it in the script and commit
- B. Read it from an environment variable / secret store, never committed
- C. Put it in a comment in the script
- D. Store it in the device running-config

**D2-Q5.** *(Topic 2.2 · matrix)* Tick the correct CLI concern for each task:


| Requirement | Argument parsing | HTTP client | Error handling | Secret storage |
|---|---|---|---|
| Parse get/list/add subcommands and flags |  |  |  |  |
| Call the REST API over HTTP |  |  |  |  |
| Exit non-zero with a message on a 404 |  |  |  |  |
| Obtain the API token securely |  |  |  |  |

**D2-Q6.** *(Topic 2.3 · single-choice)* How does a GraphQL client retrieve data?

- A. Call many endpoints, one per resource
- B. Send a query/mutation to a single endpoint and shape the response with the query
- C. Use SOAP envelopes
- D. Open an SSH session

**D2-Q7.** *(Topic 2.3 · matrix)* Tick the correct API style for each requirement:


| Requirement | REST | GraphQL |
|---|---|
| Many endpoints, one per resource, verb-driven |  |  |
| Single endpoint, query shapes the response |  |  |
| Need nested fields in one request |  |  |
| Cache per-endpoint with standard HTTP caching |  |  |

**D2-Q8.** *(Topic 2.4 · single-choice)* Which MCP capability controls who may call a tool?

- A. 2.4.b Elicitations
- B. 2.4.a Authentication & Authorization
- C. 2.4.c Logging/Auditing
- D. 2.4.e Structured I/O

**D2-Q9.** *(Topic 2.4 · drag-and-drop)* Match each MCP capability (2.4.a–e) to its purpose:

Options: control who may call the tool · gather missing input mid-call · record every call for accountability · carry context between client/server · shape data inputs/outputs

**D2-Q10.** *(Topic 2.4 · multiple-answer)* Which are key guardrails for an MCP-backed agentic solution? (Select all that apply)

- A. Require authentication on every tool
- B. Validate tool inputs (structured schemas)
- C. Log/audit every call
- D. Allow private data + untrusted content + external comms in one agent

**D2-Q11.** *(Topic 2.4 · single-choice)* Which MCP transport is used to run a server locally over standard I/O?

- A. stdio
- B. SOAP
- C. FTP
- D. SNMP

**D2-Q12.** *(Topic 2.5 · single-choice)* Which XPath filter reads only the GigabitEthernet0/1 interface subtree from the running config?

- A. <filter type="subtree"><interfaces><interface><name>GigabitEthernet0/1</name></interface></interfaces></filter>
- B. <filter type="subtree"><interfaces/></filter>
- C. No filter (read everything)
- D. <filter type="node">*</filter>

**D2-Q13.** *(Topic 2.5 · multiple-answer)* Which are valid XPath concepts? (Select all that apply)

- A. // selects descendant elements anywhere in the tree
- B. [@attr='v'] is a predicate on an attribute
- C. subtree filter type returns the matched subtree
- D. XPath works on the JSON body only

**D2-Q14.** *(Topic 2.6 · single-choice)* What drives the device configuration in a well-designed NETCONF/RESTCONF solution?

- A. Hand-editing running-config per device
- B. A source of truth (NetBox/YANG model) that generates payloads
- C. Each engineer's local notes
- D. Random CLI commands

**D2-Q15.** *(Topic 2.6 · multiple-answer)* Which are correct YANG/RESTCONF facts? (Select all that apply)

- A. YANG models describe config/state data trees
- B. RESTCONF is a RESTful mapping of NETCONF
- C. YANG analysis tools help build XML/JSON payloads from a model
- D. NETCONF requires the device to support SSH only

**D2-Q16.** *(Topic 2.7 · single-choice)* Which Ansible connection plugin is appropriate for a REST/JSON network API?

- A. network_cli
- B. httpapi
- C. netconf
- D. local

**D2-Q17.** *(Topic 2.7 · matrix)* Tick the correct Ansible construct for each need:


| Requirement | loop | when | loop_control | template (Jinja2) |
|---|---|---|---|
| Iterate over a list of interfaces |  |  |  |  |
| Skip disabled interfaces |  |  |  |  |
| Label each loop iteration |  |  |  |  |
| Render config from variables |  |  |  |  |

**D2-Q18.** *(Topic 2.8 · single-choice)* What is OpenTofu?

- A. A commercial fork of Terraform with a proprietary license
- B. An open-source fork of Terraform (Linux Foundation, MPL 2.0) created after HashiCorp's BSL move
- C. A Cisco NSO replacement
- D. A Python testing framework

**D2-Q19.** *(Topic 2.8 · matrix)* Tick the correct Terraform construct for each task:


| Requirement | resource | data | count/for_each | terraform state |
|---|---|---|---|
| Declare new infra to create/manage |  |  |  |  |
| Read existing infrastructure |  |  |  |  |
| Provision multiple identical instances |  |  |  |  |
| Inspect/drift-check what's provisioned |  |  |  |  |

**D2-Q20.** *(Topic 2.9 · single-choice)* In v1.2, which Cisco solution replaces NSO for ACI/SD-WAN IaC?

- A. Cisco NSO service packages
- B. Cisco Network as Code (NaC)
- C. pyATS
- D. Netmiko

**D2-Q21.** *(Topic 2.9 · multiple-answer)* Which are correct NaC facts? (Select all that apply)

- A. NaC defines desired state in data files mapped to Terraform modules/resources
- B. nac-validate performs syntactic/semantic validation of the data model
- C. NaC applies IaC principles to ACI and Catalyst SD-WAN
- D. NaC requires hand-editing each device's running-config

**D2-Q22.** *(Topic 2.9 · drag-and-drop)* Arrange the NaC change workflow in correct order:

```
[ ] Deploy via the pipeline
[ ] Define desired state in data files (instances + defaults)
[ ] Run nac-validate (syntactic/semantic checks)
[ ] Framework maps data -> Terraform modules/resources
```

**D2-Q23.** *(Topic 2.4 · single-choice)* Which MCP capability gathers missing input from the user mid-call rather than failing?

- A. 2.4.a Authentication/Authorization
- B. 2.4.b Elicitations
- C. 2.4.c Logging/Auditing
- D. 2.4.d Custom metadata

**D2-Q24.** *(Topic 2.8 · multiple-answer)* Which are valid Terraform loop/state facts? (Select all that apply)

- A. count and for_each provision multiple resources
- B. data sources read existing infrastructure
- C. Terraform tracks provisioned resources in a state file
- D. Terraform requires manual per-resource SSH configuration


### Answer key

| Q | Type | Answer | Topic | Explanation |
|---|---|---|---|---|
| D2-Q1 | single | **B** | 2.1 | B. POST creates a resource and returns 201 Created. GET reads (200), DELETE removes (204), PUT updates — 404 is "not found." The exam pairs verbs with status codes. |
| D2-Q2 | multi | **A, B, C** | 2.1 | A, B, C. OpenAPI is a language-agnostic contract; 401 = unauthorized; REST resources are URLs. D is wrong — OpenAPI is language-agnostic (Flask/FastAPI/etc. all produce it). |
| D2-Q3 | drag | **Parse the incoming request (path, method, body, headers) → Route the request to the matching endpoint handler → Validate the request payload → Return structured JSON + status code** | 2.1 | Correct order: Parse request → Route to handler → Validate payload → Return JSON + status. The request lifecycle is parse, route, validate, then respond. |
| D2-Q4 | single | **B** | 2.2 | B. Secrets belong in an environment variable / secret store, injected at runtime — never committed. Hardcoding (A) leaks credentials; comments (C) and running-config (D) are not secure secret storage. |
| D2-Q5 | matrix | **Parse get/list/add subcommands and flags → Argument parsing; Call the REST API over HTTP → HTTP client; Exit non-zero with a message on a 404 → Error handling; Obtain the API token securely → Secret storage** | 2.2 | Subcommands/flags → argument parsing (argparse/Click); call REST API → HTTP client (requests/httpx); exit on 404 → error handling; token securely → secret storage (env/secret store). |
| D2-Q6 | single | **B** | 2.3 | B. GraphQL uses a single endpoint with a query language; the query shapes the nested response. REST (A) uses multiple endpoints per resource; SOAP (C) and SSH (D) are unrelated. |
| D2-Q7 | matrix | **Many endpoints, one per resource, verb-driven → REST; Single endpoint, query shapes the response → GraphQL; Need nested fields in one request → GraphQL; Cache per-endpoint with standard HTTP caching → REST** | 2.3 | Many endpoints/verb-driven → REST; single endpoint/query → GraphQL; nested fields in one request → GraphQL; standard HTTP caching per endpoint → REST. |
| D2-Q8 | single | **B** | 2.4 | B. 2.4.a Authentication & Authorization controls who may call a tool (OAuth/bearer, per-user scope). Elicitation gathers missing input; logging records calls; structured I/O shapes data. |
| D2-Q9 | drag | **2.4.a Authentication/Authorization → control who may call the tool; 2.4.b Elicitations → gather missing input mid-call; 2.4.c Logging/Auditing → record every call for accountability; 2.4.d Custom metadata → carry context between client/server; 2.4.e Structured I/O → shape data inputs/outputs** | 2.4 | 2.4.a → control who may call; 2.4.b → gather missing input mid-call; 2.4.c → record every call for accountability; 2.4.d → carry context between client/server; 2.4.e → shape data I/O. This mapping is the heart of topic 2.4. |
| D2-Q10 | multi | **A, B, C** | 2.4 | A, B, C. Guardrails: require auth, validate inputs, log/audit. D is wrong — the "lethal trifecta" (private data + untrusted content + external comms) you must avoid, not a guardrail. |
| D2-Q11 | single | **A** | 2.4 | A. MCP servers run over stdio (local standard I/O) or Streamable HTTP. SOAP/FTP/SNMP are unrelated protocols. |
| D2-Q12 | single | **A** | 2.5 | A. A subtree filter naming the specific interface returns only that interface's subtree. An empty <interfaces/> (B) matches all interfaces; no filter (C) reads everything; a wildcard node filter (D) is too broad. |
| D2-Q13 | multi | **A, B, C** | 2.5 | A, B, C. // = descendant, [@attr='v'] = predicate, subtree returns the subtree. D is wrong — XPath applies to the XML data tree (NETCONF), not JSON bodies. |
| D2-Q14 | single | **B** | 2.6 | B. The solution is driven by a source of truth (NetBox/YANG model) that generates the NETCONF/RESTCONF payload, giving consistency and repeatability. Hand-edits (A), local notes (C), and random commands (D) increase drift and risk. |
| D2-Q15 | multi | **A, B, C** | 2.6 | A, B, C. YANG describes data trees; RESTCONF is a RESTful NETCONF mapping; analysis tools build payloads. D is wrong — NETCONF/RESTCONF typically run over SSH/HTTPS, but "SSH only" is not a defining requirement. |
| D2-Q16 | single | **B** | 2.7 | B. httpapi is for REST/JSON APIs; network_cli is CLI over SSH; netconf is XML/YANG NETCONF; local runs on the control node. Match the plugin to the target's transport. |
| D2-Q17 | matrix | **Iterate over a list of interfaces → loop; Skip disabled interfaces → when; Label each loop iteration → loop_control; Render config from variables → template (Jinja2)** | 2.7 | Iterate list → loop; skip disabled → when; label iteration → loop_control.label; render config from vars → template (Jinja2). |
| D2-Q18 | single | **B** | 2.8 | B. OpenTofu is the open-source fork (Linux Foundation, MPL 2.0), created in response to HashiCorp's 2023 license change (MPL → BSL). It keeps HCL syntax/state/provider compatibility — a drop-in alternative. |
| D2-Q19 | matrix | **Declare new infra to create/manage → resource; Read existing infrastructure → data; Provision multiple identical instances → count/for_each; Inspect/drift-check what's provisioned → terraform state** | 2.8 | Declare/create → resource; read existing → data; multiple instances → count/for_each; inspect/drift → terraform state CLI / state file. |
| D2-Q20 | single | **B** | 2.9 | B. NaC replaced Cisco NSO in v1.2 for ACI/SD-WAN environments. NSO (A) was the v1.1 approach; pyATS (C) tests; Netmiko (D) is a connection library. Classic plausible distractor if you studied v1.1. |
| D2-Q21 | multi | **A, B, C** | 2.9 | A, B, C. NaC defines desired state in data files (mapped to Terraform), nac-validate validates the model, and it covers ACI + SD-WAN. D is wrong — NaC is the opposite of hand-editing; it is driven by the source of truth. |
| D2-Q22 | drag | **Define desired state in data files (instances + defaults) → Run nac-validate (syntactic/semantic checks) → Framework maps data -> Terraform modules/resources → Deploy via the pipeline** | 2.9 | Correct order: Define desired state → nac-validate → map data to Terraform → deploy via pipeline. Validation gates the deploy; deploying before validating risks outages. |
| D2-Q23 | single | **B** | 2.4 | B. 2.4.b Elicitations let the server request more input from the user mid-call, rather than failing. Auth (A) controls access; logging (C) records calls; metadata (D) carries context. |
| D2-Q24 | multi | **A, B, C** | 2.8 | A, B, C. count/for_each provision multiple resources; data reads existing infra; Terraform tracks state in a state file. D is wrong — Terraform manages infra declaratively, not via manual per-resource SSH. |

---


## Domain 3.0 Network Programmability & Automation (25%) — 20 questions

**D3-Q1.** *(Topic 3.1 · single-choice)* Which library wraps the Catalyst Center REST APIs and handles rate-limit/token refresh automatically?

- A. Cobra SDK
- B. catalystcentersdk
- C. splunk-sdk
- D. pyaci

**D3-Q2.** *(Topic 3.1 · multiple-answer)* Which are valid troubleshooting steps for a failing Cisco API script? (Select all that apply)

- A. Verify credentials are read from env vars (not hardcoded)
- B. Check whether the failure is auth vs rate-limit vs token expiry
- C. Rely on the SDK's automatic rate-limit/token handling where available
- D. Hand-edit the device config to bypass the API

**D3-Q3.** *(Topic 3.1 · matrix)* Tick the correct SDK/library for each Cisco platform:


| Requirement | Cobra/pyaci | catalystcentersdk | splunk-sdk | FMC REST API |
|---|---|---|---|
| Cisco ACI (APIC) |  |  |  |  |
| Cisco Catalyst Center |  |  |  |  |
| Splunk Enterprise |  |  |  |  |
| Cisco Secure Firewall Management Center |  |  |  |  |

**D3-Q4.** *(Topic 3.2 · single-choice)* Which tool provides diff/commit/rollback for IOS XE config changes?

- A. Netmiko
- B. NAPALM
- C. argparse
- D. splunk-sdk

**D3-Q5.** *(Topic 3.2 · matrix)* Tick the correct IOS XE component for each requirement:


| Requirement | Interfaces | Static routes | VLANs | ACLs | BGP peering |
|---|---|---|---|---|
| Create a new access VLAN |  |  |  |  |  |
| Block a specific subnet |  |  |  |  |  |
| Establish a BGP session with a peer |  |  |  |  |  |
| Add a route to a remote prefix |  |  |  |  |  |

**D3-Q6.** *(Topic 3.2 · drag-and-drop)* Arrange the IOS XE automation workflow in correct order:

```
[ ] Commit with rollback available
[ ] Read desired config from source of truth (NetBox/YANG)
[ ] Generate candidate config (diff)
[ ] Validate (lint/dry-run)
```

**D3-Q7.** *(Topic 3.3 · single-choice)* Which pyATS component converts unstructured CLI output into structured data?

- A. AEtest
- B. Genie
- C. Testbed file
- D. NAPALM

**D3-Q8.** *(Topic 3.3 · multiple-answer)* Which are correct pyATS facts? (Select all that apply)

- A. A testbed file is YAML describing devices/credentials/OS
- B. AEtest is used to develop/execute test jobs and scripts
- C. Genie parses CLI output into structured data
- D. pyATS requires the device to run SNMP only

**D3-Q9.** *(Topic 3.3 · matrix)* Tick the correct pyATS component for each task:


| Requirement | Testbed file | Genie | AEtest |
|---|---|---|
| Describe devices/credentials/OS in YAML |  |  |  |
| Convert CLI output to structured data |  |  |  |
| Develop/execute test jobs to verify health |  |  |  |

**D3-Q10.** *(Topic 3.4 · single-choice)* Which telemetry interface works when the device is behind NAT/firewall with no inbound ports?

- A. gNMI dial-in
- B. gRPC dial-out
- C. SNMP polling
- D. CLI scraping

**D3-Q11.** *(Topic 3.4 · matrix)* Tick the correct telemetry interface for each requirement:


| Requirement | gNMI dial-in | gRPC dial-out | NETCONF dial-in |
|---|---|---|
| Collector connects to device |  |  |  |
| Device connects to collector (behind NAT) |  |  |  |
| NETCONF-based subscription |  |  |  |

**D3-Q12.** *(Topic 3.4 · single-choice)* Which gNMI RPC is the telemetry (Subscribe) operation?

- A. Capabilities
- B. Get
- C. Set
- D. Subscribe

**D3-Q13.** *(Topic 3.5 · single-choice)* Which stack receives the telemetry stream and stores it for Grafana dashboards?

- A. Cobra SDK
- B. Telegraf (cisco_telemetry_mdt) → InfluxDB → Grafana
- C. splunk-sdk
- D. pyATS

**D3-Q14.** *(Topic 3.5 · multiple-answer)* Which are correct MDT subscription facts? (Select all that apply)

- A. The metric path is found by inspecting the YANG model (module → grouping → leaf)
- B. Encoding must be kvGPB when using the gRPC transport
- C. Frequency is configured in 100ths of a second
- D. SNMP polling is the recommended model-driven push method

**D3-Q15.** *(Topic 3.5 · drag-and-drop)* Arrange the MDT subscription configuration in correct order:

```
[ ] Set receiver IP/port + protocol
[ ] Identify the YANG metric path (module → grouping → leaf)
[ ] Set encoding (kvGPB for gRPC) + XPath filter
[ ] Set stream type + frequency
```

**D3-Q16.** *(Topic 3.5 · single-choice)* What does the Telegraf cisco_telemetry_mdt input module do?

- A. Sends CLI commands to the device
- B. Receives the telemetry stream and stores it (e.g. in InfluxDB)
- C. Parses YANG models into Python objects
- D. Replaces SNMP polling on the device

**D3-Q17.** *(Topic 3.1 · single-choice)* Which SDK is used for Cisco ACI (APIC) automation?

- A. catalystcentersdk
- B. Cobra SDK / pyaci
- C. splunk-sdk
- D. NAPALM

**D3-Q18.** *(Topic 3.2 · multiple-answer)* Which are valid IOS XE automation components (3.2.a–g)? (Select all that apply)

- A. Interfaces and static routes
- B. VLANs and access control lists
- C. BGP peering and routing tables
- D. Kubernetes deployment tasks

**D3-Q19.** *(Topic 3.4 · multiple-answer)* Which are correct model-driven telemetry facts? (Select all that apply)

- A. MDT replaces SNMP polling by pushing structured updates
- B. gNMI dial-in means the collector connects to the device
- C. gRPC dial-out means the device connects to the collector
- D. Telemetry requires the device to run CLI scraping only

**D3-Q20.** *(Topic 3.5 · matrix)* Tick the correct MDT subscription element for each need:


| Requirement | YANG model | XPath filter | Encoding | Frequency |
|---|---|---|---|
| Locate the CPU metric element |  |  |  |  |
| Select which metrics to stream |  |  |  |  |
| Choose wire encoding for gRPC |  |  |  |  |
| Control how often updates arrive |  |  |  |  |


### Answer key

| Q | Type | Answer | Topic | Explanation |
|---|---|---|---|---|
| D3-Q1 | single | **B** | 3.1 | B. catalystcentersdk wraps all Catalyst Center REST APIs, reads credentials from env vars, handles rate-limit responses automatically, and refreshes tokens when invalid. Cobra/pyaci are ACI; splunk-sdk is Splunk. |
| D3-Q2 | multi | **A, B, C** | 3.1 | A, B, C. Troubleshoot by isolating the layer (auth/rate-limit/token), using env-var credentials, and leveraging SDK auto-handling. D is wrong — hand-editing bypasses the API and increases drift. |
| D3-Q3 | matrix | **Cisco ACI (APIC) → Cobra/pyaci; Cisco Catalyst Center → catalystcentersdk; Splunk Enterprise → splunk-sdk; Cisco Secure Firewall Management Center → FMC REST API** | 3.1 | ACI → Cobra/pyaci; Catalyst Center → catalystcentersdk; Splunk → splunk-sdk; Secure FMC → FMC REST API via requests. |
| D3-Q4 | single | **B** | 3.2 | B. NAPALM provides a common API with diff/commit/rollback across vendors (including IOS). Netmiko is a connection library (no commit semantics); argparse is CLI parsing; splunk-sdk is Splunk. |
| D3-Q5 | matrix | **Create a new access VLAN → VLANs; Block a specific subnet → ACLs; Establish a BGP session with a peer → BGP peering; Add a route to a remote prefix → Static routes** | 3.2 | New access VLAN → VLANs (3.2.c); block subnet → ACLs (3.2.d); BGP session → BGP peering (3.2.e); route to prefix → static routes (3.2.b). |
| D3-Q6 | drag | **Read desired config from source of truth (NetBox/YANG) → Generate candidate config (diff) → Validate (lint/dry-run) → Commit with rollback available** | 3.2 | Correct order: read config from source of truth → generate candidate config (diff) → validate → commit with rollback. Validation gates the commit. |
| D3-Q7 | single | **B** | 3.3 | B. Genie is the parser/models library that converts CLI output to structured data (parse(), learn(), api()). AEtest is the test structure; the testbed file describes devices; NAPALM is an abstraction library (not pyATS). |
| D3-Q8 | multi | **A, B, C** | 3.3 | A, B, C. Testbed = YAML device description; AEtest = test jobs/scripts; Genie = CLI→structured-data. D is wrong — pyATS connects via CLI/SSH (or APIs), not SNMP-only. |
| D3-Q9 | matrix | **Describe devices/credentials/OS in YAML → Testbed file; Convert CLI output to structured data → Genie; Develop/execute test jobs to verify health → AEtest** | 3.3 | Testbed file describes devices/credentials/OS; Genie parses CLI output; AEtest develops/executes test jobs. |
| D3-Q10 | single | **B** | 3.4 | B. gRPC dial-out lets the device open the session to the collector (device → collector), so devices behind NAT/firewall need no inbound ports. gNMI dial-in requires the collector to reach the device inbound. |
| D3-Q11 | matrix | **Collector connects to device → gNMI dial-in; Device connects to collector (behind NAT) → gRPC dial-out; NETCONF-based subscription → NETCONF dial-in** | 3.4 | Collector→device → gNMI dial-in; device→collector (behind NAT) → gRPC dial-out; NETCONF-based subscription → NETCONF dial-in. |
| D3-Q12 | single | **D** | 3.4 | D. Telemetry is the Subscribe RPC in the gNMI surface (Capabilities, Get, Set, Subscribe). |
| D3-Q13 | single | **B** | 3.5 | B. The TIG stack (Telegraf, InfluxDB, Grafana): Telegraf's cisco_telemetry_mdt input receives the stream and stores it in InfluxDB; Grafana renders dashboards. |
| D3-Q14 | multi | **A, B, C** | 3.5 | A, B, C. The metric path comes from the YANG model; gRPC uses kvGPB encoding; frequency is in 100ths of a second. D is wrong — SNMP polling is what MDT replaces; MDT pushes model-driven updates. |
| D3-Q15 | drag | **Identify the YANG metric path (module → grouping → leaf) → Set encoding (kvGPB for gRPC) + XPath filter → Set stream type + frequency → Set receiver IP/port + protocol** | 3.5 | Correct order: identify the YANG metric path → set encoding + XPath filter → set stream type + frequency → set receiver IP/port + protocol. Order matters for a valid subscription. |
| D3-Q16 | single | **B** | 3.5 | B. Telegraf's cisco_telemetry_mdt input receives the telemetry stream and stores it (e.g. in InfluxDB) for Grafana. It does not send CLI, parse YANG into Python, or replace SNMP. |
| D3-Q17 | single | **B** | 3.1 | B. Cobra SDK / pyaci are the Python tools for Cisco ACI (APIC) automation. catalystcentersdk is Catalyst Center; splunk-sdk is Splunk; NAPALM is an abstraction library. |
| D3-Q18 | multi | **A, B, C** | 3.2 | A, B, C. IOS XE components (3.2.a–g): interfaces/static routes, VLANs/ACLs, BGP peering/routing tables. D is wrong — Kubernetes deployment tasks were removed in v1.2. |
| D3-Q19 | multi | **A, B, C** | 3.4 | A, B, C. MDT replaces SNMP polling by pushing updates; dial-in = collector→device; dial-out = device→collector. D is wrong — telemetry is model-driven push, not CLI scraping. |
| D3-Q20 | matrix | **Locate the CPU metric element → YANG model; Select which metrics to stream → XPath filter; Choose wire encoding for gRPC → Encoding; Control how often updates arrive → Frequency** | 3.5 | YANG model identifies the metric element; the XPath filter selects which metrics stream; encoding (kvGPB for gRPC) sets wire format; frequency controls update cadence. |

---


## Domain 4.0 Containers (10%) — 12 questions

**D4-Q1.** *(Topic 4.1 · single-choice)* Which approach best reduces the final image size?

- A. Add more RUN layers to the final image
- B. Use a multi-stage build: compile in a builder stage, copy only the artifact into a slim final image
- C. Use RUN cd … && … instead of WORKDIR
- D. Remove .dockerignore

**D4-Q2.** *(Topic 4.1 · multiple-answer)* Which are correct Dockerfile facts? (Select all that apply)

- A. ENTRYPOINT sets the image's main command; CMD supplies default flags/args
- B. CMD is overridden when you pass arguments at docker run
- C. WORKDIR should use absolute paths rather than RUN cd …
- D. .dockerignore adds files to the image

**D4-Q3.** *(Topic 4.1 · drag-and-drop)* Match each Dockerfile instruction to its purpose:

Options: execute a command in a new layer during the build · set the image's main command · supply default flags/args (overridden at docker run) · set the working directory for subsequent instructions · set environment variables that control the application

**D4-Q4.** *(Topic 4.1 · matrix)* Tick the correct Dockerfile instruction for each need:


| Requirement | RUN | ENTRYPOINT | CMD | WORKDIR | ENV | VOLUME |
|---|---|---|---|---|---|
| Install a package during the build |  |  |  |  |  |  |
| Set the container's main executable |  |  |  |  |  |  |
| Provide default flags overridden at run |  |  |  |  |  |  |
| Set the working directory for later instructions |  |  |  |  |  |  |
| Persist data outside the container layer |  |  |  |  |  |  |

**D4-Q5.** *(Topic 4.2 · single-choice)* Which Compose command creates and starts all services in the stack?

- A. docker compose up
- B. docker compose down
- C. docker build
- D. docker network prune

**D4-Q6.** *(Topic 4.2 · matrix)* Tick the correct Compose element for each need:


| Requirement | services | networks | volumes | links |
|---|---|---|---|
| Define the app and DB containers |  |  |  |  |
| Persist DB data across restarts |  |  |  |  |
| Isolate groups of containers |  |  |  |  |
| Reach a service by name/alias on a shared network |  |  |  |  |

**D4-Q7.** *(Topic 4.2 · drag-and-drop)* Arrange the Compose bring-up steps in correct order:

```
[ ] Launch containers in dependency order
[ ] Pull any missing images
[ ] Create the network and volume
[ ] Read compose.yaml and validate the services
```

**D4-Q8.** *(Topic 4.3 · single-choice)* Which network driver removes isolation between container and host?

- A. bridge
- B. host
- C. none
- D. overlay

**D4-Q9.** *(Topic 4.3 · multiple-answer)* Which are correct bridge-network facts? (Select all that apply)

- A. Bridge uses masquerading (NAT) to give containers external network access
- B. Published ports expose container ports to the Docker host
- C. Bridge blocks access from containers in other networks and from outside the host
- D. Bridge containers are reachable from the internet without published ports

**D4-Q10.** *(Topic 4.3 · drag-and-drop)* Arrange the steps to attach a Compose service to an existing external network in correct order:

```
[ ] Declare the network with external: true
[ ] Attach the service to that network
[ ] Ensure the network already exists on the host (docker network create)
```

**D4-Q11.** *(Topic 4.1 · single-choice)* What does the .dockerignore file do?

- A. Adds files to the build context
- B. Excludes files/dirs from the build context so images stay small and builds fast
- C. Sets the container's entry point
- D. Defines Compose networks

**D4-Q12.** *(Topic 4.3 · matrix)* Tick the correct Docker network driver for each requirement:


| Requirement | bridge | host | none | external (Compose) |
|---|---|---|---|
| Isolated default with NAT for external access |  |  |  |  |
| Latency-sensitive: share the host's network stack |  |  |  |  |
| No network access at all |  |  |  |  |
| Attach to an existing network on the host |  |  |  |  |


### Answer key

| Q | Type | Answer | Topic | Explanation |
|---|---|---|---|---|
| D4-Q1 | single | **B** | 4.1 | B. Multi-stage builds separate build from output — build tools/compilers live in the builder stage, and only the needed artifact is copied into a slim final image. More layers (A) grow the image; RUN cd (C) is an anti-pattern; removing .dockerignore (D) enlarges the build context. |
| D4-Q2 | multi | **A, B, C** | 4.1 | A, B, C. ENTRYPOINT = main command, CMD = default flags (overridden at run), WORKDIR = absolute paths. D is wrong — .dockerignore excludes files from the build context; it does not add anything to the image. |
| D4-Q3 | drag | **RUN → execute a command in a new layer during the build; ENTRYPOINT → set the image's main command; CMD → supply default flags/args (overridden at docker run); WORKDIR → set the working directory for subsequent instructions; ENV → set environment variables that control the application** | 4.1 | RUN → execute a command in a new layer during the build; ENTRYPOINT → set the image's main command; CMD → supply default flags/args; WORKDIR → set the working directory; ENV → set environment variables. |
| D4-Q4 | matrix | **Install a package during the build → RUN; Set the container's main executable → ENTRYPOINT; Provide default flags overridden at run → CMD; Set the working directory for later instructions → WORKDIR; Persist data outside the container layer → VOLUME** | 4.1 | Install package → RUN; main executable → ENTRYPOINT; default flags → CMD; working dir → WORKDIR; persist data → VOLUME. |
| D4-Q5 | single | **A** | 4.2 | A. docker compose up creates and starts all services (pulling missing images, creating networks and volumes, launching in dependency order). down removes them; build builds an image; network prune removes unused networks. |
| D4-Q6 | matrix | **Define the app and DB containers → services; Persist DB data across restarts → volumes; Isolate groups of containers → networks; Reach a service by name/alias on a shared network → links** | 4.2 | Define containers → services; persist data → volumes; isolate groups → networks; reach by name/alias → links (or shared default network). |
| D4-Q7 | drag | **Read compose.yaml and validate the services → Pull any missing images → Create the network and volume → Launch containers in dependency order** | 4.2 | Correct order: read/validate compose.yaml → pull missing images → create network and volume → launch containers in dependency order. |
| D4-Q8 | single | **B** | 4.3 | B. The host driver removes isolation and shares the host's network stack (no NAT) — useful for latency-sensitive workloads but trades away isolation. Bridge (A) is the isolated default with masquerading; none (C) gives no network; overlay (D) spans hosts. |
| D4-Q9 | multi | **A, B, C** | 4.3 | A, B, C. Bridge uses masquerading for external access, published ports expose container ports, and it blocks access from other networks/outside. D is wrong — without published ports, bridge containers are not reachable from outside. |
| D4-Q10 | drag | **Ensure the network already exists on the host (docker network create) → Declare the network with external: true → Attach the service to that network** | 4.3 | Correct order: ensure the network exists → declare it with external: true → attach the service to it. If the network doesn't exist, Compose fails with a Network not found error. |
| D4-Q11 | single | **B** | 4.1 | B. .dockerignore excludes files/dirs from the build context (same syntax as .gitignore) so images stay small and builds fast. It does not add files, set entry points, or define networks. |
| D4-Q12 | matrix | **Isolated default with NAT for external access → bridge; Latency-sensitive: share the host's network stack → host; No network access at all → none; Attach to an existing network on the host → external (Compose)** | 4.3 | Isolated default with NAT → bridge; latency-sensitive host stack → host; no network → none; attach to existing → external (Compose). |

---


## Domain 5.0 Security (15%) — 16 questions

**D5-Q1.** *(Topic 5.1 · single-choice)* Which OWASP practice is violated when a login error reveals which credential field was wrong?

- A. Input validation
- B. Authentication & password management (auth failure responses should not indicate which part was incorrect)
- C. Access control
- D. Communication security

**D5-Q2.** *(Topic 5.1 · multiple-answer)* Which are correct OWASP secure-coding practices? (Select all that apply)

- A. All validation failures should result in input rejection
- B. Access controls should fail securely
- C. Failed TLS connections should not fall back to an insecure connection
- D. Error handlers should display stack-trace info for debugging

**D5-Q3.** *(Topic 5.1 · drag-and-drop)* Match each OWASP subtopic to its core requirement:

Options: validate all data on a trusted system; reject failures · require auth; fail securely; salted hashes; POST over TLS · single authz component; fail securely; restrict to authorized users · crypto fails securely; strong algorithms; validate certs · no stack traces; deny by default; log on trusted system · TLS always; no insecure fallback

**D5-Q4.** *(Topic 5.2 · single-choice)* Which OpenSSL command generates a private key and a CSR together?

- A. openssl req -newkey rsa:2048 -keyout KEY.key -out CSR.csr
- B. openssl verify CSR.csr
- C. openssl enc -aes-256-cbc
- D. openssl dgst -sha256

**D5-Q5.** *(Topic 5.2 · multiple-answer)* Which are correct CSR/certificate facts? (Select all that apply)

- A. A CSR contains the public key and a distinguished name
- B. The Common Name field is required when submitting a CSR to a CA
- C. The private key is kept secret and never sent to the CA
- D. The CSR contains the private key

**D5-Q6.** *(Topic 5.2 · drag-and-drop)* Arrange the CSR/certificate workflow in correct order:

```
[ ] Install the certificate + key to secure the web app (TLS)
[ ] Send the CSR to the Certificate Authority
[ ] Generate a private key + CSR with openssl req
```

**D5-Q7.** *(Topic 5.3 · single-choice)* In the OAuth2+ client credentials flow, what does the client present to the resource server?

- A. The client_secret in the URL
- B. A short-lived access token in the Authorization header
- C. The private key in the body
- D. A CSR

**D5-Q8.** *(Topic 5.3 · multiple-answer)* Which are correct OAuth2+ facts? (Select all that apply)

- A. Access tokens are short-lived and scoped
- B. The resource server validates the token and its scope
- C. Tokens should be refreshed when expired
- D. The client_secret is sent to the resource server as the access token

**D5-Q9.** *(Topic 5.4 · single-choice)* How should an application obtain its secrets?

- A. Hardcode them in source and commit
- B. Read them from a secret management system at runtime (never committed)
- C. Put them in a comment in the source
- D. Store them in the device running-config

**D5-Q10.** *(Topic 5.4 · multiple-answer)* Which are correct secret-management practices? (Select all that apply)

- A. Never commit secrets to source control
- B. Read secrets at runtime from the secure store
- C. Rotate/revoke secrets on schedule
- D. Store secrets in a public code comment for visibility

**D5-Q11.** *(Topic 5.5 · single-choice)* How is the auth token typically presented to a REST API?

- A. In the URL query string
- B. In the Authorization header (e.g. Bearer <token>)
- C. In the request body as plain text
- D. In a cookie only

**D5-Q12.** *(Topic 5.5 · multiple-answer)* Which are correct REST API security practices? (Select all that apply)

- A. Present the token in the Authorization header
- B. Use TLS for all authenticated/sensitive traffic (no insecure fallback)
- C. Read secrets from a secure store (never hardcoded)
- D. Let access-control checks allow access by default on failure

**D5-Q13.** *(Topic 5.5 · matrix)* Tick the correct security practice for each requirement:


| Requirement | Token in header | TLS | Secret store | Fail-secure access control |
|---|---|---|---|
| Carry the auth token to the API |  |  |  |  |
| Protect authenticated traffic in transit |  |  |  |  |
| Avoid committing credentials |  |  |  |  |
| Deny access when an authz check errors |  |  |  |  |

**D5-Q14.** *(Topic 5.1 · matrix)* Tick the correct OWASP subtopic for each requirement:


| Requirement | Input validation | Auth & password mgmt | Access control | Crypto | Error handling & logging | Communication security |
|---|---|---|---|---|---|
| Reject malformed input |  |  |  |  |  |  |
| Use salted one-way password hashes |  |  |  |  |  |  |
| Restrict services to authorized users |  |  |  |  |  |  |
| Never fall back from TLS to insecure |  |  |  |  |  |  |

**D5-Q15.** *(Topic 5.2 · single-choice)* What does the Common Name (CN) field in a CSR specify?

- A. The private key passphrase
- B. The hostname/domain the certificate is issued for
- C. The CA's signing algorithm
- D. The token scope

**D5-Q16.** *(Topic 5.3 · single-choice)* In OAuth2+, what authenticates the client to the authorization server to obtain a token?

- A. The access token
- B. The client_id + client_secret (client credentials grant)
- C. The CSR
- D. The bearer header


### Answer key

| Q | Type | Answer | Topic | Explanation |
|---|---|---|---|---|
| D5-Q1 | single | **B** | 5.1 | B. Auth failure responses should not indicate which part of the authentication data was incorrect — revealing "invalid password" aids enumeration. This is an authentication/password-management violation. |
| D5-Q2 | multi | **A, B, C** | 5.1 | A, B, C. Reject on validation failure, fail access controls securely, and never fall back from TLS to insecure. D is wrong — error handlers must NOT display debugging/stack-trace information. |
| D5-Q3 | drag | **5.1.a Input validation → validate all data on a trusted system; reject failures; 5.1.b Authentication & password mgmt → require auth; fail securely; salted hashes; POST over TLS; 5.1.c Access control → single authz component; fail securely; restrict to authorized users; 5.1.d Cryptographic practices → crypto fails securely; strong algorithms; validate certs; 5.1.e Error handling & logging → no stack traces; deny by default; log on trusted system; 5.1.f Communication security → TLS always; no insecure fallback** | 5.1 | 5.1.a → validate on trusted system/reject failures; 5.1.b → require auth/fail securely/salted hashes/POST over TLS; 5.1.c → single authz component/fail securely/restrict access; 5.1.d → crypto fails securely/strong algorithms/validate certs; 5.1.e → no stack traces/deny by default/log on trusted system; 5.1.f → TLS always/no insecure fallback. |
| D5-Q4 | single | **A** | 5.2 | A. openssl req -newkey rsa:2048 -keyout KEY.key -out CSR.csr generates a 2048-bit RSA private key and a CSR in one command. verify checks a cert, enc encrypts, dgst hashes — none produce a CSR. |
| D5-Q5 | multi | **A, B, C** | 5.2 | A, B, C. A CSR = public key + DN; Common Name is required; the private key stays secret. D is wrong — the CSR contains the public key, not the private key. |
| D5-Q6 | drag | **Generate a private key + CSR with openssl req → Send the CSR to the Certificate Authority → Install the certificate + key to secure the web app (TLS)** | 5.2 | Correct order: generate key + CSR → send CSR to the CA → install the certificate + key. The CA signs the CSR into a certificate, which you then install to secure the app. |
| D5-Q7 | single | **B** | 5.3 | B. The client obtains a short-lived access token from the authorization server and presents it in the Authorization: Bearer header. The client_secret authenticates to the authorization server (not the resource server); a private key/CSR are for TLS, not OAuth2+. |
| D5-Q8 | multi | **A, B, C** | 5.3 | A, B, C. Tokens are short-lived/scoped; the resource server validates token + scope; refresh on expiry. D is wrong — the client_secret authenticates to the authorization server to obtain a token; it is never itself the access token. |
| D5-Q9 | single | **B** | 5.4 | B. Secrets belong in a secret management system (Vault/cloud/env injection), read at runtime — never committed. Hardcoding (A) leaks credentials; comments (C) and running-config (D) are not secure secret storage. |
| D5-Q10 | multi | **A, B, C** | 5.4 | A, B, C. Never commit secrets; read at runtime from the secure store; rotate/revoke on schedule. D is wrong — public comments leak secrets; that is the opposite of secure storage. |
| D5-Q11 | single | **B** | 5.5 | B. The token is presented in the Authorization header (Bearer <token>). URL query strings (A) and bodies (C) leak/expose credentials; cookies (D) are session-oriented, not the standard bearer pattern. |
| D5-Q12 | multi | **A, B, C** | 5.5 | A, B, C. Token in the Authorization header, TLS always, secrets from a secure store. D is wrong — access controls must fail securely (deny by default), not allow on failure. |
| D5-Q13 | matrix | **Carry the auth token to the API → Token in header; Protect authenticated traffic in transit → TLS; Avoid committing credentials → Secret store; Deny access when an authz check errors → Fail-secure access control** | 5.5 | Carry auth token → token in header; protect traffic → TLS; avoid committing → secret store; deny on authz error → fail-secure access control. |
| D5-Q14 | matrix | **Reject malformed input → Input validation; Use salted one-way password hashes → Auth & password mgmt; Restrict services to authorized users → Access control; Never fall back from TLS to insecure → Communication security** | 5.1 | Reject malformed input → input validation; salted hashes → auth & password mgmt; restrict to authorized users → access control; no TLS fallback → communication security. |
| D5-Q15 | single | **B** | 5.2 | B. The Common Name (CN) specifies the hostname/domain the certificate is issued for. It is not a passphrase, signing algorithm, or token scope. |
| D5-Q16 | single | **B** | 5.3 | B. In the client credentials grant, the client_id + client_secret authenticate the client to the authorization server to obtain a token. The access token is presented to the resource server, not used to authenticate to the authorization server. |

---
