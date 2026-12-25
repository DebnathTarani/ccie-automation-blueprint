# Mock Exam — Domain 2.0 Infrastructure as Code (30%)

A scenario-driven question bank mirroring the real CCIE Automation Module 1 item types:
**single-choice, multiple-answer, drag-and-drop, and matrix decision tables.** Attempt all questions
first (no going back, as in the real exam), then check the answer key at the bottom. Each question
references the topic it covers so you can jump back to the course for review.

> **Shared scenario (Domain 2):** *Acme Corp is building an internal automation platform. A CTO email
> and chat transcripts evolve question-by-question: a Python REST API for device inventory, a CLI that
> consumes it, MCP servers so an LLM can act on the network, NETCONF/RESTCONF configuration driven by a
> source of truth, Ansible/Terraform/NaC pipelines. Several answer options will look plausible — resolve
> them by combining the scenario with the business and technical requirements, not by recall.*

---

### Questions

**D2-Q1.** *(Topic 2.1 · single-choice)* Which HTTP verb + status code pair correctly *creates* a new
device resource?
- A. GET, 200
- B. POST, 201
- C. PUT, 404
- D. DELETE, 204

**D2-Q2.** *(Topic 2.1 · multiple-answer)* Which are correct OpenAPI/REST concepts? *(Select all that
apply)*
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

**D2-Q4.** *(Topic 2.2 · single-choice)* How should a CLI obtain the API token it uses to call the REST
API?
- A. Hardcode it in the script and commit
- B. Read it from an environment variable / secret store, never committed
- C. Put it in a comment in the script
- D. Store it in the device running-config

**D2-Q5.** *(Topic 2.2 · matrix)* Tick the correct CLI concern for each task:

| Task | Argument parsing | HTTP client | Error handling | Secret storage |
|---|---|---|---|---|
| Parse `get`/`list`/`add` subcommands and flags | | | | |
| Call the REST API over HTTP | | | | |
| Exit non-zero with a message on a 404 | | | | |
| Obtain the API token securely | | | | |

**D2-Q6.** *(Topic 2.3 · single-choice)* How does a GraphQL client retrieve data?
- A. Call many endpoints, one per resource
- B. Send a query/mutation to a single endpoint and shape the response with the query
- C. Use SOAP envelopes
- D. Open an SSH session

**D2-Q7.** *(Topic 2.3 · matrix)* Tick the correct API style for each requirement:

| Requirement | REST | GraphQL |
|---|---|---|
| Many endpoints, one per resource, verb-driven | | |
| Single endpoint, query shapes the response | | |
| Need nested fields in one request | | |
| Cache per-endpoint with standard HTTP caching | | |

**D2-Q8.** *(Topic 2.4 · single-choice)* Which MCP capability controls *who may call* a tool?
- A. 2.4.b Elicitations
- B. 2.4.a Authentication & Authorization
- C. 2.4.c Logging/Auditing
- D. 2.4.e Structured I/O

**D2-Q9.** *(Topic 2.4 · drag-and-drop)* Match each MCP capability (2.4.a–e) to its purpose:

| Capability | Purpose |
|---|---|
| 2.4.a Authentication/Authorization | (match) |
| 2.4.b Elicitations | (match) |
| 2.4.c Logging/Auditing | (match) |
| 2.4.d Custom metadata | (match) |
| 2.4.e Structured I/O | (match) |

Options: *control who may call the tool · gather missing input mid-call · record every call for
accountability · carry context between client/server · shape data inputs/outputs*

**D2-Q10.** *(Topic 2.4 · multiple-answer)* Which are key guardrails for an MCP-backed agentic solution?
*(Select all that apply)*
- A. Require authentication on every tool
- B. Validate tool inputs (structured schemas)
- C. Log/audit every call
- D. Allow private data + untrusted content + external comms in one agent

**D2-Q11.** *(Topic 2.4 · single-choice)* Which MCP transport is used to run a server locally over
standard I/O?
- A. stdio
- B. SOAP
- C. FTP
- D. SNMP

**D2-Q12.** *(Topic 2.5 · single-choice)* Which XPath filter reads *only* the `GigabitEthernet0/1`
interface subtree from the running config?
- A. `<filter type="subtree"><interfaces><interface><name>GigabitEthernet0/1</name></interface></interfaces></filter>`
- B. `<filter type="subtree"><interfaces/></filter>`
- C. No filter (read everything)
- D. `<filter type="node">*<\/filter>`

**D2-Q13.** *(Topic 2.5 · multiple-answer)* Which are valid XPath concepts? *(Select all that apply)*
- A. `//` selects descendant elements anywhere in the tree
- B. `[@attr='v']` is a predicate on an attribute
- C. `subtree` filter type returns the matched subtree
- D. XPath works on the JSON body only

**D2-Q14.** *(Topic 2.6 · single-choice)* What drives the device configuration in a well-designed
NETCONF/RESTCONF solution?
- A. Hand-editing running-config per device
- B. A source of truth (NetBox/YANG model) that generates payloads
- C. Each engineer's local notes
- D. Random CLI commands

**D2-Q15.** *(Topic 2.6 · multiple-answer)* Which are correct YANG/RESTCONF facts? *(Select all that
apply)*
- A. YANG models describe config/state data trees
- B. RESTCONF is a RESTful mapping of NETCONF
- C. YANG analysis tools help build XML/JSON payloads from a model
- D. NETCONF requires the device to support SSH only

**D2-Q16.** *(Topic 2.7 · single-choice)* Which Ansible connection plugin is appropriate for a REST/JSON
network API?
- A. `network_cli`
- B. `httpapi`
- C. `netconf`
- D. `local`

**D2-Q17.** *(Topic 2.7 · matrix)* Tick the correct Ansible construct for each need:

| Need | loop | when | loop_control | template (Jinja2) |
|---|---|---|---|---|
| Iterate over a list of interfaces | | | | |
| Skip disabled interfaces | | | | |
| Label each loop iteration | | | | |
| Render config from variables | | | | |

**D2-Q18.** *(Topic 2.8 · single-choice)* What is OpenTofu?
- A. A commercial fork of Terraform with a proprietary license
- B. An open-source fork of Terraform (Linux Foundation, MPL 2.0) created after HashiCorp's BSL move
- C. A Cisco NSO replacement
- D. A Python testing framework

**D2-Q19.** *(Topic 2.8 · matrix)* Tick the correct Terraform construct for each task:

| Task | resource | data | count/for_each | terraform state |
|---|---|---|---|---|
| Declare new infra to create/manage | | | | |
| Read existing infrastructure | | | | |
| Provision multiple identical instances | | | | |
| Inspect/drift-check what's provisioned | | | | |

**D2-Q20.** *(Topic 2.9 · single-choice)* In v1.2, which Cisco solution replaces NSO for ACI/SD-WAN IaC?
- A. Cisco NSO service packages
- B. Cisco Network as Code (NaC)
- C. pyATS
- D. Netmiko

**D2-Q21.** *(Topic 2.9 · multiple-answer)* Which are correct NaC facts? *(Select all that apply)*
- A. NaC defines desired state in data files mapped to Terraform modules/resources
- B. `nac-validate` performs syntactic/semantic validation of the data model
- C. NaC applies IaC principles to ACI and Catalyst SD-WAN
- D. NaC requires hand-editing each device's running-config

**D2-Q22.** *(Topic 2.9 · drag-and-drop)* Arrange the NaC change workflow in correct order:
```
[ ] Deploy via the pipeline
[ ] Define desired state in data files (instances + defaults)
[ ] Run nac-validate (syntactic/semantic checks)
[ ] Framework maps data -> Terraform modules/resources
```

**D2-Q23.** *(Topic 2.4 · single-choice)* Which MCP capability gathers missing input from the user
*mid-call* rather than failing?
- A. 2.4.a Authentication/Authorization
- B. 2.4.b Elicitations
- C. 2.4.c Logging/Auditing
- D. 2.4.d Custom metadata

**D2-Q24.** *(Topic 2.8 · multiple-answer)* Which are valid Terraform loop/state facts? *(Select all that
apply)*
- A. `count` and `for_each` provision multiple resources
- B. `data` sources read existing infrastructure
- C. Terraform tracks provisioned resources in a state file
- D. Terraform requires manual per-resource SSH configuration

---

## Answer Key

| Q | Type | Answer | Topic | Explanation |
|---|---|---|---|---|
| D2-Q1 | single | **B** | 2.1 | POST creates a resource and returns **201 Created**. GET reads (200), DELETE removes (204), PUT updates — 404 is "not found." The exam pairs verbs with status codes. |
| D2-Q2 | multi | **A, B, C** | 2.1 | OpenAPI is a language-agnostic contract; 401 = unauthorized; REST resources are URLs. D is wrong — OpenAPI is language-agnostic (Flask/FastAPI/etc.). |
| D2-Q3 | drag | **Parse request → Route to handler → Validate payload → Return JSON + status** | 2.1 | The request lifecycle: parse (path/method/body), route to the endpoint handler, validate, then respond with structured JSON + status code. Top-down avoids rework. |
| D2-Q4 | single | **B** | 2.2 | Secrets belong in an environment variable / secret store, injected at runtime — never committed. Hardcoding (A) leaks credentials; comments (C) and running-config (D) are not secure secret storage. |
| D2-Q5 | matrix | Subcommands/flags → argument parsing; call REST API → HTTP client; exit on 404 → error handling; token securely → secret storage | 2.2 | Each CLI concern maps to one tool: argparse/Click (parsing), requests/httpx (HTTP), explicit non-2xx handling (errors), env/secret store (secrets). |
| D2-Q6 | single | **B** | 2.3 | GraphQL uses a **single endpoint** with a query language; the query shapes the nested response. REST (A) uses multiple endpoints per resource; SOAP (C) and SSH (D) are unrelated. |
| D2-Q7 | matrix | Many endpoints/verb-driven → REST; single endpoint/query → GraphQL; nested fields → GraphQL; standard HTTP caching → REST | 2.3 | REST = many endpoints/verbs; GraphQL = single endpoint/query-shaped response (avoids over/under-fetching); standard HTTP caching fits REST per-endpoint. |
| D2-Q8 | single | **B** | 2.4 | 2.4.a Authentication & Authorization controls who may call a tool (OAuth/bearer, per-user scope). Elicitation gathers missing input; logging records calls; structured I/O shapes data. |
| D2-Q9 | drag | 2.4.a → control who may call; 2.4.b → gather missing input mid-call; 2.4.c → record every call; 2.4.d → carry context client/server; 2.4.e → shape data I/O | 2.4 | This mapping is the heart of topic 2.4 and a common drag-and-drop/match item. |
| D2-Q10 | multi | **A, B, C** | 2.4 | Guardrails: require auth, validate inputs, log/audit. D is wrong — the "lethal trifecta" (private data + untrusted content + external comms) you must *avoid*, not a guardrail. |
| D2-Q11 | single | **A** | 2.4 | MCP servers run over **stdio** (local standard I/O) or Streamable HTTP. SOAP/FTP/SNMP are unrelated protocols. |
| D2-Q12 | single | **A** | 2.5 | A `subtree` filter naming the specific interface returns only that interface's subtree. An empty `<interfaces/>` (B) matches all interfaces; no filter (C) reads everything; a wildcard node filter (D) is too broad. |
| D2-Q13 | multi | **A, B, C** | 2.5 | `//` = descendant, `[@attr='v']` = predicate, `subtree` returns the subtree. D is wrong — XPath applies to the XML data tree (NETCONF), not JSON bodies. |
| D2-Q14 | single | **B** | 2.6 | The solution is driven by a **source of truth** (NetBox/YANG model) that generates the NETCONF/RESTCONF payload, giving consistency and repeatability. Hand-edits (A), local notes (C), and random commands (D) increase drift and risk. |
| D2-Q15 | multi | **A, B, C** | 2.6 | YANG describes data trees; RESTCONF is a RESTful NETCONF mapping; analysis tools build payloads. D is wrong — NETCONF/RESTCONF typically run over SSH/HTTPS, but "SSH only" is not a defining requirement. |
| D2-Q16 | single | **B** | 2.7 | `httpapi` is for REST/JSON APIs; `network_cli` is CLI over SSH; `netconf` is XML/YANG NETCONF; `local` runs on the control node. Match the plugin to the target's transport. |
| D2-Q17 | matrix | Iterate list → loop; skip disabled → when; label iteration → loop_control; render config from vars → template | 2.7 | Ansible loops (`loop`), conditionals (`when`), loop control (`loop_control.label`), and Jinja2 templating each address one need. |
| D2-Q18 | single | **B** | 2.8 | OpenTofu is the open-source fork (Linux Foundation, MPL 2.0), created in response to HashiCorp's 2023 license change (MPL → BSL). It keeps HCL syntax/state/provider compatibility — a drop-in alternative. |
| D2-Q19 | matrix | Declare/create → resource; read existing → data; multiple instances → count/for_each; inspect/drift → terraform state | 2.8 | `resource` declares infra, `data` reads existing infra, `count`/`for_each` loop control, and the state file/CLI inspects provisioned state and drift. |
| D2-Q20 | single | **B** | 2.9 | NaC replaced Cisco NSO in v1.2 for ACI/SD-WAN environments. NSO (A) was the v1.1 approach; pyATS (C) tests; Netmiko (D) is a connection library. Classic plausible distractor if you studied v1.1. |
| D2-Q21 | multi | **A, B, C** | 2.9 | NaC defines desired state in data files (mapped to Terraform), `nac-validate` validates the model, and it covers ACI + SD-WAN. D is wrong — NaC is the opposite of hand-editing; it is driven by the source of truth. |
| D2-Q22 | drag | **Define desired state → nac-validate → map data to Terraform → deploy via pipeline** | 2.9 | Validation gates the deploy; deploying before validating risks outages. Mirrors the real CI/CD ordering item. |
| D2-Q23 | single | **B** | 2.4 | 2.4.b Elicitations let the server request more input from the user mid-call, rather than failing. Auth (A) controls access; logging (C) records calls; metadata (D) carries context. |
| D2-Q24 | multi | **A, B, C** | 2.8 | `count`/`for_each` provision multiple resources; `data` reads existing infra; Terraform tracks state in a state file. D is wrong — Terraform manages infra declaratively, not via manual per-resource SSH. |