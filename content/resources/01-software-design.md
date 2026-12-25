# Domain 1.0 — Software Design, Development & Deployment (20%)

Learning resources gathered for the Domain 1 topics. These are research aids for going deeper; the
course itself is in `../course/01-software-design-development-deployment.md`.

## Topic coverage

- **1.1** Compare, Evaluate & Recommend a network automation solution
- **1.2** Modify an existing automation solution (gap analysis, source of truth)
- **1.3** Use Git in a CI/CD development workflow
- **1.4** Troubleshoot CI/CD pipeline issues
- **1.5** Diagnose network automation issues
- **1.6** Design an AI/agentic automation solution

---

## 1.1 — Cisco solutions (Crosswork, Network as Code, RADKit, pyATS)

### Cisco Crosswork Network Automation
A comprehensive software platform for service providers and network operators to simplify operations
and reduce TCO. Built around three functional pillars: **Visibility**, **Insights**, and **Action**.

- **Crosswork Network Controller (CNC):** SDN controller for IP transport networks — intent-based
  service provisioning (L2VPN/L3VPN), Segment Routing (SR-MPLS/SRv6) policy provisioning, network
  optimization, health monitoring, troubleshooting, and workflow automation. Single pane of glass.
- **Crosswork Hierarchical Controller (HCO):** unifies multilayer/multivendor infrastructure (IP,
  optical, microwave) via Routed Optical Networking.
- **Crosswork Planning:** AI-enabled capacity planning and resource allocation.
- **Crosswork Workflow Manager:** build/schedule automation workflows; integrates with OSS/BSS.
- **Health Insights + Change Automation:** closed-loop discovery and remediation; alarms matched to
  remediation tasks, triggered on KPI threshold breach. Change Automation uses embedded Ansible
  Playbooks pushed via NSO.
- **North star:** fully autonomous, zero-touch operations. AI/ML + human oversight.

Sources:
- Solution overview: https://www.cisco.com/c/en/us/products/collateral/cloud-systems-management/crosswork-network-automation/solution-overview-c22-739633.html
- CNC data sheet: https://www.cisco.com/c/en/us/products/collateral/cloud-systems-management/crosswork-network-automation/datasheet-c78-743456.html
- CNC docs portal: https://www.cisco.com/c/en/us/td/docs/cloud-systems-management/crosswork-doc-portal/doc_portal.html
- DevNet: https://developer.cisco.com/crosswork/

### Cisco Network as Code (NaC) — netascode.cisco.com
An architecture and methodology applying **Infrastructure as Code (IaC)** principles to network
management. Lowers the barrier to network orchestration through simplification, abstraction, and
curation. Replaced Cisco NSO in the v1.2 exam for ACI and SD-WAN environments.

- **NaC for Catalyst SD-WAN:** comprehensive IaC solution for SD-WAN.
- **NaC ACI:** data model instances and default files; syntactic/semantic validation via `nac-validate`.
- Structured templates, APIs, and controlled pipelines that apply intent.

Sources:
- Docs: https://netascode.cisco.com/docs/
- SD-WAN getting started: https://netascode.cisco.com/docs/guides/sdwan/started/
- Understanding NaC: https://netascode.cisco.com/docs/labs/sdwan/understanding-nac/
- Fundamentals with SD-WAN: https://netascode.cisco.com/docs/labs/sdwan/fundamentals-nac-sdwan/
- Cisco Live BRKDCN-2673: https://www.ciscolive.com/c/dam/r/ciscolive/emea/docs/2026/pdf/BRKDCN-2673.pdf

### Cisco RADKit (Remote Automation Development Kit)
A secure, scalable platform that connects you to network devices through a lightweight service, giving
controlled, audited, fully authorized access. Certificate-based authentication. Latest: 2.0.15.

- **Client:** CLI (REPL) + Python library. Works in air-gapped environments.
- **Features:** Terminal & SFTP/SCP, command execution, ExecSequence, prompt detection, Netconf/YANG,
  Swagger/OpenAPI, raw HTTP API, SNMP, port forwarding (SOCKS5/HTTP proxy), SSH forwarding.
- **Integrations:** Ansible collection (`cisco.radkit`), Genie parsing (`radkit_genie`), LLM integration.
- **Genie:** `parse()`, `learn()`, `fingerprint()`, `diff()`, `api()` — converts unstructured CLI data
  to structured data.

Sources:
- Docs: https://radkit.cisco.com/docs/index.html
- Genie parsing: https://radkit.cisco.com/docs/integrations/feature_genie.html
- Ansible collection: https://radkit.cisco.com/docs/integrations/ansible_collection.html
- DevNet learning lab: https://developer.cisco.com/learning/labs/radkit-python/

### pyATS & Genie
Python Automation Test System + Genie parsers. Cisco DevNet. Release 26.7 (July 2026).

- **pyATS:** test automation framework (Easypy, testbeds, jobs).
- **Genie:** parsers/models that convert CLI output to structured data; 48 new parsers + 141 new APIs
  in 26.7. Supports iosxe, iosxr, nxos, etc.
- **AEtest:** develop/execute test jobs to verify network health.

Sources:
- pyATS & Genie docs: https://developer.cisco.com/docs/pyats/26-7/

---

## 1.1 — Infrastructure as Code tools (Ansible, Terraform, OpenTofu)

- **Ansible Automation Platform:** agentless automation; roles/playbooks, connection plugins
  (network_cli, httpapi, netconf). Ansible is agentless (no daemons on targets).
- **HashiCorp Terraform:** declarative IaC; stateful resource management, resource graphs, providers.
- **OpenTofu:** open-source fork of Terraform (Linux Foundation), community-driven; same HCL syntax.

Sources:
- Ansible docs: https://docs.ansible.com/
- Terraform docs: https://developer.hashicorp.com/terraform/docs
- OpenTofu: https://opentofu.org/docs/

---

## 1.1 — Python frameworks (Nornir, Netmiko, Scrapli)

Four network-automation layers: **Orchestration**, **Abstraction**, **Connection**, **Target device**.

### Nornir (orchestration)
Python automation framework. Loads an inventory of hosts/groups, filters it, runs Python functions
through a runner (thread pool, default 20 workers). Does NOT open device connections itself — delegates
to plugins (`nornir_netmiko`, `nornir_napalm`, `nornir_scrapli`). Inventory plugins can read NetBox,
Nautobot, Ansible inventory, or Infrahub. 2026 roadmap proposes an opt-in asyncio runner.

### Netmiko (connection)
Opens an SSH session to a device CLI; handles prompt detection, disabling paging, enable mode, and
platform quirks. Synchronous, built on Paramiko, very wide vendor support. Returns text (parsing is
your problem — use TextFSM/ntc-templates).

### Scrapli (connection)
Same job as Netmiko, different architecture. Since v2.0, core is `libscrapli` (written in Zig); Python
and Go (`scrapligo`) are thin wrappers. Three transports: `bin` (system OpenSSH), `ssh2` (libssh2),
`telnet`. Sync AND async API. NETCONF is part of the project. YAML-based platform definitions. Drivers
for IOS-XE, NX-OS, IOS-XR, Arista EOS, Junos; others via `scrapli_community`.

### NAPALM (abstraction) — bonus (exam mentions it indirectly via "Python Frameworks")
Common API for supported operations across vendors (getters + config methods with diff/commit/rollback).
Synchronous only. Uses Arista eAPI / NETCONF on Junos.

Sources:
- OpsMill comparison: https://opsmill.com/blog/where-nornir-napalm-netmiko-scrapli-fit-python-automation/
- CiscoNets Scrapli vs Netmiko: https://cisconets.com/automation/scrapli-vs-netmiko/
- Roger Perkin Scrapli vs Nornir: https://www.rogerperkin.co.uk/network-automation/scrapli/scrapli-vs-nornir/
- Netmiko: https://netmiko.readthedocs.io/ · Scrapli: https://scrapli.readthedocs.io/ · Nornir: https://nornir.readthedocs.io/

### Decision cheat sheet (for exam scenario questions)

| Situation | Pick | Why |
|---|---|---|
| <50 devices, ad hoc scripts | Netmiko | Simplest, widest platform support |
| Mixed vendors beyond Cisco/Arista/Juniper | Netmiko | More built-in platform drivers |
| Hundreds/thousands of devices on a schedule | Scrapli async | Cheap concurrency (cap with a semaphore) |
| Need OpenSSH ProxyJump / ssh config | Scrapli `system` transport | Inherits your ssh setup |
| Need NETCONF + CLI from one project | Scrapli + `scrapli-netconf` | Same design across both |
| Existing Nornir code base | Either plugin | Both run threaded under Nornir |
| Parsing is the slow part | Either | Move parsing to processes |
| Need diff/commit/rollback | NAPALM or Ansible | SSH libraries don't provide it |

---

## 1.3 — Git in CI/CD workflows

Git is the source-of-truth backbone for CI/CD automation development. Key concepts:
- **Branching strategy** (feature branches, GitFlow, trunk-based), **merge/rebase**, **conflict resolution**.
- **CI/CD pipelines:** lint → test → build → deploy, triggered on push/PR.
- Common tools: GitHub Actions, GitLab CI, Jenkins. Secrets via CI secret stores (not hardcoded).
- Conventional commits, semantic versioning, tagging releases.

Sources:
- Pro Git (free book): https://git-scm.com/book/en/v2
- GitHub Actions docs: https://docs.github.com/en/actions
- GitLab CI: https://docs.gitlab.com/ee/ci/

---

## 1.5 — Diagnosing network automation issues

Common failure classes: long-running tasks, authentication/authorization problems, connection limits
(VTY/AAA), control-plane vs data-plane impact. Diagnose with device logs, assurance data, and CLI/API
state. (See course for worked examples.)

---

## 1.6 — AI / agentic automation design

Design solutions that leverage AI for agentic capabilities, conversational interfaces, and/or data
processing. Relevant: MCP servers (topic 2.4) expose tools to LLMs; agentic workflows combine LLM
reasoning with network-API/tool calls. See Domain 2.0 topic 2.4 for the MCP server implementation.