# Domain 1.0 — Software Design, Development & Deployment (20%)

Compare and choose automation solutions, manage them through a Git CI/CD workflow, troubleshoot pipelines and automation failures, and design AI/agentic solutions.

> **Shared scenario:** Acme Corp operates a multivendor IP transport network for a service-provider division, plus a campus ACI fabric and a fleet of IOS-XE access switches. A CTO email, chat transcripts, and compliance requirements evolve question-by-question. Several answer options will look plausible — resolve them by combining the scenario with the business and technical requirements, not by recall.

---

## Topic 1.1 — Compare, Evaluate & Recommend a network automation solution

Mental model: every requirement verb points at one layer of the stack — platform/controller, orchestration, abstraction, or connection. Choose the layer first, then let business constraints (licensing, air-gap, fleet size, team skills) break ties between the tools inside that layer.

The selection skill of Domain 1: the exam hands you business and technical requirements — a CTO email, chat transcript, compliance memo — and asks you to compare, evaluate, and recommend the right automation solution(s). You must know what the Cisco solutions (Crosswork, Network as Code, RADKit, pyATS — 1.1.a), the IaC tools (Ansible Automation Platform, HashiCorp Terraform, OpenTofu — 1.1.b), and the Python frameworks (Nornir, Netmiko, Scrapli — 1.1.c) are each good at, and justify picks against business constraints (budget, air-gap, vendor mix, fleet size).

*Why it matters:* Module 1 spans all four item types here — single-choice, multiple-answer, drag-and-drop ordering, matrix tables (D1-Q1..Q5). Options look plausible (NSO is the v1.1 distractor, replaced by NaC in v1.2) — answer from requirements, not recall.

### Key concepts

- **Cisco Crosswork Network Controller (CNC)** — SDN controller for service-provider IP transport: intent-based L2/L3VPN provisioning, SR policy provisioning, optimization, health monitoring, and workflow automation toward closed-loop operations — a single pane of glass. Pick it when requirements demand intent-based VPN services, remediation, and AI insights across IP/optical/microwave layers. *(tool: Crosswork)*
- **Crosswork companion products** — Hierarchical Controller (HCO) unifies multilayer/multivendor infrastructure (IP, optical, microwave) via Routed Optical Networking; Planning does AI-enabled capacity planning; Health Insights + Change Automation matches alarms to remediation tasks and embedded Ansible playbooks — together answering the 'single pane of glass across layers' requirement. *(tool: Crosswork)*
- **Cisco Network as Code (NaC)** — An architecture (netascode.cisco.com) applying IaC principles to network management: structured templates, data-model instances, and validation instead of hand-edited CLI. NaC ACI (exam version 1.2.0) and NaC Catalyst SD-WAN (1.4.0) are the v1.2 approach — the v1.2 EXAM swapped Cisco NSO out for NaC as the tested IaC toolset for these platforms (NSO itself remains a Crosswork product; the swap is exam-scope, not a product sunset). *(tool: NaC)*
- **nac-validate** — The NaC validation tool: syntactic rules (does the template parse against the model) and semantic rules (do references/values resolve) checked before deploy. The standard validation gate for NaC repositories. *(tool: NaC)*
- **Cisco RADKit** — Remote Automation Development Kit: a lightweight service providing controlled, audited, fully authorized device access with certificate-based authentication. Its client runs in air-gapped environments; it integrates with the cisco.radkit Ansible collection and Genie parsing. *(tool: RADKit)*
- **pyATS & Genie** — pyATS is a test-automation framework (Easypy, testbed files, AEtest jobs); Genie converts unstructured CLI output into structured data. Choose it for testing/verifying network health or CLI→structured-data parsing — not provisioning. *(tool: pyATS)*
- **Ansible Automation Platform** — Agentless automation/IaC platform: no daemons on targets, roles/playbooks drive configuration, connection plugins (network_cli, httpapi, netconf) reach devices. Best for agentless orchestration with reviewable, Git-versioned content. *(tool: AAP)*
- **HashiCorp Terraform / OpenTofu** — Declarative IaC with stateful resource management, resource graphs, and providers; plan shows the diff before apply. OpenTofu is the open-source Linux Foundation fork with identical HCL — pick it when licensing/open governance is a business factor. *(tool: Terraform/OpenTofu)*
- **Python frameworks: Nornir, Netmiko, Scrapli (+NAPALM)** — Nornir orchestrates — inventory filtering plus concurrent tasks, delegating connections to plugins. Netmiko is the simplest synchronous connection library with the widest vendor support. Scrapli (v2+) adds sync+async, transports (ssh2, telnet, and system OpenSSH (named bin in current Scrapli, system in legacy naming)), and NETCONF. NAPALM is the abstraction layer for diff/commit/rollback. *(tool: Nornir/Netmiko/Scrapli)*
- **asyncio, YAML and HCL in 60 seconds** — asyncio: async def + await + Semaphore/gather interleave many device waits in one process. YAML: indentation is structure; {{ item }} is Jinja templating in Ansible loops. HCL: Terraform blocks (resource/type/name) with references like aws_vpc.lab.id building a dependency graph.

### Installation & setup — pyATS

1. **Install pyATS (pip)**

```bash
python3 -m pip install pyats
```

*PyPI quick start. Use `pip install pyats[full]` for the full bundle including Genie parsers (open-source docs recommendation).*

2. **Verify**

```bash
python3 -c "import pyats; print('pyATS OK')"
```

*pyATS ships Easypy, testbed handling, and the Genie API under one top-level package.*


### Installation & setup — Nornir

1. **Install Nornir + a connection plugin (pip)**

```bash
python3 -m pip install nornir nornir-netbox nornir_utils nornir_netmiko
```

*Nornir delegates connections to plugins: swap nornir_netmiko for nornir-scrapli or nornir-napalm as the job requires. Inventory plugins (nornir_netbox, nornir-nautobot) read NetBox/Nautobot.*

2. **Verify**

```bash
python3 -c "import nornir, nornir_netmiko; print('nornir + plugin OK')"
```

*Plugin discovery happens automatically when InitNornir() loads config.yaml.*


### Installation & setup — Netmiko

1. **Install Netmiko (pip)**

```bash
python3 -m pip install netmiko
```

*Built on Paramiko; synchronous. Add `pip install ntc-templates` to enable use_textfsm=True parsing.*

2. **Verify**

```bash
python3 -c "import netmiko; print('netmiko OK')"
```

*netmiko.readthedocs.io documents ConnectHandler, send_command, and send_config_set.*


### Installation & setup — Scrapli

1. **Install Scrapli (pip)**

```bash
python3 -m pip install "scrapli==2025.1.30"  # pinned: core-driver API below (2026.x changed it)
```

*v2 core is libscrapli; sync + async APIs. `pip install scrapli-community` adds extra platform drivers; scrapli-netconf adds NETCONF. Course snippets target the pinned 2025.1.30 core-driver API; verify the version in the exam environment.*

2. **Verify**

```bash
python3 -c "import scrapli; print('scrapli OK')"
```

*scrapli.readthedocs.io covers drivers, transports, and the async API.*


### Installation & setup — HashiCorp Terraform

1. **Add the HashiCorp apt repository (Ubuntu/Debian)**

```bash
wget -O - https://apt.releases.hashicorp.com/gpg | sudo gpg --dearmor -o /usr/share/keyrings/hashicorp-archive-keyring.gpg
echo "deb [arch=$(dpkg --print-architecture) signed-by=/usr/share/keyrings/hashicorp-archive-keyring.gpg] https://apt.releases.hashicorp.com $(grep -oP '(?<=UBUNTU_CODENAME=).*' /etc/os-release || lsb_release -cs) main" | sudo tee /etc/apt/sources.list.d/hashicorp.list
```

*Official Linux install instructions (developer.hashicorp.com/terraform/install). macOS: brew tap hashicorp/tap && brew install hashicorp/tap/terraform.*

2. **Install Terraform**

```bash
sudo apt update && sudo apt install terraform
```

*Or download verified binaries from releases.hashicorp.com with published checksums.*

3. **Verify**

```bash
terraform --version
```

*Then `terraform init` inside a config directory to download providers.*


### Installation & setup — OpenTofu

1. **Run the official installer script (Debian/Ubuntu)**

```bash
curl --proto '=https' --tlsv1.2 -fsSL https://get.opentofu.org/install-opentofu.sh -o install-opentofu.sh
chmod +x install-opentofu.sh
# inspect the downloaded script, then:
./install-opentofu.sh --install-method deb
rm -f install-opentofu.sh
```

*Official installer (opentofu.org/docs/intro/install/deb/); step-by-step repository setup is documented on the same page.*

2. **Verify**

```bash
tofu --version
```

*The binary is named `tofu`; HCL syntax is identical to HashiCorp Terraform.*


### How selection works: match requirements to the layer that satisfies them

A recommendation is correct only when each requirement maps to the solution that satisfies it. Network automation stacks in four layers — orchestration (which devices, how many at once), abstraction (vendor-independent operations), connection (how to reach one device), target (what the device accepts) — and platform products sit above them, solving business-level problems.
- Orchestration — inventory filtering and concurrent tasks: Nornir.
- Abstraction — vendor-independent getters/config with commit semantics: NAPALM (or Ansible).
- Connection — one device's CLI/NETCONF session: Netmiko (sync, widest support) or Scrapli (sync+async, transports).
- Platform — intent-based SP services (Crosswork), ACI/SD-WAN as code (NaC), audited access (RADKit), testing/parsing (pyATS).
Business factors break ties between technically plausible options: budget and licensing (OpenTofu vs Terraform), air-gap/audit-sensitive access (RADKit), vendor mix, fleet size and cadence (sync ad hoc vs async scheduled), team skills (YAML vs Python).
> **Tip:** Read the requirement's verbs first: 'provision services' → platform/controller; 'config as code' → IaC; 'connect and collect' → connection libraries; 'test and verify' → pyATS.

### 1.1.a — Cisco solutions in practice

Each Cisco solution answers a different question: Crosswork — 'how do we run intent-based SP services?'; NaC — 'how do we make ACI/SD-WAN config code?'; RADKit — 'how do we get controlled, audited access?'; pyATS — 'how do we test and parse?'. The Acme CTO email (intent-based VPN provisioning, closed-loop remediation, AI insights, single pane of glass) is Crosswork territory; the campus 'ACI config as code' request is NaC territory.
*NaC validation gate for the campus ACI repo* (bash)

```bash
# Validate NaC ACI data-model changes before deploy (syntactic + semantic rules).
# nac-validate takes POSITIONAL paths (files or directories, searched recursively);
# -s takes a schema FILE (strict is the default; --non-strict relaxes it).
pip install nac-validate   # also installed in Domain 2.9
nac-validate ./nac/aci/data || exit 1   # non-zero exit fails the pipeline
```
*pyATS testbed file — what 'test automation' concretely looks like* (yaml)

```yaml
# testbed.yml — connects the campus fleet for AEtest jobs (Domain 3.3 drills this)
testbed:
  name: acme-campus
  credentials:               # %ENV{...} markup substitutes env vars at load time
    default:
      username: "%ENV{LAB_USER}"
      password: "%ENV{LAB_PASS}"
devices:
  sw-core-01:
    os: iosxe
    type: switch
    alias: core1
    connections:
      cli:
        protocol: ssh
        ip: 10.0.1.1   # REQUIRED: UniCon needs an address to connect to
        port: 22
```
RADKit answers whenever the scenario adds 'controlled, audited, fully authorized access', 'certificate-based authentication', or 'air-gapped environment'; its Genie integration converts CLI output to structured data.

### 1.1.b — Infrastructure as Code in practice

Ansible Automation Platform is agentless: roles/playbooks reach devices through connection plugins, all reviewable text in Git. Terraform/OpenTofu are declarative: describe resources in HCL, the tool builds a resource graph, keeps state, and plans the diff before apply. OpenTofu is the same language with open governance.
*Ansible: agentless baseline driven by group vars* (yaml)

```yaml
# campus-baseline.yml — no agents on the IOS-XE fleet, driven by source-of-truth vars
- name: Apply campus baseline to IOS-XE fleet
  hosts: campus_switches
  gather_facts: false
  tasks:
    - name: Configure NTP servers from group_vars
      cisco.ios.ios_config:
        lines:
          - "ntp server {{ item }}"
      loop: "{{ ntp_servers }}"

    - name: Configure logging hosts from group_vars
      cisco.ios.ios_config:
        lines:
          - "logging {{ item }}"
      loop: "{{ logging_servers }}"
```
*Terraform/OpenTofu: declarative resources with pinned providers* (hcl)

```hcl
# main.tf — mostly portable .tf syntax in both (diverged since the 1.5 fork: .tofu override files, state encryption, provider for_each)
terraform {
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"   # pinned: defends against schema drift (topic 1.4)
    }
  }
}

resource "aws_vpc" "automation_lab" {
  cidr_block = "10.20.0.0/16"
  tags      = { Project = "acme-automation" }
}

output "lab_subnet" {
  value = aws_vpc.automation_lab.id
}
```

### 1.1.c — Python frameworks in practice

The trio composes rather than competes: Nornir loads and filters the inventory and schedules tasks; a plugin (nornir_netmiko, nornir_napalm, nornir_scrapli) supplies connections. Netmiko handles prompt detection, paging, enable mode, and platform quirks; Scrapli adds sync+async, transports, and NETCONF — which is why it wins scheduled fan-out over large fleets.
*Nornir config: runner concurrency + NetBox-backed inventory* (yaml)

```yaml
# config.yaml — threaded runner (GLOBAL pool size) + NetBox-backed inventory.
# Per-device VTY use is 1 session per target from this job; the pool caps how
# many devices are contacted at once (see 1.5 for VTY/AAA limits).
runner:
  plugin: threaded
  options:
    num_workers: 50
inventory:
  plugin: NetBoxInventory2   # nornir_netbox plugin name (pip: nornir-netbox)
  options:
    nb_url: "%ENV{NETBOX_URL}"
    nb_token: "%ENV{NETBOX_TOKEN}"
    filter_parameters:
      platform: cisco_iosxe
      role: switch
```
*Nornir orchestrates; nornir_netmiko connects* (python)

```python
# collect.py — inventory filtering + concurrent fan-out
from nornir import InitNornir
from nornir_netmiko.tasks import netmiko_send_command
from nornir_utils.plugins.functions import print_result

nr = InitNornir(config_file="config.yaml")
campus = nr.filter(platform="cisco_iosxe")   # filter the source-of-truth inventory
result = campus.run(task=netmiko_send_command, command="show version")
print_result(result)                          # per-host result objects
```
*Scrapli async fan-out, capped for safety* (python)

```python
# scrapli_async.py — cheap concurrency for a scheduled 800-device collection
# Pinned API: scrapli==2025.1.30 core drivers (2026.x changed the API — check
# `pip show scrapli` in the exam environment before copying snippets).
import asyncio
import os

from scrapli.driver.core import AsyncIOSXEDriver

sem = asyncio.Semaphore(50)   # GLOBAL in-flight cap; 1 session per host (1.5)

async def collect(host: str) -> tuple[str, str]:
    async with sem:
        async with AsyncIOSXEDriver(
            host=host, transport="asyncssh",
            auth_username=os.environ["LAB_USER"],
            auth_password=os.environ["LAB_PASS"],
            auth_strict_key=False,  # lab shortcut: skips SSH host-key checks (MITM risk in prod)
        ) as conn:
            return host, (await conn.send_command("show version")).result

async def main() -> None:
    hosts = [f"10.0.{i // 256}.{i % 256}" for i in range(1, 801)]
    results = await asyncio.gather(*(collect(h) for h in hosts), return_exceptions=True)
    ok = [r for r in results if isinstance(r, tuple)]
    print(f"{len(ok)}/{len(hosts)} hosts collected")

asyncio.run(main())
```

### Comparison table & decision workflow

**Solution selection cheat sheet — category, best-when, limitations**

| Solution | Category | Best when | Limitations |
|---|---|---|---|
| Cisco Crosswork | SP orchestration / assurance | Intent-based VPN services, closed-loop remediation, AI insights | Platform-weight; overkill for campus scripting |
| Cisco Network as Code | IaC for ACI / SD-WAN | ACI/SD-WAN config as code with templates + validation | Scoped to those platforms; NSO (v1.1) replaced in v1.2 |
| Cisco RADKit | Secure remote device access | Controlled, audited access; air-gap; certificate auth | Access layer — not orchestration/config management |
| pyATS / Genie | Test automation + CLI→structured data | Verify health; parse CLI into models | Test-oriented — doesn't manage configuration |
| Ansible Automation Platform | Agentless IaC / orchestration | Roles/playbooks + connection plugins; Git workflow | YAML-driven; scale-out needs tuning |
| Terraform / OpenTofu | Declarative IaC | Stateful resources, graphs, plan-before-apply | State must be managed; provider support varies |
| Nornir | Python orchestration | Inventory filtering + concurrent tasks | Delegates connections — not a connection library |
| Netmiko | Connection (sync, wide vendor support) | Small/ad-hoc fleets (<50), unusual vendors | Sync only; raw text — parsing is your problem |
| Scrapli | Connection (sync+async, transports) | Scheduled fan-out (>500), OpenSSH config, NETCONF+CLI | Fewer built-in drivers than Netmiko |
| NAPALM | Abstraction (getters + config methods) | Diff/commit/rollback across vendors | Synchronous; limited platform coverage |
1. Match requirement verbs to business constraints (budget, air-gap, vendor mix, fleet size) to pick the family.
2. Scope the job: fleet size and cadence — ad hoc under ~50 devices vs scheduled over ~500.
3. Decide concurrency and transport: sync vs async; system OpenSSH (ProxyJump/ssh config) vs ssh2 vs telnet.
4. Check whether diff/commit/rollback is needed — for IOS-XE CLI immediate mode, SSH libraries provide no candidate commit semantics (platform-dependent: Netmiko Junos/IOS-XR drivers and Scrapli NETCONF do expose commit), so reach for NAPALM or Ansible.
5. Choose the library: Nornir to orchestrate, Netmiko for small/ad-hoc work, Scrapli async for large fan-out (semaphore-capped).
Acme Corp follows this workflow: service-provider email → Crosswork; campus ACI request → NaC with nac-validate; nightly collection across ~800 IOS-XE switches → Nornir orchestration with Scrapli async connections.

### Pitfalls & exam tips

- Recommending Cisco NSO for ACI/SD-WAN — the v1.1 approach; v1.2 replaced it with NaC.
- Picking a connection library for orchestration: Nornir schedules tasks but delegates connections.
- Assuming Netmiko/Scrapli provide commit semantics: diff/commit/rollback means NAPALM or Ansible.
- Ignoring business constraints: air-gap + audit → RADKit; open governance → OpenTofu; unusual vendors → Netmiko.
- Recommending pyATS for provisioning or Terraform for ad-hoc CLI collection — wrong question.
> **Warning:** Classic distractors are correct tools from the wrong layer or wrong exam version (NSO, hand-edited CLI templates). Answer from the requirement's verbs + business constraints, not familiarity.
<details>
<summary>Worked example — matrix row: 'run across 800 devices on a schedule with cheap concurrency'</summary>

Scenario → Reasoning → Answer. Scheduled collection over ~800 devices needing cheap concurrency.

1. Scale + cadence rule out sync libraries: Netmiko is synchronous (thread-per-host is expensive at 800).
2. Scrapli async gives cheap concurrency on one event loop — cap sessions with a semaphore (topic 1.5).
3. Nornir orchestrates the job and delegates to nornir_scrapli — both boxes tick.
4. NAPALM lacks cheap async at scale.

Answer: Scrapli async for connections, Nornir orchestrating — not Netmiko, not NAPALM.

</details>
<details>
<summary>Worked example — multiple-answer: 'campus team wants ACI fabric config treated as code' (select two)</summary>

Scenario → Reasoning → Answer. NaC applies IaC principles; NaC ACI is the ACI IaC solution; nac-validate provides syntactic/semantic validation — both correct.

NSO is wrong (v1.1 approach, replaced in v1.2); Netmiko send_config_set is wrong (raw CLI, not templated validated IaC).

Answer: NaC for ACI + nac-validate validation.

</details>

### Key takeaways

- Match requirement verbs to the architectural layer first (Crosswork for SP intent services, NaC for ACI/SD-WAN IaC, RADKit for audited air-gapped access, pyATS for verification, NAPALM/Ansible when diff/commit/rollback is required).
- v1.2 replaced Cisco NSO with Network as Code for ACI and Catalyst SD-WAN — NSO answers are legacy traps.
- Nornir orchestrates and delegates connections to plugins; Netmiko is sync SSH, Scrapli adds async fan-out — for IOS-XE CLI none of them provides candidate diff/commit/rollback by itself (platform-dependent: JunOS/XR/NETCONF drivers can commit).
- OpenTofu (MPL 2.0) vs HashiCorp Terraform (BSL) is a licensing/governance tie-breaker, not a syntax difference.

### Subtopic breakdown

#### 1.1.a — Cisco solutions: Crosswork, Network as Code (netascode.cisco.com), RADKit, pyATS

Four Cisco products answer four different questions, and the exam hands you the question. Crosswork Network Controller is the SDN controller for service-provider IP transport: intent-based L2/L3VPN and SR policy provisioning, optimization, health monitoring, and closed-loop remediation (Health Insights + Change Automation) toward a single pane of glass. Cisco Network as Code (NaC, netascode.cisco.com) applies IaC principles to ACI and Catalyst SD-WAN: structured templates, data-model instances, and syntactic/semantic validation via nac-validate. RADKit is a lightweight service giving controlled, audited, fully authorized device access with certificate-based authentication — it works in air-gapped environments. pyATS is the test-automation framework (Easypy, testbed files, AEtest jobs); its Genie parsers convert unstructured CLI output into structured data.
Selection follows the requirement's verbs plus the business constraints. 'Provision intent-based VPN services with remediation and AI insights' is Crosswork territory. 'Treat ACI fabric config as code with validation' is NaC territory. 'Controlled, audited access / air-gap / certificate auth' is RADKit. 'Verify health after changes / parse CLI into structured data' is pyATS. NSO is the v1.1 distractor — v1.2 replaced it with NaC for ACI and SD-WAN.
*pyATS testbed file — how test automation concretely reaches devices* (yaml)

```yaml
# testbed-sp.yml — declares connectivity for AEtest jobs across two platforms
testbed:
  name: acme-sp
  credentials:               # %ENV{...} markup substitutes env vars at load time
    default:
      username: "%ENV{LAB_USER}"
      password: "%ENV{LAB_PASS}"
devices:
  pe-1:
    os: iosxe
    type: router
    connections:
      cli:
        protocol: ssh
        ip: 10.0.1.1   # REQUIRED: UniCon needs an address to connect to
        port: 22
  pe-2:
    os: nxos
    type: router
    connections:
      cli:
        protocol: ssh
        ip: 10.0.2.2
        port: 22
```
<details>
<summary>Exam tip — worked example: the CTO email asks for intent-based VPN services + closed-loop remediation; the campus team asks for ACI config as code</summary>

Scenario → Reasoning → Answer. The SP requirements (intent-based provisioning, remediation, AI insights, single pane of glass across layers) map to Crosswork: CNC plus Health Insights/Change Automation and companion products (HCO, Planning). The ACI 'config as code' request maps to NaC ACI with the nac-validate gate.

NSO is wrong (v1.1 approach, replaced in v1.2); pyATS is wrong for provisioning (test-oriented); RADKit is wrong for service provisioning (it is an access layer).

</details>

#### 1.1.b — Infrastructure as Code Tools: Ansible Automation Platform, HashiCorp Terraform, OpenTofu

Ansible Automation Platform is agentless automation: no daemons on targets, roles/playbooks drive configuration through connection plugins (network_cli, httpapi, netconf), and everything is reviewable text in Git. HashiCorp Terraform is declarative IaC: you describe resources in HCL, the tool builds a resource graph, keeps state, and shows the diff via plan before apply. OpenTofu is the open-source Linux Foundation fork — identical HCL, community governance.
Business factors break the tie: licensing and open governance requirements point at OpenTofu; team skills decide YAML (Ansible) vs HCL (Terraform/OpenTofu); reviewable Git-versioned content and agentless reach decide Ansible. State management and provider ecosystems are the Terraform/OpenTofu caveats to cite when recommending.
*OpenTofu plan → apply workflow (identical commands under HashiCorp Terraform)* (bash)

```bash
# OpenTofu workflow (swap tofu -> terraform for HashiCorp Terraform)
tofu init                          # download the pinned providers into .terraform/
tofu validate                      # syntax-check the configuration before planning
tofu plan -out plan.tfplan         # dry-run: the resource diff, nothing changes yet
tofu show plan.tfplan              # re-read the saved plan for review
tofu apply plan.tfplan             # execute the reviewed plan only
tofu state list                    # verify: what the state file tracks
tofu output                        # verify: exported values after apply
tofu output -json lab_subnet       # verify: one exported value as structured JSON
rm -f plan.tfplan                  # clean up the saved plan after apply
```
> **Warning:** Recommending NSO for ACI/SD-WAN is the v1.1 answer — v1.2 expects NaC. Recommending a connection library (Netmiko) for IaC is the wrong layer.

#### 1.1.c — Python Frameworks: Nornir, Netmiko, Scrapli

The trio composes rather than competes, because they sit at different layers. Nornir orchestrates: it loads and filters an inventory and runs tasks through a runner (threaded by default), delegating connections to plugins (nornir_netmiko, nornir_scrapli, nornir_napalm). Netmiko is the simplest synchronous connection library — prompt detection, paging disable, enable mode, platform quirks — with the widest vendor support, built on Paramiko. Scrapli (v2+) adds sync and async APIs, three transports (ssh2, telnet, and system OpenSSH (named bin in current Scrapli, system in legacy naming)), and NETCONF alongside CLI.
Decision rules the exam rewards: ad-hoc work under ~50 devices or unusual vendors → Netmiko; scheduled fan-out over ~500 devices needing cheap concurrency → Scrapli async capped by a semaphore; diff/commit/rollback semantics → NAPALM or Ansible (for IOS-XE CLI immediate mode, SSH libraries provide no candidate commit semantics (platform-dependent: Netmiko Junos/IOS-XR drivers and Scrapli NETCONF do expose commit)). Nornir alone never opens connections — pairing it with a plugin is the complete answer.
*Netmiko small-fleet collection — parsing is your problem (TextFSM via ntc-templates)* (python)

```python
# netmiko_collect.py — ad-hoc collection across a small fleet, parsed via TextFSM
import os

from netmiko import ConnectHandler

HOSTS = ["sw-core-01", "sw-core-02"]   # <50 devices: Netmiko's sweet spot

def collect(host: str) -> list[dict]:
    conn = ConnectHandler(device_type="cisco_ios", host=host,
                          username=os.environ["LAB_USER"],
                          password=os.environ["LAB_PASS"],
                          conn_timeout=15)
    try:
        # use_textfsm=True needs ntc-templates installed; otherwise raw text
        return conn.send_command("show ip arp", use_textfsm=True)
    finally:
        conn.disconnect()

for host in HOSTS:
    for row in collect(host):
        print(host, row)
```
> **Warning:** Classic distractor: recommending Nornir alone for a connection job. Nornir schedules tasks but delegates connections — the answer must name the plugin (nornir_netmiko / nornir_scrapli).


### Hands-on lab task (Module 2 style)

> **Task — Benchmark the connection layer before you recommend it:** Acme's platform team is debating Netmiko vs Scrapli async for a nightly collection across ~800 IOS-XE access switches. Build a benchmark that collects 'show version' both ways over a 200-host sample — Netmiko with a thread pool vs Scrapli async capped by a semaphore — print elapsed times; the CI validation gate must pass before the recommendation PR merges.

```python
# bench_connection_layer.py — prove which connection layer wins at scale
import asyncio, os, time
from concurrent.futures import ThreadPoolExecutor

import netmiko

from scrapli.driver.core import AsyncIOSXEDriver

HOSTS = [f"10.0.{i}.1" for i in range(1, 201)]   # nightly lab fleet sample
MAX_CONCURRENT = 50                               # cap in-flight VTY sessions
AUTH = {"username": os.environ["LAB_USER"], "password": os.environ["LAB_PASS"]}

def sync_collect(host: str) -> str:
    conn = netmiko.ConnectHandler(device_type="cisco_ios", host=host, conn_timeout=30, **AUTH)
    try:
        return conn.send_command("show version")
    finally:
        conn.disconnect()

async def async_collect(sem, host: str) -> str:
    async with sem:                               # never exceed MAX_CONCURRENT sessions
        async with AsyncIOSXEDriver(host=host, transport="asyncssh", auth_username=AUTH["username"],
                                auth_password=AUTH["password"], auth_strict_key=False) as conn:
            pass  # AsyncIOSXEDriver connects on __aenter__
            return (await conn.send_command("show version")).result

async def main() -> None:
    sem = asyncio.Semaphore(MAX_CONCURRENT)
    t0 = time.time()
    results = await asyncio.gather(*(async_collect(sem, h) for h in HOSTS))
    print(f"scrapli async: {len(results)} hosts in {time.time() - t0:.1f}s")

if __name__ == "__main__":
    with ThreadPoolExecutor(max_workers=MAX_CONCURRENT) as pool:
        t0 = time.time()
        list(pool.map(sync_collect, HOSTS))
        print(f"netmiko sync:  {len(HOSTS)} hosts in {time.time() - t0:.1f}s")
    asyncio.run(main())
```

*Verification:* Export LAB_USER/LAB_PASS, run python bench_connection_layer.py — both paths complete; the async run finishes faster and in-flight sessions never exceed 50. Confirm with show users on a target (at most MAX_CONCURRENT sessions), then open the recommendation PR and let the CI gate pass.

### Practice questions (scenario-driven)

**D1-Q1.** *(Topic 1.1 · single-choice)* Given the CTO's email (intent-based VPN provisioning, closed-loop remediation, AI insights across IP/optical/microwave, single pane of glass), which solution addresses the service-provider division's needs?

- A. Netmiko
- B. Cisco Crosswork Network Controller
- C. pyATS
- D. Terraform

<details>
<summary>Answer & explanation</summary>
**B.** Cisco Crosswork Network Controller (CNC). CNC is the SDN controller for IP transport networks providing intent-based L2/L3VPN provisioning, optimization, health monitoring, workflow automation, and AI insights toward closed-loop operations, multilayer/multivendor (HCO for optical/microwave). pyATS is for testing, Netmiko is a connection library, Terraform is general IaC.
</details>

**D1-Q2.** *(Topic 1.1 · multiple-answer)* The campus team wants ACI fabric config treated as code. Which statements are correct? (Select two)

- A. Use Cisco Network as Code (NaC) for ACI
- B. nac-validate provides syntactic/semantic validation
- C. Use Netmiko send_config_set for templated IaC
- D. Use Cisco NSO service packages as the primary v1.2 approach

<details>
<summary>Answer & explanation</summary>
**A, B.** NaC applies IaC principles; NaC ACI is the ACI IaC solution with nac-validate for validation. D is wrong — NSO was the v1.1 approach, replaced by NaC in v1.2. C is wrong — Netmiko sends raw CLI, not templated IaC.
</details>

**D1-Q3.** *(Topic 1.1 · drag-and-drop)* Arrange the connection-layer selection workflow in correct order:

```
[ ] Choose Netmiko (small/ad hoc) or Scrapli async (large/scheduled)
[ ] Decide sync vs async and transport (system OpenSSH vs ssh2 vs telnet)
[ ] Estimate fleet size and cadence (ad hoc vs scheduled, <50 vs >500)
[ ] Verify whether diff/commit/rollback is needed
```

<details>
<summary>Answer & explanation</summary>
**Estimate fleet size and cadence (ad hoc vs scheduled, <50 vs >500) → Decide sync vs async and transport (system OpenSSH vs ssh2 vs telnet) → Verify whether diff/commit/rollback is needed → Choose Netmiko (small/ad hoc) or Scrapli async (large/scheduled).** Correct order: Estimate fleet/cadence → Decide sync/async & transport → Verify diff/commit/rollback → Choose Netmiko or Scrapli async. Scope the job first, then concurrency model/transport, then check whether the SSH layer provides what you need (diff/commit/rollback → NAPALM/Ansible), then pick the concrete library. Top-down avoids rework.
</details>

**D1-Q4.** *(Topic 1.1 · matrix)* Tick the correct tool for each requirement row:

| Requirement | NAPALM | Netmiko | Nornir | Scrapli |
|---|---|---|---|---|
| Which CONNECTION LIBRARY runs across 800 devices on a schedule with cheap concurrency? |  |  |  |  |
| Ad hoc script, <50 devices, unusual vendor |  |  |  |  |
| Need diff/commit/rollback |  |  |  |  |
| Need OpenSSH ProxyJump / ssh config inheritance |  |  |  |  |

<details>
<summary>Answer & explanation</summary>
**Which CONNECTION LIBRARY runs across 800 devices on a schedule with cheap concurrency? → Scrapli; Need OpenSSH ProxyJump / ssh config inheritance → Scrapli; Need diff/commit/rollback → NAPALM; Ad hoc script, <50 devices, unusual vendor → Netmiko.** 800-dev scheduled + cheap concurrency → Scrapli async (Nornir can orchestrate it, which delegates connections). OpenSSH ProxyJump/ssh config → Scrapli system transport (runs system OpenSSH). diff/commit/rollback → NAPALM (or Ansible); SSH libraries don't provide commit semantics. Ad hoc <50 devices, unusual vendor → Netmiko (widest built-in platform drivers, simplest).
</details>

**D1-Q5.** *(Topic 1.1 · single-choice)* A customer requires controlled, audited, fully authorized device access that works in an air-gapped environment, using certificate-based authentication. Which solution?

- A. Cisco RADKit
- B. NAPALM
- C. Netmiko
- D. Ansible network_cli

<details>
<summary>Answer & explanation</summary>
**A.** RADKit provides controlled, audited, fully authorized device access via a lightweight service with certificate-based authentication, and its Client runs scripts even in air-gapped environments.
</details>

> **Summary:** Match requirement verbs to the layer that satisfies them, then justify against business constraints. Platforms cover SP orchestration (Crosswork), ACI/SD-WAN IaC (NaC), audited access (RADKit), testing/parsing (pyATS); IaC tools cover config management; Python frameworks cover orchestration (Nornir) and connections (Netmiko, Scrapli).

---

## Topic 1.2 — Modify an existing automation solution (gap analysis, source of truth)

Mental model: write down what the new requirements demand, audit what the current solution actually does, and treat the difference as a prioritized gap list. Every gap closes the same way: move intent into an authoritative, versioned source of truth and put a validation gate in front of deployment.

The exam gives you an existing automation solution plus new business and technical requirements — a compliance memo, a new service, an audit finding — and asks you to reason about how to modify it. The core skills are gap analysis (diff what the solution currently does against what the requirements demand, then enumerate the gaps) and refactoring so changes are driven by a source of truth with a validation gate, rather than by hand-editing production devices.

*Why it matters:* Items 1.2 are single-choice (the correct approach), multiple-answer (which stores qualify as source of truth), and drag-and-drop matching (requirement → gap) — D1-Q6..Q8. Every scenario here plants a tempting wrong answer ('just document the hand-edits'), and Module 2 tasks often ask you to actually perform the refactor.

### Key concepts

- **Gap analysis** — Compare the solution's current capabilities against the newly required capabilities; the difference (required − current) is the gap list. Prioritize gaps by risk/value before implementing, then map each gap to the capability that closes it.
- **Source of truth** — The authoritative, versioned store that drives automation: NetBox/Nautobot (IPAM/CMDB), a Git repo holding automation code and variables, a YANG model, NaC data-model files, or Ansible group_vars. Automation must be driven by the source of truth — not per-device hand edits.
- **Non-sources-of-truth** — Device running-config edited manually, an engineer's local notes file, and chat transcripts are not authoritative or versioned, so none of them can drive changes. If an item asks 'which are valid source-of-truth stores', these are the distractors.
- **Idempotency** — A modification must be repeatable without unintended side effects: running it twice changes nothing the second time. Desired-state tools (Ansible, Terraform/OpenTofu, NaC) provide this naturally; imperative command scripts do not.
- **Desired vs current state** — Declarative automation describes what should be true; the tool reconciles the difference instead of executing a command sequence. Current state is observed from devices (getters, show commands, APIs); desired state lives in the source of truth.
- **Drift** — Hand-edits make devices diverge from the source of truth. Reconciliation — re-applying the source-of-truth definition — restores consistency and surfaces unauthorized changes instead of hiding them.
- **Validation gate** — Every change passes syntactic/semantic validation before deploy: nac-validate for NaC repos, ansible-lint/yamllint for Ansible, terraform plan / tofu plan (dry-run) for IaC. 'Validate before deploy' is itself a capability gap when missing.

### Installation & setup — Git

1. **Install Git (apt)**

```bash
sudo apt update && sudo apt install -y git
```

*Debian/Ubuntu. macOS: brew install git; Windows: Git for Windows installer.*

2. **Configure identity (required before committing)**

```bash
git config --global user.name "Your Name"
git config --global user.email "you@example.com"
```

*Commits and PRs in the CI workflow are attributed to this identity.*

3. **Verify**

```bash
git --version
```

*git-scm.com/book/en/v2 (Pro Git) is the reference for the workflow.*


### Installation & setup — Nornir

1. **Install Nornir + plugins (pip)**

```bash
python3 -m pip install nornir nornir_utils nornir_netmiko
```

*Inventory plugins (nornir_netbox, nornir-nautobot) make NetBox/Nautobot the source of truth for the inventory; connections delegate to nornir_netmiko/nornir-scrapli/nornir-napalm.*

2. **Verify**

```bash
python3 -c "import nornir, nornir_utils, nornir_netmiko; print('nornir stack OK')"
```

*config.yaml selects the inventory plugin and runner concurrency.*

3. **Install NetBox inventory plugin + requests**

```bash
pip install nornir-netbox requests
```


### Installation & setup — NAPALM

1. **Install NAPALM (pip)**

```bash
python3 -m pip install napalm
```

*Bundles the core drivers (IOS, IOS-XR, NX-OS, EOS, JunOS). Provides getters plus diff/commit/rollback config methods.*

2. **Verify**

```bash
python3 -c "import napalm; print('napalm OK')"
```

*napalm.readthedocs.io/installation documents the driver set and API.*


### Installation & setup — Ansible (+ ansible-lint)

1. **Install Ansible and ansible-lint (pip)**

```bash
python3 -m pip install --user ansible ansible-lint
```

*Agentless platform; ansible-lint is the validation gate for Ansible content. Add collections (cisco.ios) via ansible-galaxy for device modules.*

2. **Verify**

```bash
ansible --version && ansible-lint --version
```

*Both binaries must respond for the lint/dry-run gates to run in CI.*

3. **Install the cisco.ios collection (every ios_config snippet needs it)**

```bash
ansible-galaxy collection install cisco.ios
ansible-galaxy collection list | grep cisco.ios
```


### How gap analysis works

Gap analysis is a diff, not a brainstorm. You inventory what the existing solution actually does (which devices it covers, how changes are made, what validation exists), enumerate the new business and technical requirements from the scenario documents, and subtract. Each line of the difference is a gap; each gap maps to a capability you must add — and the scenario always hints which capability is missing by phrasing the requirement ('consistently', 'validated', 'repeatable').
1. Inventory the current solution's capabilities (coverage, change path, validation, repeatability).
2. Enumerate the new business + technical requirements from emails/memos.
3. Diff: required − current = the gap list.
4. Prioritize gaps by risk and value.
5. Identify the source of truth that should drive each change.
6. Implement changes through the source of truth — never hand-edits.
7. Validate (nac-validate / lint / dry-run) before deploy.
**Requirement → gap → capability that closes it**

| Requirement | Gap it exposes | Capability to add |
|---|---|---|
| "Changes must be consistent" | No source of truth drives config (hand-edits) | SOT-driven templated changes (NetBox/Git vars) |
| "Validate before deploy" | No validation gate in the pipeline | lint/validate/dry-run stage before deploy |
| "Changes must be repeatable" | Solution is not idempotent | Desired-state tool with idempotent tasks |

### Choosing and wiring the source of truth

A valid source of truth is authoritative, versioned, and machine-readable. NetBox/Nautobot and a Git repo of automation code + variables qualify; local notes and hand-edited running-config do not. In practice you wire the SOT into the solution's input layer — for Nornir that means replacing a static inventory with a NetBox plugin whose filters express intent; for Ansible, inventory and group_vars committed in the repo; for NaC, data-model files in the repo validated by nac-validate.
*Before/after: static inventory vs NetBox-driven inventory* (yaml)

```yaml
# BEFORE — hand-maintained static list (drifts from reality, not a source of truth).
# SimpleInventory reads FILES (host_file/group_file/defaults_file); there is no
# inline hosts: option — point it at a real hosts.yaml you version in Git.
inventory:
  plugin: SimpleInventory
  options:
    host_file: inventory/hosts.yaml

# AFTER — NetBox is the source of truth; filters express intent
inventory:
  plugin: NetBoxInventory2   # pip: nornir-netbox
  options:
    nb_url: "%ENV{NETBOX_URL}"
    nb_token: "%ENV{NETBOX_TOKEN}"
    filter_parameters:
      platform: cisco_iosxe
      role: switch
```
Acme Corp's compliance requirement ('every change must be driven consistently from an authoritative store and validated before deploy') is exactly this refactor: the solution's inputs move from hand-maintained lists to NetBox/Git, and a validation gate is added.

### Implementing the fix: idempotent + validated changes

With the SOT wired in, the change itself must be idempotent and gated. An Ansible task that renders configuration from variables is repeatable by construction; a dry-run (--check --diff) shows the intent without touching devices; only after review does the apply run. Re-running the playbook later reconciles drift instead of duplicating work.
*Idempotent change driven by source-of-truth variables* (yaml)

```yaml
# change-ntp.yml — safe to re-run: identical lines produce no change
- name: Reconcile campus NTP from the source of truth
  hosts: campus_switches
  gather_facts: false
  tasks:
    - name: Configure NTP servers defined in group_vars (from NetBox/repo)
      cisco.ios.ios_config:
        lines:
          - "ntp server {{ item }}"
        parents: []
      loop: "{{ ntp_servers }}"
```
*Validation gate before merge/apply* (bash)

```bash
ansible-lint change-ntp.yml                                  # syntactic + best-practice lint
ansible-playbook -i inventory/hosts.yml change-ntp.yml --check --diff   # dry-run: intent only
ansible-playbook -i inventory/hosts.yml change-ntp.yml       # apply — only after review
```

### Pitfalls & troubleshooting

- Treating device running-config as the source of truth — it is the thing being reconciled, not the authority.
- Choosing 'document the hand-edits' over refactoring: documentation records drift, it doesn't remove it.
- Swapping connection libraries (Netmiko → NAPALM) without addressing the source-of-truth gap — the requirement is about where config comes from, not how sessions open.
- Non-idempotent changes: imperative scripts re-run with side effects (duplicate config lines, repeated commits).
- Validating after deploy instead of gating: the gate must run before apply, in CI.
> **Warning:** When the requirement says 'consistent + validated + repeatable', the correct approach is refactoring toward a versioned source of truth with a validation gate — never more documentation, more per-device scripts, or a different SSH library.

### Exam tips

- Match the requirement → gap → capability triple: each adjective in the requirement ('consistent', 'validated', 'repeatable') names a specific gap.
- Source-of-truth multiple-answer items: NetBox/Nautobot and Git repos qualify; local notes and hand-edited running-config never do.
- The scenario's proposed shortcut is almost always the wrong answer — read what the compliance requirement actually demands.
<details>
<summary>Worked example — single-choice: compliance demands SOT-driven, validated changes; an engineer proposes documenting hand-edits</summary>

Scenario → Reasoning → Answer. The requirements are consistency (one authoritative definition), validation (a gate before deploy), and repeatability (idempotent changes).

'Keep hand-editing but document it' records drift instead of removing it — tempting but wrong. 'Replace Netmiko with NAPALM' changes the connection layer, which was never the gap. 'Add more Python scripts per device' multiplies hand-edits.

Answer: refactor so the solution is driven by a source of truth (NetBox/Git vars), with validation before deploy.

</details>
<details>
<summary>Worked example — drag-and-drop: match each requirement to the gap it exposes</summary>

"Changes must be consistent" → no source of truth drives config. "Validate before deploy" → the pipeline has no validation gate. "Repeatable changes" → the solution is not idempotent.

Gap analysis enumerates these, then you close each gap through the source of truth — that ordering is what the matching item tests.

</details>

### Key takeaways

- Gap analysis is literally required minus current, prioritized by risk; each gap maps to a concrete capability fix.
- For automation-driving purposes, valid sources of truth are versioned and machine-readable (NetBox/Nautobot, Git-held vars, YANG/NaC data instances); running-config, spreadsheets, and chat logs cannot drive automation.
- Close gaps with idempotent resource modules and a pre-deploy validation gate (lint, dry-run diff, nac-validate, plan) — never by documenting manual edits.
- Branch, review, and merge before applying (the 1.3 workflow); applying from an uncommitted main checkout skips every gate.

### Subtopic breakdown

#### Gap analysis method

Gap analysis is a diff, not a brainstorm. You inventory what the existing solution actually does — which devices it covers, how changes reach them, what validation exists, whether changes are repeatable — then enumerate the new business and technical requirements from the scenario documents (compliance memo, CTO email, audit finding), and subtract. Each line of the difference is a gap; each gap maps to a concrete capability you must add. Prioritize gaps by risk and value before implementing.
The scenario hints which capability is missing by phrasing the requirement: 'changes must be consistent' exposes the absence of a source of truth; 'validate before deploy' exposes the absence of a validation gate; 'repeatable changes' exposes non-idempotency. Match requirement → gap → capability as a triple — that ordering is exactly what the drag-and-drop items test.
*Inventory the current solution before the diff — evidence, not guesses* (bash)

```bash
#!/usr/bin/env bash
# gap-inventory.sh — evidence gathering before the diff (required - current = gaps)
set -euo pipefail
for pattern in "ios_config" "send_command" "template" "validate" "lint"; do
  echo "== $pattern =="
  grep -rn "$pattern" playbooks/ roles/ scripts/ || echo "  (not found)"
done
ansible-playbook -i inventory/hosts.yml site.yml --check --list-hosts   # coverage
git log --oneline -10                                                  # change history
git status --short                                                     # uncommitted hand-edits?
```
<details>
<summary>Exam tip — worked example: compliance memo demands validated, consistent changes; current solution has no gate</summary>

Scenario → Reasoning → Answer. Current capabilities: ad-hoc command scripts, no lint/validate stage, hand-maintained lists. New requirements: consistency + validation + repeatability. Diff yields three gaps: no source of truth, no validation gate, non-idempotent changes.

Capabilities to add: SOT-driven templated changes (NetBox/Git vars), a lint/dry-run validation gate in CI, and a desired-state tool with idempotent tasks.

</details>

#### Source-of-truth selection

A valid source of truth is authoritative, versioned, and machine-readable. NetBox/Nautobot (IPAM/CMDB), a Git repo holding automation code and variables, a YANG model, NaC data-model files, and Ansible group_vars all qualify. Non-sources-of-truth — the classic distractors — are the device running-config edited by hand, an engineer's local notes file, and chat transcripts: none is authoritative or versioned, so none can drive changes.
In practice you wire the SOT into the solution's input layer: for Nornir, replace a static inventory with a NetBox plugin whose filters express intent; for Ansible, inventory and group_vars committed in the repo; for NaC, data-model files in the repo validated by nac-validate. Automation must be driven by the source of truth — never by per-device hand edits.
*Read the authoritative device list from NetBox instead of hand-maintained lists* (python)

```python
# netbox_inventory.py — the source of truth drives the automation
import os

import requests

BASE = os.environ.get("NETBOX_URL", "https://netbox.lab.example")
HEADERS = {"Authorization": f"Token {os.environ['NETBOX_TOKEN']}"}

def fetch_switches(platform: str = "cisco_iosxe") -> list[dict]:
    # NetBox paginates: follow `next` until exhausted, or the fleet is truncated
    # to page 1. (2.2 teaches the limit/offset variant of the same pattern.)
    url = f"{BASE}/api/dcim/devices/"
    params = {"platform": platform, "role": "switch"}
    devices: list[dict] = []
    while url:
        resp = requests.get(url, headers=HEADERS, params=params, timeout=10)
        resp.raise_for_status()
        body = resp.json()
        devices.extend(body["results"])
        url = body.get("next")  # absolute next-page URL (params already baked in)
        params = {}
    return devices

for device in fetch_switches():
    print(device["name"], device["primary_ip4"] and device["primary_ip4"]["display"])
```
> **Warning:** Multiple-answer items: NetBox/Nautobot and Git repos qualify as source-of-truth stores; running-config, local notes, and chat transcripts never do.

#### Idempotency, drift and validation gates

Idempotency means a modification is repeatable without unintended side effects: running it twice changes nothing the second time. Desired-state tools provide this naturally — Ansible tasks, Terraform/OpenTofu resources, NaC templates reconcile toward the definition. Imperative command scripts do not: they re-run with side effects (duplicate config lines, repeated commits).
Hand-edits make devices drift from the source of truth; reconciliation — re-applying the definition — restores consistency and surfaces unauthorized changes instead of hiding them. Every change must pass a validation gate before deploy: nac-validate for NaC repos, ansible-lint/yamllint for Ansible, terraform plan / tofu plan for IaC. A missing gate is itself a capability gap when the requirement says 'validated'.
*NAPALM diff → commit: idempotent config change with review before commit* (python)

```python
# napalm_change.py — desired-state change with diff review and commit semantics
import os

from napalm import get_network_driver

driver = get_network_driver("ios")
device = driver("sw-core-01", os.environ["LAB_USER"], os.environ["LAB_PASS"])
device.open()
try:
    device.load_merge_candidate(config="ntp server 10.0.254.10")
    diff = device.compare_config()          # review the intent before committing
    if diff:
        device.commit_config()
    else:
        device.discard_config()              # nothing to do — idempotent outcome
    print(device.compare_config() or "no diff after commit")
finally:
    device.close()
```
> **Warning:** Re-running must change nothing the second time. A change that appends duplicate lines or repeats commits is not idempotent — and 'document the hand-edits' records drift instead of removing it.


### Hands-on lab task (Module 2 style)

> **Task — Move the campus baseline change into a versioned source of truth:** Acme's compliance team requires that all campus NTP changes be driven consistently from an authoritative, versioned store and validated before deploy. Refactor the ad-hoc command list into an Ansible project whose inventory and desired-state variables live in the Git repo: create the inventory and group vars, write the idempotent playbook, run the lint + dry-run gate, apply, and commit the change on a feature branch.

```bash
# 1) Versioned source of truth #1: inventory
mkdir -p inventory group_vars/campus_switches
cat > inventory/hosts.yml <<'EOF'
campus_switches:
  hosts:
    sw-core-01:
      ansible_host: 10.0.1.1
    sw-core-02:
      ansible_host: 10.0.1.2
    sw-leaf-11:
      ansible_host: 10.0.2.11
EOF
# 2) Versioned source of truth #2: desired-state variables
cat > group_vars/campus_switches/ntp.yml <<'EOF'
ntp_servers:
  - 10.0.254.10
  - 10.0.254.11
EOF
# 3) The idempotent change, driven by the vars
cat > change-ntp.yml <<'EOF'
- name: Reconcile campus NTP from group vars
  hosts: campus_switches
  gather_facts: false
  tasks:
    - name: Configure NTP servers from source-of-truth vars
      cisco.ios.ios_config:
        lines:
          - "ntp server {{ item }}"
        parents: []
      loop: "{{ ntp_servers }}"
EOF
# 4) Validation gate before anything touches devices
ansible-lint change-ntp.yml
ansible-playbook -i inventory/hosts.yml change-ntp.yml --check --diff
# 5) Branch FIRST (1.3 workflow), commit for review, merge — THEN apply from main
git switch -c feat/ntp-source-of-truth
git add inventory/ group_vars/ change-ntp.yml
git commit -m "feat(baseline): drive campus NTP from versioned group vars"
# ... PR review + merge to main (1.3 gates) ...
ansible-playbook -i inventory/hosts.yml change-ntp.yml  # post-merge apply
```

*Verification:* ansible-lint exits 0; the --check --diff run prints only the intended NTP lines and changes nothing on the devices; a second apply run reports no further changes (idempotent). Verify history: git log --oneline -1 shows the commit on feat/ntp-source-of-truth, and git status confirms inventory/ and group_vars/ are tracked.

### Practice questions (scenario-driven)

**D1-Q6.** *(Topic 1.2 · single-choice)* A team hand-edits device configs per device; a new compliance requirement says changes must be driven consistently from an authoritative store and validated before deploy. An engineer proposes "just document the hand-edits." Correct approach?

- A. Keep hand-editing but document it
- B. Add more Python scripts per device
- C. Replace Netmiko with NAPALM
- D. Refactor so the solution is driven by a source of truth, with validation before deploy

<details>
<summary>Answer & explanation</summary>
**D.** The solution should be driven by a source of truth rather than hand-edited per device, giving consistency and repeatability. "Document the hand-edits" (A) is the tempting wrong answer; switching SSH libraries (C) doesn't address the gap.
</details>

**D1-Q7.** *(Topic 1.2 · multiple-answer)* Which are valid "source of truth" stores? (Select all that apply)

- A. Each engineer's local notes file
- B. NetBox / Nautobot (IPAM/CMDB)
- C. A Git repo holding the automation code + vars
- D. The running-config on each device, edited manually

<details>
<summary>Answer & explanation</summary>
**B, C.** NetBox/Nautobot and a Git repo (plus YANG model / NaC-Ansible vars) are authoritative, versioned stores. Local notes (A) and manual running-config (D) are not authoritative/versioned sources of truth.
</details>

**D1-Q8.** *(Topic 1.2 · drag-and-drop)* Match each requirement to the gap it exposes:

Options: no source of truth drives config · not idempotent · no validation gate in pipeline

<details>
<summary>Answer & explanation</summary>
**Changes must be consistent → no source of truth drives config; Validate before deploy → no validation gate in pipeline; Repeatable changes → not idempotent.** "Changes consistent" → no source of truth drives config (hand-edits). "Validate before deploy" → pipeline lacks a validation gate. "Repeatable changes" → not idempotent. Gap analysis enumerates these, then you add the capability via the source of truth.
</details>

**D1-Q25.** *(Topic 1.2 · matrix)* For each store, tick whether it can serve as the authoritative source of truth for refactored automation:

| Requirement | Observed/actual state (drifts) | Not a source of truth | Valid source of truth |
|---|---|---|---|
| Git repository holding Ansible group_vars by site |  |  |  |
| Live running-config as edited by engineers on the box |  |  |  |
| NetBox DCIM record for the device (API-accessible, versioned) |  |  |  |
| Slack thread describing last week's change |  |  |  |

<details>
<summary>Answer & explanation</summary>
**NetBox DCIM record for the device (API-accessible, versioned) → Valid source of truth; Git repository holding Ansible group_vars by site → Valid source of truth; Live running-config as edited by engineers on the box → Observed/actual state (drifts); Slack thread describing last week's change → Not a source of truth.** NetBox and Git-versioned variables are authoritative, machine-readable intent stores. Running-config is observed state subject to drift, and chat transcripts are unversioned notes — neither qualifies.
</details>

> **Summary:** Gap analysis diffs required against current and enumerates the missing capabilities (SOT-driven consistency, validation gate, idempotency). The fix is driven by an authoritative, versioned source of truth — NetBox/Nautobot, Git vars, YANG/NaC models — with validation before deploy, never by hand-edits or documentation alone.

---

## Topic 1.3 — Use Git in a CI/CD development workflow

Mental model: Git is the control plane for automation code. Nothing reaches main — and nothing deploys — until lint, tests, and a dry-run have passed in CI and a reviewer has approved, and credentials never enter Git at any point in that flow.

Git is the backbone of automation development: you branch per change, open a pull request that triggers CI (lint → test → validate/dry-run → deploy), and merge only after review gates pass. The exam tests whether you can structure that workflow correctly — branching strategy, pipeline stage order, triggers, and where secrets belong — because every solution in the exam is modified through Git and deployed through the pipeline.

*Why it matters:* Items 1.3 are single-choice (secret storage), drag-and-drop ordering (CI stage order), and matrix (where each secret belongs) — D1-Q9..Q11 — and they feed Module 2 tasks that ask you to repair broken pipelines and code (topic 1.4).

### Key concepts

- **Branching strategy** — Short-lived feature branches cut from main (or trunk-based development with frequent small merges) isolate each change so main stays deployable. Long-lived branches drift and make review harder.
- **Review gates** — Branch protection plus pull requests with required status checks (the CI results) and code review (CODEOWNERS) must pass before merge — the pipeline is the gate, not a courtesy.
- **Pipeline stages** — An ordered chain — lint → test → build/validate (dry-run) → deploy — triggered on push or pull_request. Each stage gates the next; deploy only runs if validation passed.
- **Secrets** — Credentials live in the CI secret store/vault and are injected as environment variables at runtime; .gitignore keeps local secret files out of the repo. Nothing secret is ever committed.
- **Conventional commits & versioning** — Messages like 'feat(scope): …' or 'fix(ci): …' describe the change type and feed changelog/semantic versioning; annotated tags mark releases so deploys are reproducible.
- **Artifacts & reproducibility** — Pinned dependency versions and versioned artifacts make pipeline results reproducible: the repo (source of truth) plus pinned tool versions fully determine what gets deployed.
- **Triggers** — 'on: push', 'on: pull_request', schedule, or workflow_dispatch decide when CI runs. PR-triggered validation protects main; branch filters keep unrelated pushes from burning runner minutes.
- **GitHub Actions expressions in 60 seconds** — runs-on picks the runner VM type; needs: gates a job on another job; if: github.ref == 'refs/heads/main' restricts it to main; ${{ secrets.NAME }} injects a CI secret at runtime (never commit the value). Hosted runners are fresh VMs with a preinstalled tools cache (Python etc. included) — project dependencies still must be pinned and installed by the pipeline.

### Installation & setup — Git

1. **Install Git (apt)**

```bash
sudo apt update && sudo apt install -y git
```

*Debian/Ubuntu. macOS: brew install git; Windows: Git for Windows installer.*

2. **Configure identity + default branch behavior**

```bash
git config --global user.name "Your Name"
git config --global user.email "you@example.com"
git config --global init.defaultBranch main
```

*Identity attributes commits and PRs; init.defaultBranch keeps new repos trunk-based.*

3. **Verify**

```bash
git --version && git config --list --global | head -n 5
```

*Pro Git (git-scm.com/book/en/v2) documents the full workflow.*


### Installation & setup — GitHub CLI (gh)

1. **Add the GitHub CLI apt repository (Debian/Ubuntu)**

```bash
sudo mkdir -p -m 755 /etc/apt/keyrings
curl -fsSL https://cli.github.com/packages/githubcli-archive-keyring.gpg | sudo gpg --dearmor -o /etc/apt/keyrings/githubcli-archive-keyring.gpg
sudo chmod go+r /etc/apt/keyrings/githubcli-archive-keyring.gpg
echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/githubcli-archive-keyring.gpg] https://cli.github.com/packages stable main" | sudo tee /etc/apt/sources.list.d/github-cli.list > /dev/null
sudo apt update && sudo apt install gh
```

*Official install_linux.md instructions. macOS: brew install gh.*

2. **Authenticate**

```bash
gh auth login
```

*Interactive login; needed for gh pr create, gh secret, and gh run commands.*

3. **Verify**

```bash
gh --version
```

*gh drives PR creation, secret storage, and run inspection from the terminal.*


### Installation & setup — GitHub Actions runner basics

1. **Author the workflow — hosted runners need no install**

```bash
mkdir -p .github/workflows
cat > .github/workflows/ci.yml <<'EOF'
name: ci
on: [push, pull_request]
jobs:
  validate:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - run: ansible-lint . && pytest tests/ -x
EOF
```

*GitHub-hosted runners are provided per `runs-on`; self-hosted runners are downloaded from repo Settings → Actions → Runners.*

2. **Verify the workflow ran**

```bash
gh run list --workflow ci.yml --limit 5
```

*Or inspect the Actions tab; a PR push should trigger the validate job automatically.*


### How a Git-driven workflow works

Every change travels the same path: cut a branch, commit with a conventional message, push, open a PR, let CI run the ordered stages, pass review gates, merge to main, and let the pipeline deploy from the repo — then tag the release. Nothing is hand-edited in production; the repo plus the pipeline are the only change path.
1. Cut a short-lived feature branch off main.
2. Edit code and update source-of-truth variables.
3. Commit with a conventional-commit message and push.
4. Open a PR — CI runs lint → test → dry-run/validate automatically.
5. Pass review gates (required checks + CODEOWNERS review), then merge.
6. The pipeline deploys from the repo — no hand-edits.
7. Tag the release for reproducibility.
*The same flow as real commands* (bash)

```bash
git switch -c feat/netbox-baseline            # short-lived branch off main
git add config.py .gitignore
git commit -m "fix(config): read NetBox token from CI-injected env var"
git push -u origin feat/netbox-baseline       # PR triggers the CI gates
gh pr create --base main --title "fix(config): stop committing secrets" \
  --body "Secret moves to the vault; CI stays green without it"
git switch main && git pull --ff-only         # after review + merge
git tag -a v1.4.0 -m "release: baseline automation" && git push --tags
```

### Branching strategies & review gates

Three strategies dominate automation repos. GitFlow keeps long-lived develop/release branches (multi-version products only); trunk-based development merges small changes to main constantly (requires strong CI); feature branches with PRs per change suit review-heavy teams. The exam expects you to know that short-lived branches + PR gates is the default for CI/CD automation work.
**Strategy comparison**

| Strategy | Shape | Best when | Risk |
|---|---|---|---|
| GitFlow | Long-lived develop/release branches | Products with multiple maintained versions | Long-lived branches drift; complex merges delay feedback |
| Trunk-based | Small frequent merges to main | Strong CI coverage, fast teams | Requires excellent tests; bad commits land fast |
| Feature branches + PR | One branch per change, PR gates | Review-heavy, compliance-driven teams | Stale branches drift if PRs linger |
Review gates are configured once: branch protection on main requiring the CI status checks and a CODEOWNERS review, so no change reaches production without both.

### CI pipeline in practice

This course prescribes the order lint → test → dry-run → deploy: lint catches style/best-practice breakage cheaply, test catches logic breakage, dry-run/validate shows intent before anything is touched, and deploy is gated on all three passing. Deploy also runs only on main, so PR validation protects the trunk.
*GitHub Actions pipeline with a gated deploy job* (yaml)

```yaml
# .github/workflows/automation-ci.yml
name: automation-ci
on:
  push:
    branches: [main]
  pull_request:
jobs:
  validate:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with:
          python-version: "3.11"          # pinned to match local dev (topic 1.4)
      - uses: hashicorp/setup-terraform@v3   # terraform CLI for the dry-run step
      - run: pip install -r requirements.txt ansible-lint yamllint
      - run: ansible-lint . && yamllint .          # lint stage
      - run: pytest tests/ -x                       # test stage
      - run: terraform init -backend=false && terraform plan -input=false  # dry-run (init FIRST)
  deploy:
    needs: validate                                 # deploy only runs if validation passed
    if: github.ref == 'refs/heads/main'
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with:
          python-version: "3.11"
      - run: pip install ansible-core && ansible-galaxy collection install cisco.ios
      - run: ansible-playbook -i inventory/hosts.yml site.yml
        env:
          NETBOX_TOKEN: ${{ secrets.NETBOX_TOKEN }}  # injected from the secret store
          DEV_PASS: ${{ secrets.DEV_PASS }}
```

### Secrets in practice & pitfalls

Secrets never live in the repo. The code reads them from the environment; CI injects them from the secret store at runtime; .gitignore keeps local secret files out; and a history scan proves nothing leaked. If a secret was committed, revoke/rotate first is mandatory; history rewrite is generally unnecessary once revoked (GitHub guidance) and is reserved for data that cannot be revoked or rotated — a revert does not remove it.
*Refactored config: secrets injected by CI, never committed* (python)

```python
# config.py — token comes from the CI secret store at runtime
import os

NETBOX_TOKEN = os.environ["NETBOX_TOKEN"]   # fails loudly if the secret isn't injected
NETBOX_URL = os.environ.get("NETBOX_URL", "https://netbox.lab.example")

def netbox_headers():
    return {"Authorization": f"Token {NETBOX_TOKEN}"}
```
*Keep secret files out + audit history before the PR* (bash)

```bash
printf '.env\nsecrets.yml\n' >> .gitignore     # local secret files are never committed
grep -rn "NETBOX_TOKEN" . --include='*.py'      # must show os.environ reads, not literals
gitleaks detect --source . --no-banner          # history scan; exits non-zero on leaks
```
- Committing a token 'to make CI pass quickly' — the classic trap; secrets belong in the vault.
- Secrets in a YAML comment or device running-config — neither is secret storage.
- Injecting secrets into one job only: every job that needs them must declare the env mapping.
- Assuming a revert removes a committed secret: history persists — rotate and purge.
> **Warning:** Any item asking where credentials go has one answer: the CI secret store/vault, injected at runtime, never committed to the repo and never baked into device config.

### Exam tips

- Stage order items are lint → test → dry-run/validate → deploy (jobs run in parallel unless needs: sequences them — order is a design choice; this course prescribes this safe order); anything that deploys before validating is wrong.
- Secret matrices: every secret type (API token, SSH password, cloud token) ticks the vault column only.
- Watch for the 'make CI pass quickly' shortcut in the scenario — it is the planted wrong answer.
- Know the trigger context: pull_request triggers run validation on the PR; push to main triggers deploy.
<details>
<summary>Worked example — single-choice: junior engineer commits the API token to config.py 'to make CI pass quickly'; lead rejects the PR</summary>

Scenario → Reasoning → Answer. The requirement is that CI stays green without secrets in the repo. Hardcoding (A) leaks credentials into history permanently; a YAML comment (C) and device running-config (D) are not secret storage.

Answer: store the token in the CI secret store/vault, inject it as an environment variable at runtime, gitignore the local secret file — and rotate the leaked token.

</details>
<details>
<summary>Worked example — drag-and-drop: order the safe CI stages</summary>

Lint → Test → Dry-run/plan → Deploy. Validation stages catch breakage while it is cheap to fix; deploy is the only stage that touches production, so it must be last and gated on the others passing.

</details>

### Key takeaways

- Stage order is fixed: lint, test, validate/dry-run, then deploy — and deploy needs the earlier stages green on main.
- Protect main with required status checks and CODEOWNERS review; use short-lived feature branches and conventional commits.
- Secrets live only in the CI secret store and are injected as environment variables at runtime; if one is ever committed, revoke/rotate first (history rewrite generally unnecessary once revoked — reserve it for non-revocable data, since rewrites recontaminate clones).
- Hosted runners ship a preinstalled tools cache, but project dependencies and linters must still be pinned and installed by the pipeline.

### GitLab CI note (exam workstation)

The official v1.2 equipment list puts GitLab 18.4 on the candidate workstation, so Module 2 may present the same pipeline ideas in GitLab CI syntax (.gitlab-ci.yml). The concepts transfer directly — stages run sequentially by default (jobs within a stage in parallel unless needs: orders them), variables/secrets are injected at runtime, and protected-branch rules gate merges — but the syntax differs: GitLab uses stages/jobs/rules/variables where GitHub Actions uses steps/needs/if/env. Learn the workflow shape once (lint, test, validate, deploy); translate the YAML dialect to whichever platform the task shows.

### Subtopic breakdown

#### Branching strategy

Three strategies dominate automation repos. GitFlow keeps long-lived develop/release branches — suited to products with multiple maintained versions, but long-lived branches drift and complex merges delay feedback. Trunk-based development merges small changes to main constantly — it requires strong CI coverage because bad commits land fast. Feature branches with one PR per change suit review-heavy, compliance-driven teams and is the default for CI/CD automation work.
In practice: cut a short-lived branch off main, make one change per branch, commit with a conventional-commit message ('feat(scope): …'), rebase onto current main while the PR is open, and keep main deployable at all times. Stale branches that linger are the drift risk the exam warns about.
*Short-lived feature branch: one change per branch, PR gates the merge* (bash)

```bash
# Short-lived feature branch: one change per branch, PR gates the merge
git switch -c feat/netbox-inventory       # cut off main
git add inventory.py
git commit -m "feat(inventory): read switches from NetBox"
git fetch origin                          # keep up with main while the PR is open
git rebase origin/main                    # replay your commits on current main
git push --force-with-lease               # safe update after rebase (never plain --force)
gh pr create --base main --title "feat(inventory): NetBox-driven inventory"
git switch main && git pull --ff-only     # back to a clean, deployable main
git log --oneline -3                      # verify: main carries the change
```
<details>
<summary>Exam tip — worked example: which strategy for a compliance-driven team with review gates?</summary>

Scenario → Reasoning → Answer. Review-heavy compliance work needs isolation per change plus gates: feature branches with PRs per change. GitFlow's long-lived branches drift; trunk-based needs test coverage the compliance team may not have yet.

</details>

#### Review gates

Review gates are configured once, not negotiated per PR. Branch protection on main requires the CI status checks (the pipeline results) and a CODEOWNERS review; a pull request cannot merge until both pass. The pipeline is the gate, not a courtesy — no change reaches production without machine validation and human review.
CODEOWNERS maps paths to mandatory reviewers (platform team for workflows, netops for inventory and group vars), so security-relevant paths always get the right eyes. Deleting or skipping failing checks is never a gate — the exam always rewards protection plus required status checks.
*CODEOWNERS — review-gate configuration committed in the repo* (text)

```text
# .github/CODEOWNERS — who must approve changes to each path
# Rules are matched top-to-bottom; the last matching pattern wins.
# '*' matches everything — put it FIRST: the LAST matching pattern in the file wins, regardless of specificity.
# Syntax: <pattern> <owner1> <owner2> ...
*                    @acme/platform-team
/inventory/         @acme/netops
/.github/workflows/ @acme/platform-team @acme/security
group_vars/         @acme/netops
requirements.txt    @acme/platform-team
tests/              @acme/platform-team
```
> **Warning:** If an option says 'merge after verbal approval' or 'disable the failing check to merge', it is wrong: gates are branch protection + required status checks + CODEOWNERS review.

#### Pipeline stages

This course prescribes the order lint → test → dry-run → deploy: lint catches style and best-practice breakage cheaply, test catches logic breakage, build/dry-run (plan, nac-validate, --check --diff) shows intent before anything is touched, and deploy runs last. Each stage gates the next; deploy also runs only on main, so PR-triggered validation protects the trunk.
Triggers decide when CI runs: 'on: pull_request' validates the PR, 'on: push' to main triggers deploy, and workflow_dispatch/schedule cover manual and periodic runs. Branch filters keep unrelated pushes from burning runner minutes. Pinned runner images and dependency versions make results reproducible.
*Compact pipeline: lint and test gate a dry-run; deploy needs both* (yaml)

```yaml
# .github/workflows/ci.yml — every stage gates the next
name: ci
on:
  pull_request:
  push:
    branches: [main]
jobs:
  lint:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - run: pip install ansible-lint yamllint && ansible-lint . && yamllint .
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with:
          python-version: "3.11"
      - run: pip install -r requirements.txt && pytest tests/ -x
  deploy:
    needs: [lint, test]                      # gated on both passing
    if: github.ref == 'refs/heads/main'
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - run: ansible-playbook -i inventory/hosts.yml site.yml
```
> **Warning:** Any pipeline that deploys before validating is wrong — validation is the gate, not a courtesy. Stage-order items are lint → test → dry-run/validate → deploy (jobs run in parallel unless needs: sequences them — order is a design choice; this course prescribes this safe order).

#### Secrets in CI

Secrets never live in the repo. The code reads them from the environment; CI injects them from the secret store/vault at runtime via env mappings; .gitignore keeps local secret files out. Nothing secret is ever committed — not in code, not in YAML comments, not baked into device config.
If a secret was committed, revoke/rotate first is mandatory; history rewrite is generally unnecessary once revoked (GitHub guidance) and is reserved for data that cannot be revoked or rotated — a revert does not remove it from history. Every job that needs a secret must declare the env mapping, and a history scan (gitleaks) is evidence, not proof (no findings does not prove nothing leaked — custom formats and allowlists can miss) before the PR merges.
*Managing CI secrets with the GitHub CLI — stored, never committed* (bash)

```bash
# Store secrets in the CI secret store — never commit them
gh secret set NETBOX_TOKEN --repo acme/automation        # prompts for the value
gh secret set DEV_PASS --repo acme/automation            # device credentials likewise
gh secret list --repo acme/automation                    # verify: names only, values hidden
printf '.env\nsecrets.yml\n' >> .gitignore               # keep local secret files out
grep -rn "NETBOX_TOKEN" . --include='*.py'               # must show os.environ reads only
grep -rn "NETBOX_TOKEN" . --include='*.yml' --include='*.yaml'
git check-ignore -v secrets.yml                          # verify: the ignore rule applies
gitleaks detect --source . --no-banner                   # history scan; non-zero = leaks
git diff --cached --name-only                            # verify: no secret file staged
```
> **Warning:** Committing a token 'to make CI pass quickly' is the planted wrong answer in every scenario. Secrets belong in the vault, injected at runtime.


### Hands-on lab task (Module 2 style)

> **Task — Move secrets out of the repo and gate the PR:** A junior engineer committed the NetBox token into config.py 'to make CI pass quickly' and the lead rejected the PR. Fix the workflow properly: refactor config.py to read the token from a CI-injected environment variable, keep secret files out of the repo with .gitignore, verify no hardcoded secret remains anywhere in the tree or history, and open the fix on a feature branch so the PR's CI gates decide the merge.

```bash
# 1) Refactor config.py — the token comes from the CI secret store at runtime
cat > config.py <<'EOF'
import os

NETBOX_TOKEN = os.environ["NETBOX_TOKEN"]   # injected by CI; never committed
NETBOX_URL = os.environ.get("NETBOX_URL", "https://netbox.lab.example")

def netbox_headers():
    return {"Authorization": f"Token {NETBOX_TOKEN}"}
EOF
# 2) Keep local secret files out of the repo
printf '.env\nsecrets.yml\n' >> .gitignore
# 3) Verify: code reads the env var, and no literal secret remains anywhere
grep -rn "NETBOX_TOKEN" . --include='*.py' --include='*.yml'
gitleaks detect --source . --no-banner || true   # non-zero exit = leaks still present
# 4) Rotate the leaked token in the vault (history purge alone is not enough)
# 5) Version the fix on a feature branch; CI gates decide the merge
git switch -c fix/secret-hygiene
git add config.py .gitignore
git commit -m "fix(config): read NetBox token from CI-injected env var"
git push -u origin fix/secret-hygiene
gh pr create --base main --title "fix(config): stop committing secrets"
# If the secret was EVER committed: rotation alone does not remove it from git history.
#   git filter-repo --replace-text <(echo "$LEAKED==>REDACTED") && git push --force-with-lease
# A plain revert/new commit leaves the blob readable in parent commits.
```

*Verification:* grep -rn shows NETBOX_TOKEN only as os.environ reads, never a literal; a history scan (gitleaks detect on the full history) STILL reports the original committed token after rotation until history is rewritten with git filter-repo — that is exactly why rotation comes first (or reports the remaining leak); git check-ignore -v secrets.yml proves .env/secrets.yml are ignored; the PR's validate job (lint → test → dry-run) runs green before merge is allowed.

### Practice questions (scenario-driven)

**D1-Q9.** *(Topic 1.3 · single-choice)* Where should API credentials/tokens be stored for a CI/CD automation pipeline?

- A. In a comment in the YAML
- B. In a CI secret store / vault, injected at runtime (never committed)
- C. In the device running-config
- D. Hardcoded in the Python scripts and committed

<details>
<summary>Answer & explanation</summary>
**B.** Secrets belong in a CI secret store/vault, injected at runtime — never committed. Hardcoding (D) leaks credentials; comments (A) and running-config (C) are not secure secret storage.
</details>

**D1-Q10.** *(Topic 1.3 · drag-and-drop)* Arrange the safe CI stage order:

```
[ ] Lint
[ ] Test
[ ] Dry-run / plan
[ ] Deploy
```

<details>
<summary>Answer & explanation</summary>
**Lint → Test → Dry-run / plan → Deploy.** Correct order: Lint → Test → Dry-run/plan → Deploy. Validation catches breakage before production; deploying first or skipping validation risks outages. Classic drag-and-drop ordering item.
</details>

**D1-Q11.** *(Topic 1.3 · matrix)* Tick where each secret belongs:

| Requirement | Device running-config (rendered from SoT) | CI secret store / vault (runtime-injected) | Committed in repo (non-secret config) |
|---|---|---|---|
| NetBox API token used by the CI pipeline |  |  |  |
| Login banner text shown on devices (not a credential) |  |  |  |
| Public DNS name of the documentation site (not a credential) |  |  |  |

<details>
<summary>Answer & explanation</summary>
**NetBox API token used by the CI pipeline → CI secret store / vault (runtime-injected); Public DNS name of the documentation site (not a credential) → Committed in repo (non-secret config); Login banner text shown on devices (not a credential) → Device running-config (rendered from SoT).** Secrets (the NetBox token) belong in the CI secret store/vault, injected at runtime — never committed or baked into device config. Non-secret public config (a DNS name) may be committed. Non-secret device settings (banner text) live in running-config, rendered from the source of truth.
</details>

**D1-Q26.** *(Topic 1.3 · multiple-answer)* Which are correct Git/CI-CD workflow facts? (Select all that apply)

- A. Required CI status checks must pass before a protected branch accepts the merge
- B. Committing one shared test token to main is acceptable because the repo is private
- C. Branch protection can require CODEOWNERS approval for critical paths before merge
- D. Short-lived feature branches merged by pull request are the standard compliance-friendly model

<details>
<summary>Answer & explanation</summary>
**A, C, D.** Protected branches enforce required checks and CODEOWNERS review; short-lived PR branches are the standard model. Committed secrets leak through every clone/fork/history copy — tokens belong in the CI secret store, injected at runtime.
</details>

> **Summary:** Git is the source-of-truth backbone: branch per change, the PR triggers ordered CI (lint → test → dry-run → deploy), review gates protect main, and secrets live in the vault injected at runtime — never committed. Conventional commits and tags keep releases reproducible.

---

## Topic 1.4 — Troubleshoot issues with a CI/CD pipeline

Mental model: classify before you fix. A failure that also happens locally lives in your code, a failure that only happens in CI lives in the runner environment, and a failure that starts after a version bump lives in tool compatibility — then reproduce that exact layer locally.

Pipelines fail in three predictable classes: code-based failures (syntax, logic, test bugs), pipeline issues (wrong trigger, missing env vars/secrets, broken runner image, timeouts, flaky steps), and tool incompatibility (version drift between tools, dependency conflicts, provider/schema changes after an upgrade). The exam asks you to identify which class a failure belongs to and fix the right layer — not to guess at fixes.

*Why it matters:* Items 1.4 are single-choice (root cause), multiple-answer (which fixes are correct), and drag-and-drop ordering (the triage steps) — D1-Q12..Q14 — and Module 2 hands you literally broken pipeline files and code to repair. Scenario chat transcripts (pinned runner versions, environment notes) are usually the deciding clue.

### Key concepts

- **Code-based failures** — SyntaxError, assertion failures, and wrong logic. They fail everywhere — CI and local alike. Reproduce the failing step locally, read the traceback, and fix the code.
- **Pipeline issues** — Misconfigured triggers, missing environment variables or secrets, a wrong or stale runner image, job timeouts, and flaky/network-dependent steps. Fix the pipeline configuration or the runner environment — not the code.
- **Tool incompatibility** — Version drift between tools (Python interpreter, Ansible collections, Terraform/OpenTofu providers), dependency conflicts, and provider schema changes after an upgrade. Fix by pinning compatible versions or updating configuration to the new schema.
- **Runner environment** — The base image plus installed tool versions plus caches. A failure that appears only in CI and not locally almost always lives here — compare interpreter/tool versions between the two environments.
- **Dependency pinning** — requirements.txt/lock files pin versions so CI and local runs use identical tools: pip install -r requirements.txt plus pip check surfaces conflicting dependency sets early.
- **Evidence rule** — Passes locally but fails in CI → suspect the runner environment. Fails both places → suspect the code. Fails only in deploy → suspect pipeline config (missing secret, wrong trigger, permission).
- **Triage loop** — Identify the failing step → reproduce that step locally → fix the failing layer (code / config / version) → re-run CI and confirm green. Never delete or skip steps to hide failures.

### Installation & setup — Git

1. **Install Git (apt)**

```bash
sudo apt update && sudo apt install -y git
```

*Debian/Ubuntu. macOS: brew install git; Windows: Git for Windows installer.*

2. **Configure identity**

```bash
git config --global user.name "Your Name"
git config --global user.email "you@example.com"
```

*Needed before committing the pipeline fixes.*

3. **Verify**

```bash
git --version
```

*git log/diff are the evidence tools when triaging broken pipeline commits.*


### Installation & setup — pytest

1. **Install pytest (pip)**

```bash
python3 -m pip install pytest
```

*Test runner for the CI test stage; -x fails fast at the first failure, --tb=long shows the full traceback.*

2. **Verify**

```bash
pytest --version
```

*Reproduce the failing CI step locally with the same pinned interpreter.*


### Installation & setup — pip (dependency triage)

1. **Compare interpreter + tool versions against CI**

```bash
python3 --version && python3 -m pip --version
```

*CI-only failures almost always live in the runner environment — compare both environments.*

2. **Surface dependency conflicts**

```bash
python3 -m pip check
```

*Non-zero output means a conflicting dependency set; fix by pinning compatible versions.*

3. **Record the installed set as evidence**

```bash
python3 -m pip freeze | grep -Ei 'pytest|nornir|netmiko'
```

*pip ships with Python 3.4+; these commands are triage evidence, not installs.*


### The three failure classes

Before touching anything, classify the failure. The symptoms are distinctive: code failures produce tracebacks and assertion diffs; pipeline failures produce missing-input errors (undefined env vars, secrets not injected, trigger never fired); tool-incompatibility failures appear right after a version bump (import errors from changed APIs, provider schema mismatches, lint rules that changed).
**Failure class → symptoms → where to look → correct fix**

| Class | Typical symptoms | Where to look | Correct fix |
|---|---|---|---|
| Code-based | SyntaxError, failed assertions, wrong output — fails locally too | Traceback in the failing step's log | Fix the code; re-run |
| Pipeline issue | Missing env var/secret, trigger never fired, timeout, flaky step, runner image stale | Workflow YAML + job logs + scenario chat notes | Fix pipeline config / runner environment |
| Tool incompatibility | Import/API errors after an upgrade, provider schema mismatch, dependency conflicts | Tool versions in both environments; changelogs | Pin compatible versions or update config to the new schema |
Acme Corp's pipeline is the running example: a test step fails in CI with ModuleNotFoundError while passing locally, and a chat transcript notes the runner image — those two facts together classify the failure as a runner-environment issue immediately.

### Triage workflow

Triage isolates before it fixes. You identify the failing step, reproduce that exact step locally on the same interpreter CI pins, and only then fix the layer the evidence points to — code, pipeline config, or versions — and re-run CI to confirm green.
1. Identify the failing step (lint? test? build/dry-run? deploy?) from the pipeline log.
2. Reproduce that step locally with the same tool versions CI uses.
3. Fix the failing layer: code errors → code; env/config errors → pipeline config; version/schema mismatches → pin or update versions.
4. Re-run CI and confirm the pipeline is green before merging.
*Reproduce each failing CI step locally* (bash)

```bash
python --version && pip list | grep -Ei 'nornir|scrapli|pytest'   # compare to CI's pinned env
ansible-lint roles/                       # lint step
pytest tests/ -x -q                       # test step — stop at the first failure
terraform plan -input=false                # plan/dry-run step
pip check                                  # surface dependency conflicts
```

### Reading the logs: a worked CI-only failure

The signature of a runner-environment problem is a failure that exists only in CI. The pytest log below stops at an import error for a package that is installed locally but absent from the runner image — combined with the chat note about the pinned Python version, the evidence points at the environment, not the test code.
*Failing CI job log (test step)* (text)

```text
# pytest output from the failing CI run (real pytest -x format)
============================= test session starts ==============================
platform linux -- Python 3.11.9, pytest-8.2.0, pluggy-1.5.0
rootdir: /home/runner/work/automation
collected 0 items / 1 error

==================================== ERRORS ====================================
_____________________ ERROR collecting tests/test_uptime.py ______________________
ImportError while importing test module '/home/runner/work/automation/tests/test_uptime.py'.
Hint: make sure your test modules/packages have valid Python names.
tests/test_uptime.py:3: in <module>
    from mylib.uptime import parse_uptime
mylib/uptime.py:2: in <module>
    import nornir  # noqa: F401
E   ModuleNotFoundError: No module named 'nornir'
=========================== short test summary info ============================
ERROR tests/test_uptime.py
=============================== 1 error in 0.42s =================================
```
*Evidence commands that confirm the diagnosis* (bash)

```bash
# On the runner (or locally, to compare): what interpreter and packages exist?
python --version                          # CI pins 3.11 per the chat transcript
pip freeze | grep -Ei 'nornir|pytest'     # empty here -> dependency not installed in image
# Locally, with requirements.txt installed:
python -c "import nornir; print('nornir OK')"
```

### Fixing tool incompatibility

Tool incompatibility has exactly two legitimate fixes: pin compatible versions so the tools agree, or update configuration to match the new schema after a deliberate upgrade. Deploying anyway or hand-editing devices bypasses IaC and is always wrong in exam options.
*Pin the runner so CI == local* (yaml)

```yaml
      - uses: actions/setup-python@v5
        with:
          python-version: "3.11"          # match the interpreter local dev pins
      - run: pip install -r requirements.txt    # pinned versions, includes nornir
      - run: pip check                             # fails on conflicting dependency sets
```
*Provider constraints survive upgrades (schema-drift defense)* (hcl)

```hcl
# versions.tf — same syntax in Terraform and OpenTofu
terraform {
  required_version = ">= 1.6"
  required_providers {
    aws = { source = "hashicorp/aws", version = "~> 5.0" }
  }
}
```
After an intentional upgrade that changes a provider schema, the correct move is to update the provider configuration to the new schema (and re-plan) — not to ignore the mismatch or hand-edit resources.

### Pitfalls & exam tips

- Deleting or skipping the failing step — hides the root cause and the exam always rewards isolation instead.
- 'Works on my machine' without comparing environments: the evidence rule (CI-only → environment; both → code) is the tested skill.
- Upgrading tools in CI without pinning versions — creates the very drift the topic tests.
- Committing secrets instead of injecting them when a job fails on missing credentials.
- Ignoring the scenario's context clues — pinned runner versions and environment notes in chat transcripts are the deciding evidence.
> **Warning:** Triage order is fixed: identify the failing step → reproduce locally → fix the failing layer → re-run CI and confirm green. Any option that fixes before isolating, or skips verification, is wrong.
<details>
<summary>Worked example — single-choice: test step fails in CI with ModuleNotFoundError: nornir, passes locally; chat shows the runner pinned to Python 3.11</summary>

Scenario → Reasoning → Answer. The failure is CI-only, which by the evidence rule points at the runner environment: the image lacks the dependency or uses the wrong interpreter/tool versions.

The code is proven good by the local pass (A wrong); Git and devices are not implicated by an import error (C/D wrong).

Answer: fix the runner environment — pin the Python version to match local dev and install the pinned requirements so nornir is present.

</details>
<details>
<summary>Worked example — multiple-answer: after upgrading Terraform, the pipeline fails with a provider schema mismatch (select two)</summary>

Scenario → Reasoning → Answer. Tool incompatibility is resolved by pinning compatible versions (A) or updating the provider configuration to match the new schema (B) — both keep the change inside IaC.

'Ignore it and deploy anyway' and 'hand-edit devices' bypass IaC and don't resolve the mismatch — classic wrong answers.

Answer: pin compatible tool versions + update provider config to the new schema.

</details>

### Key takeaways

- Classify first: fails locally and in CI = code; CI-only = runner/pipeline environment; after a version bump = tool incompatibility.
- Reproduce the exact CI step locally with pinned versions (python --version, pip check, pip freeze) before changing anything.
- Pin everything in requirements.txt and provider constraints so CI and local cannot drift apart; disable-the-check is never a fix.
- Verify the fix by re-running the full pipeline to green, not by a single local pass.

### Subtopic breakdown

#### Code-based failures

Code-based failures are syntax errors, assertion failures, and wrong logic. Their signature: they fail everywhere — CI and local alike — and they produce tracebacks and assertion diffs in the failing step's log. The correct move is to reproduce the failing step locally on the same interpreter CI pins, read the traceback, and fix the code.
Never delete or skip the failing step to hide the failure — the exam always rewards isolation instead. Fix the code, re-run CI, and confirm green before merging; the evidence rule (fails both places → suspect the code) is what the items test.
*A real pytest reproduction: isolate the failing assertion locally* (python)

```python
# tests/test_uptime.py — reproduce the CI failure locally
def parse_uptime(raw: str) -> int:
    """Extract whole seconds from an IOS-XE uptime fragment."""
    total = 0
    for part in [p.strip() for p in raw.split(",") if p.strip()]:
        value, _, unit = part.partition(" ")
        if unit.startswith("day"):
            total += int(value) * 86400
        elif unit.startswith("hour"):
            total += int(value) * 3600
        elif unit.startswith("minute"):
            total += int(value) * 60
    return total

def test_uptime_days_hours_minutes():
    assert parse_uptime("4 days, 3 hours, 12 minutes") == 4 * 86400 + 3 * 3600 + 12 * 60

def test_uptime_hours_only():
    assert parse_uptime("3 hours, 12 minutes") == 3 * 3600 + 12 * 60

def test_uptime_empty():
    assert parse_uptime("") == 0
```
> **Warning:** 'Works on my machine' without comparing environments is not evidence. Compare interpreter and package versions between local and CI before concluding anything.

#### Pipeline issues

Pipeline issues are misconfigured triggers, missing environment variables or secrets, a wrong or stale runner image, job timeouts, and flaky/network-dependent steps. Their signature: failures that appear only in CI — undefined env vars, secrets not injected, a trigger that never fired, a deploy job that fails while local passes. Fix the pipeline configuration or the runner environment, not the code.
Evidence lives in the workflow YAML, the job logs, and the scenario's chat transcripts (pinned runner versions, environment notes). Preflight checks fail fast with a clear message when CI forgot to inject a secret, instead of letting the deploy job fail cryptically.
*Preflight the secrets before the deploy job touches production* (yaml)

```yaml
# Fail fast with a clear message when CI didn't inject the secrets
jobs:
  deploy:
    runs-on: ubuntu-latest
    env:
      NETBOX_TOKEN: ${{ secrets.NETBOX_TOKEN }}
      DEV_PASS: ${{ secrets.DEV_PASS }}
    steps:
      - uses: actions/checkout@v4
      - name: Preflight — secrets must be injected
        run: |
          [ -n "$NETBOX_TOKEN" ] || { echo "NETBOX_TOKEN not injected"; exit 1; }
          [ -n "$DEV_PASS" ] || { echo "DEV_PASS not injected"; exit 1; }
      - name: Deploy from the repo (no hand-edits)
        run: ansible-playbook -i inventory/hosts.yml site.yml
```
> **Warning:** Fails only in deploy → suspect pipeline config (missing secret, wrong trigger, permission). Never commit secrets instead of injecting them when a job fails on missing credentials.

#### Tool incompatibility

Tool incompatibility appears right after a version bump: import/API errors from changed interfaces, provider schema mismatches, dependency conflicts, lint rules that changed. Version drift between the Python interpreter, Ansible collections, and Terraform/OpenTofu providers is the classic form.
There are exactly two legitimate fixes: pin compatible versions so the tools agree (requirements.txt, setup-python, provider constraints), or update configuration to match the new schema after a deliberate upgrade and re-plan. Deploying anyway or hand-editing devices bypasses IaC and is always wrong in exam options.
*requirements.txt — pinned so CI and local dev use identical tools* (text)

```text
# requirements.txt — pinned so CI and local dev use identical tools
# Install with: pip install -r requirements.txt && pip check
# pip check surfaces conflicting dependency sets (topic 1.4 triage)
netmiko==4.3.3              # connection layer — sync, widest vendor support
nornir==3.4.1               # orchestration layer — inventory + threaded runners
nornir-netmiko==0.2.0       # Nornir <-> Netmiko plugin (used in 1.1/1.5 examples)
napalm==5.0.0               # transactional diff/commit/rollback (1.2/3.2)
scrapli==2025.1.30          # async connection layer (pinned core-driver API, 1.5)
ntc-templates==6.0.0        # TextFSM templates behind parsed collection (1.1.c)
ansible-lint==24.7.0        # CI lint gate (1.3 pipelines install this from HERE, pinned)
pytest==8.3.3               # test runner for the CI test stage
requests==2.32.3            # REST calls (NetBox / APIs) from automation code
pyyaml==6.0.1               # YAML parsing for inventories and testbed files
textfsm==1.1.3              # TextFSM engine behind Netmiko's use_textfsm
jinja2==3.1.4               # templating engine used by Ansible
```
> **Warning:** Upgrading tools in CI without pinning versions creates the very drift this topic tests. pip check surfaces conflicting dependency sets early.


### Hands-on lab task (Module 2 style)

> **Task — Fix the CI-only import error and pin the runner:** The pipeline's test step fails in CI with ModuleNotFoundError: No module named 'nornir' while passing locally, and a chat transcript notes the runner image's Python version. Diagnose with evidence commands (interpreter version, installed packages, dependency conflicts), then fix the workflow: check out the repo, pin setup-python to match local dev, install the pinned requirements, run pip check, record environment evidence in the log, and run pytest with fail-fast.

```yaml
# .github/workflows/automation-ci.yml — pinned, reproducible runner environment
name: automation-ci
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with:
          python-version: "3.11"            # match local dev exactly
      - name: Install pinned dependencies
        run: |
          python -m pip install --upgrade pip
          pip install -r requirements.txt   # includes nornir — fixes ModuleNotFoundError
          pip check                         # surface dependency conflicts early
      - name: Record environment evidence
        run: |
          python --version                  # expect: Python 3.11.x
          pip freeze | grep -Ei 'nornir|pytest|scrapli' || true   # grep exits 1 on no match; under pipefail that would fail the step
      - name: Test
        run: pytest tests/ -x               # fail fast at the first failure
```

*Verification:* Re-run the pipeline: setup-python reports 3.11.x, pip check passes, and the evidence step logs the interpreter plus the pinned nornir/pytest versions before pytest collects and passes the import-bearing test. Locally, python -c 'import nornir' succeeds against the same requirements.txt.

### Practice questions (scenario-driven)

**D1-Q12.** *(Topic 1.4 · single-choice)* A pipeline's test step fails with ModuleNotFoundError: nornir in CI but passes locally; chat shows the runner pinned to Python 3.11. Most likely cause?

- A. The device is unreachable
- B. The CI runner image lacks the dependency / wrong Python version
- C. Git is broken
- D. The test code is broken

<details>
<summary>Answer & explanation</summary>
**B.** A failure only in CI (not locally) points to the runner environment — missing dependency or wrong interpreter/version. The chat transcript (Python 3.11) is the context clue.
</details>

**D1-Q13.** *(Topic 1.4 · multiple-answer)* After upgrading Terraform, the pipeline fails with a provider schema mismatch. Which fixes are correct? (Select two)

- A. Hand-edit devices
- B. Ignore it and deploy anyway
- C. Update the provider config to match the new schema
- D. Pin compatible tool versions

<details>
<summary>Answer & explanation</summary>
**C, D.** Tool incompatibility (version/schema drift) is fixed by pinning compatible versions or updating config to match the new schema. Deploying anyway (B) or hand-editing (A) bypasses IaC.
</details>

**D1-Q14.** *(Topic 1.4 · drag-and-drop)* Arrange the pipeline-failure triage in correct order:

```
[ ] Re-run CI and confirm green
[ ] Reproduce the failing step locally
[ ] Fix the failing layer (code / config / version)
[ ] Identify the failing step (lint? test? build? deploy?)
```

<details>
<summary>Answer & explanation</summary>
**Identify the failing step (lint? test? build? deploy?) → Reproduce the failing step locally → Fix the failing layer (code / config / version) → Re-run CI and confirm green.** Correct order: Identify failing step → Reproduce locally → Fix the failing layer → Re-run CI & confirm green. Isolate before fixing, then verify. Guessing or deleting steps hides the root cause.
</details>

**D1-Q27.** *(Topic 1.4 · matrix)* Classify each pipeline failure by its primary evidence:

| Requirement | Code-based failure | Tool incompatibility | Pipeline / runner issue |
|---|---|---|---|
| The same pytest assertion fails locally and in CI |  |  |  |
| ModuleNotFoundError only in CI; the runner image lacks the package |  |  |  |
| Fails only after a provider major-version upgrade (schema mismatch) |  |  |  |
| Deploy job runs but the injected secret env var is empty |  |  |  |

<details>
<summary>Answer & explanation</summary>
**The same pytest assertion fails locally and in CI → Code-based failure; ModuleNotFoundError only in CI; the runner image lacks the package → Pipeline / runner issue; Fails only after a provider major-version upgrade (schema mismatch) → Tool incompatibility; Deploy job runs but the injected secret env var is empty → Pipeline / runner issue.** Fails everywhere = code. Fails only in CI (runner image, missing packages, missing secret injection) = pipeline/runner. Fails only after a version bump with schema errors = tool incompatibility; fix by pinning or updating the config to the new schema.
</details>

> **Summary:** Classify the failure first — code, pipeline config/runner, or tool incompatibility — then reproduce locally and fix only that layer. Pin versions so CI and local stay identical, use the evidence rule (CI-only → environment), and always re-run CI to confirm green before merging.

---

## Topic 1.5 — Diagnose network automation issues

Mental model: name the failure domain from the symptom before touching anything — long-running task, authentication, authorization, connection limits, control plane, or data plane. Each domain has its own evidence to collect and its own structural fix; fixing the wrong layer only moves the symptom.

Automation fails in network-specific ways that generic CI debugging doesn't cover: long-running or hung tasks, authentication/authorization problems, connection-limit exhaustion (VTY lines and AAA rate limiting), and changes whose impact lands on the control plane versus the data plane. The exam asks you to classify the symptom into its failure domain, collect the matching evidence, and fix that layer.

*Why it matters:* Items 1.5 are single-choice (the root cause of a self-inflicted outage) and matrix (symptom → diagnostic domain) — D1-Q15, Q16 — and Module 2 troubleshooting tasks routinely involve connection or authentication failures against the exam's device fleet (IOL/Catalyst/Nexus).

### Key concepts

- **Long-running tasks** — A task that hangs or crawls traces to timeouts (connection, read, per-command), un-disabled paging prompts, an unresponsive or CPU-bound device, or an unset task deadline. Measure where time is spent before assuming a code bug.
- **Authentication vs authorization** — Authentication proves who you are (credentials, TACACS+/RADIUS, certificates); authorization decides what you may do (exec privilege level, role, token scope). 'Login failed' points at authentication; 'login succeeded but the command/config was denied' points at authorization.
- **Connection limits** — Devices cap concurrent VTY sessions, and AAA servers rate-limit logins. A fan-out job that opens hundreds of simultaneous sessions can cause a self-inflicted outage that looks like a device fault — the fix is concurrency control, not more hardware.
- **Safe concurrency** — Cap in-flight sessions with a semaphore (or Nornir num_workers) sized as a GLOBAL pool of in-flight hosts (not a per-device VTY count — enforce per-target session limits separately), and retry connection refusals with exponential backoff plus jitter so retries don't stampede the device.
- **Control-plane impact** — Routing/protocol state breaks: BGP neighbors fall to Idle/Active, OSPF adjacencies disappear, routes get withdrawn. Symptoms are topology and reachability questions — answered by show ip bgp summary / show ip route class evidence.
- **Data-plane impact** — Forwarding breaks even when protocols look healthy: blackholed traffic, interface drops, ACLs applied wrongly. Symptoms are throughput/drop questions — answered by counters, policy match counts, and CEF/forwarding lookups.
- **Evidence sources** — Device CLI (show users, show tacacs, show logging, show ip bgp summary, interface counters), AAA/TACACS+ server logs, and assurance/telemetry streams are how you confirm which failure class you're in before fixing anything.
- **VTY, AAA, control vs data plane (glossary)** — VTY lines = a device's finite SSH/Telnet sessions (often 5-32). AAA (TACACS+/RADIUS) authenticates/authorizes and rate-limits login bursts. auth_strict_key=False skips SSH host-key verification (lab shortcut, MITM risk). Control plane = routing protocols (BGP Idle/Active, OSPF FULL); data plane = actual forwarding (ACL drops, CEF) - protocols can be Established while traffic still blackholes.

### Installation & setup — Netmiko

1. **Install Netmiko (pip)**

```bash
python3 -m pip install netmiko
```

*Built on Paramiko; sync. conn_timeout bounds session establishment; use_textfsm=True needs ntc-templates.*

2. **Verify**

```bash
python3 -c "import netmiko; print('netmiko OK')"
```

*Device-side evidence CLIs (show users, show tacacs, show logging) run over the session Netmiko opens.*


### Installation & setup — Scrapli

1. **Install Scrapli (pip)**

```bash
python3 -m pip install scrapli
```

*Sync + async; conn_timeout/channel_timeout bound every phase so the await cannot stall the job (the worker thread still runs to its inner timeout — see limitation note).*

2. **Verify**

```bash
python3 -c "import scrapli; print('scrapli OK')"
```

*Network drivers disable paging automatically on channel open.*


### Installation & setup — ntc-templates

1. **Install ntc-templates (pip)**

```bash
python3 -m pip install ntc-templates
```

*TextFSM templates that parse raw show output into structured evidence; enables Netmiko's use_textfsm=True and Genie-style triage.*

2. **Verify**

```bash
python3 -c "import ntc_templates; print('ntc-templates OK')"
```

*Pairs with diagnostic CLIs (show users, show ip bgp summary, interface counters) for evidence collection.*


### Decision tree: classify before you fix

Every automation failure in this topic fits one of five domains. Classify from the symptom first — the message text and where it occurs (login phase, task phase, or network phase) — then collect the evidence for that domain, then fix. Guessing a fix before classifying is how candidates burn exam time.
**Symptom → failure class → first evidence to collect → structural fix**

| Symptom | Failure class | First evidence | Structural fix |
|---|---|---|---|
| "Permission denied" on login | Authentication | AAA server logs; credentials source; certificate validity | Fix credentials/cert or AAA shared secret in the env/vault source the automation actually uses |
| Login works but command/config is rejected | Authorization | Privilege level / role mapping; token scope (show privilege) | Assign the correct privilege level / API scope (TACACS+ command authorization, RBAC role) |
| Devices reject new logins mid-job | Connection limits | show users / VTY line count vs device cap; login-block state if configured | Cap concurrency below the smallest VTY pool (semaphore / num_workers) + exponential backoff with jitter |
| Task hangs, never completes | Long-running task | Timeouts configured; paging state; show processes cpu on the device | Set conn/channel/command timeouts (and asyncio.wait_for per host); disable paging |
| BGP neighbor down, route missing | Control plane | show ip bgp summary; show ip route; protocol state | Diff source of truth vs running-config; fix the routing policy/peer config, then re-verify protocol state |
| Traffic blackholed, forwarding broken | Data plane | Interface counters/drops; ACL match counters; CEF exact-route lookup | Fix the forwarding fault via source-of-truth reconciliation (ACL/VLAN/MTU/interface config) |
Acme Corp's classic incident: an automation job opens 500 simultaneous SSH sessions and devices start rejecting logins. The symptom ('devices reject new logins', not 'permission denied') classifies it as connection limits — a self-inflicted outage from the automation itself.

### Connection limits: cap concurrency + back off

VTY lines are a finite resource per device, and opt-in login-block/lockout (on repeated FAILED attempts, off by default) can lock you out. Uncapped fan-out exhausts both, producing refusals that look like device faults. The fix is structural: size your concurrency to the smallest VTY capacity in the fleet, hold sessions open only as long as needed, and retry refusals with exponential backoff plus jitter instead of immediate retry storms.
*Async collector with semaphore cap + backoff + jitter* (python)

```python
# collect.py — VTY-safe fan-out across 200 hosts
# Scrapli pinned API: scrapli==2025.1.30 core drivers (see 1.1 install note).
import asyncio
import os
import random

from scrapli.driver.core import AsyncIOSXEDriver

HOSTS = [f"10.0.{i}.1" for i in range(1, 201)]
# GLOBAL in-flight pool size. Each host gets exactly ONE session from this job,
# so per-device `show users` grows by at most 1 per target — the pool size is
# NOT a per-device VTY count. Size the pool for your controller/AAA, and size
# per-device concurrency separately if a job ever opens parallel sessions
# to the SAME device.
MAX_CONCURRENT = 50
RETRIES = 3
sem = asyncio.Semaphore(MAX_CONCURRENT)

async def collect(host: str):
    async with sem:            # cap in-flight sessions — the core guardrail
        for attempt in range(RETRIES):
            try:
                async with AsyncIOSXEDriver(
                    host=host, transport="asyncssh",
                    auth_username=os.environ["LAB_USER"],
                    auth_password=os.environ["LAB_PASS"],
                    auth_strict_key=False,  # lab shortcut: skips host-key checks (MITM risk in prod)
                    timeout_socket=10, timeout_transport=15, timeout_ops=20,
                ) as conn:
                    resp = await conn.send_command("show version")
                    return host, resp.result
            except Exception as exc:  # Scrapli transport/auth/timeout all land here
                if attempt == RETRIES - 1:
                    raise RuntimeError(f"{host}: failed after {RETRIES} attempts: {exc}") from exc
                await asyncio.sleep((2 ** attempt) + random.uniform(0, 1))  # backoff + jitter

async def main():
    results = await asyncio.gather(*(collect(h) for h in HOSTS), return_exceptions=True)
    ok = [r for r in results if isinstance(r, tuple)]
    print(f"{len(ok)}/{len(HOSTS)} hosts collected")
    for r in results:
        if isinstance(r, Exception):
            print("FAILED:", r)

asyncio.run(main())
```
> **Tip:** Backoff must be exponential AND jittered: synchronized immediate retries re-open the same refusal window and make AAA rate-limiting worse.

### Auth/authz troubleshooting

Split the two: authentication asks 'are the credentials accepted?', authorization asks 'does the identity have the right to do this?'. Authentication failures point at the credential source (password/key/certificate, TACACS+/RADIUS reachability, expiry); authorization failures point at privilege level, role mapping, or token scope.
*Evidence commands on an IOS-XE device* (text)

```text
show users                      # who is logged in, on which VTY line
show tacacs                     # TACACS+ server state and key configuration
show logging | include AAA      # login success/failure records with reason
show privilege                  # current exec privilege level (authorization, not authentication)
```
1. Confirm the credential source the automation actually uses (env/vault vs hardcoded, key vs password, token vs cert).
2. Verify AAA server reachability and shared secrets (show tacacs; server logs).
3. Verify role/privilege mapping so the automation identity lands at the privilege its tasks need.
4. Verify token scope/expiry for API-based automation (401 = authentication, 403 = authorization).
5. Check enable-mode handling in the connection code — privilege escalation failures masquerade as auth failures.

### Control plane vs data plane

The exam's chat transcripts often ask 'is this a control-plane or data-plane issue?'. Control-plane evidence answers protocol-state questions (neighbors, adjacencies, installed routes); data-plane evidence answers forwarding questions (drops, blackholes, policy effects). Assurance/telemetry data tells you which side actually broke — check both before concluding.
*Verification commands for each plane* (text)

```text
# Control-plane evidence (protocol state)
show ip bgp summary             # neighbor state — Established vs Idle/Active
show ip ospf neighbor           # adjacency state
show ip route bgp               # routes actually installed in the RIB

# Data-plane evidence (forwarding)
show interfaces counters errors # drops/errors along the path
show policy-map interface GigabitEthernet0/1   # QoS/policy effects on the wire
show ip cef exact-route 10.1.1.2 10.2.2.2      # forwarding decision for one flow
```
A BGP neighbor stuck in Idle/Active with healthy interfaces is control-plane; Established neighbors with rising interface drop counters and a blackholed flow is data-plane. The automation change that caused it (bad ACL push, withdrawn route policy) is found by diffing the source of truth against the running config.

### Long-running tasks: bound every phase

A hung task is usually a missing bound somewhere: no connection timeout, no per-command timeout, paging left enabled (the device waits at '-- More --' forever), or a CPU-bound device that can't answer. Bound every phase explicitly so one unresponsive device can't stall the whole job.
*Scrapli with explicit phase timeouts* (python)

```python
# Bound every session so the await cannot stall the job (the worker thread still runs to its inner timeout — see limitation note)
# (scrapli==2025.1.30 core-driver API; timeout_* are the phase budgets)
import os

from scrapli.driver.core import IOSXEDriver

with IOSXEDriver(
    host="10.0.1.1",
    auth_username=os.environ["LAB_USER"],
    auth_password=os.environ["LAB_PASS"],
    auth_strict_key=False,   # lab shortcut — production validates host keys
    timeout_socket=30,       # TCP/SSH establishment budget
    timeout_transport=60,    # transport (prompt/exec) budget
    timeout_ops=60,          # per-operation budget — a hung 'show ...' can't block forever
) as conn:
    resp = conn.send_command("show version")
    print(resp.result)
```

### Pitfalls & exam tips

- Uncapped fan-out: the 500-session scenario is the archetypal self-inflicted outage — the fix is a semaphore sized to VTY capacity, not more devices.
- Treating VTY exhaustion as a device/CPU fault: check show users and AAA logs before blaming hardware.
- Confusing authn/authz messages: 'Permission denied' at login is authentication; a denied command after a successful login is authorization.
- Checking control-plane evidence when the question is about forwarding (or vice versa): match evidence to symptom.
- Immediate retry storms without backoff/jitter: they re-open the refusal window and worsen AAA rate limiting.
> **Warning:** Matrix items pair symptom → domain with no overlap: 'Permission denied' → auth/authz; 'reject new logins' → connection limits; 'task hangs' → long-running task; 'BGP down/route missing' → control plane; 'blackholed traffic' → data plane. Map each row, don't assume.
<details>
<summary>Worked example — single-choice: a job opens 500 simultaneous SSH sessions and devices start rejecting logins</summary>

Scenario → Reasoning → Answer. The refusals happen at the login phase, mid-job, fleet-wide — the signature of VTY line exhaustion and AAA login rate limiting triggered by the automation itself.

'Add more devices' treats the symptom as capacity shortage; wrong Python version and Git merge conflicts aren't implicated by login refusals.

Answer: cap concurrency (semaphore sized to VTY capacity) and back off with exponential retries.

</details>
<details>
<summary>Worked example — matrix: match each symptom to its diagnostic domain</summary>

Reasoning per row: 'Permission denied' occurs during credential acceptance → auth/authz. 'Devices reject new logins' occurs when sessions are already maxed → connection limits. 'Task hangs, never completes' is a bounding problem → long-running task. 'BGP neighbor down, route missing' is protocol state → control plane. 'Traffic blackholed, forwarding broken' is forwarding with healthy protocols → data plane.

Confirm with evidence: show users / AAA logs for limits, show ip bgp summary for control plane, counters/CEF lookups for data plane.

</details>

### Key takeaways

- Login failure is authentication (401, credential/cert/AAA reachability); login OK but action denied is authorization (403, privilege level, TACACS+ command authz, API scope).
- The concurrency cap is a GLOBAL pool size — this job opens one session per host, so per-device VTY load grows by one per target; keep the two quantities separate.
- Bound hangs inside the worker (conn/read timeouts, paging off) and use wait_for only as the outer deadline — it does not stop the synchronous thread.
- Control plane broken means protocol state (BGP Idle/Active, OSPF not FULL); data plane broken means forwarding (ACL counters, CEF, interface errors) while protocols stay healthy.

### Subtopic breakdown

#### Long-running tasks

A task that hangs or crawls traces to a missing bound somewhere: no connection timeout, no per-command timeout, paging left enabled (the device waits at '-- More --' forever), or a CPU-bound device that cannot answer. Measure where time is spent before assuming a code bug — the failure is usually configuration, not logic.
Bound every phase explicitly so one unresponsive device cannot stall the whole job: connection budget, per-command budget, and a task deadline (asyncio.wait_for) around each host's work. Network drivers disable paging automatically, but an explicit timeout is still mandatory.
*Per-task deadline over a small fleet — the await cannot stall the job (the worker thread still runs to its inner timeout — see limitation note)* (python)

```python
# bounded_collect.py — asyncio.wait_for bounds every host task
# LIMITATION (exam-favorite nuance): wait_for bounds the AWAIT, not the thread.
# The Netmiko call keeps running in its worker thread (holding its VTY session)
# until Netmiko's own conn_timeout fires. So bound INSIDE collect() with
# conn_timeout + per-command timeouts, use wait_for only as the outer guard,
# and prefer true async I/O (Scrapli async) when hard cancellation matters.
import asyncio
import os
from concurrent.futures import ThreadPoolExecutor
import netmiko
HOSTS = [f"10.0.{i}.1" for i in range(1, 21)]
PER_TASK_TIMEOUT = 10            # outer await deadline (seconds)
INNER_TIMEOUT = 8                # inner Netmiko budget — must be < outer, or they race

def collect(host: str) -> str:
    conn = netmiko.ConnectHandler(device_type="cisco_ios", host=host,
                                  username=os.environ["LAB_USER"],
                                  password=os.environ["LAB_PASS"],
                                  conn_timeout=INNER_TIMEOUT)
    try:
        return conn.send_command("show version", read_timeout=INNER_TIMEOUT)
    finally:
        conn.disconnect()

async def bounded_collect(executor: ThreadPoolExecutor, host: str) -> str:
    return await asyncio.wait_for(
        asyncio.get_running_loop().run_in_executor(executor, collect, host),
        timeout=PER_TASK_TIMEOUT)

async def main() -> None:
    with ThreadPoolExecutor(max_workers=10) as executor:
        results = await asyncio.gather(
            *(bounded_collect(executor, h) for h in HOSTS), return_exceptions=True)
    print(sum(isinstance(r, asyncio.TimeoutError) for r in results), "timed out")

asyncio.run(main())
```
<details>
<summary>Exam tip — worked example: 'the task hangs and never completes'</summary>

Scenario → Reasoning → Answer. Classify as long-running task first. Evidence: configured timeouts, paging state, show processes cpu on the device. Fix by bounding connection/read/per-command phases — not by restarting the device or blaming the code.

</details>

#### Authentication/authorization problems

Split the two. Authentication proves who you are (credentials, TACACS+/RADIUS, certificates); authorization decides what you may do (exec privilege level, role, token scope). 'Permission denied' at the login phase points at authentication; 'login succeeded but the command/config was denied' points at authorization.
Evidence chain: confirm the credential source the automation actually uses (env/vault vs hardcoded, key vs password, token vs cert), verify AAA server reachability and shared secrets (show tacacs; server logs), verify role/privilege mapping so the identity lands at the privilege its tasks need, and check token scope/expiry for API automation — 401 is authentication, 403 is authorization. Privilege-escalation failures in enable mode masquerade as auth failures.
*Classify the failure phase: login (authn) vs command rejection (authz)* (python)

```python
# authz_or_authn.py — where the failure occurs tells you which layer to fix.
# Classify by EXCEPTION TYPE, not by blanket-catching Exception as "authn"
# (DNS failures, timeouts and host-key errors are not authentication failures).
import os

import netmiko
from netmiko.ssh_exception import NetMikoAuthenticationException, NetMikoTimeoutException

HOST = "sw-core-01"
AUTH = {"device_type": "cisco_ios", "host": HOST,
        "username": os.environ["LAB_USER"], "password": os.environ["LAB_PASS"],
        "conn_timeout": 15}

try:
    conn = netmiko.ConnectHandler(**AUTH)
except NetMikoAuthenticationException as exc:
    print(f"AUTHENTICATION failed for {HOST}: {exc}")
    print("Fix: credential source, TACACS+ reachability/shared secret, cert validity")
except NetMikoTimeoutException as exc:
    print(f"TRANSPORT/TIMEOUT for {HOST} (not authn): {exc}")
except Exception as exc:
    print(f"OTHER failure for {HOST} - classify before fixing: {type(exc).__name__}: {exc}")
else:
    try:
        print(f"authentication OK on {HOST}")
        privilege = conn.send_command("show privilege")
        # A later denied command/config would be AUTHORIZATION, not authentication
        print("privilege:", privilege.strip())
    finally:
        conn.disconnect()
```
> **Warning:** Check enable-mode handling in the connection code before blaming credentials — privilege escalation failures masquerade as authentication failures.

#### Connection limits

Devices cap concurrent VTY sessions, and AAA servers rate-limit logins. A fan-out job that opens hundreds of simultaneous sessions exhausts both and produces refusals that look like device faults — the classic self-inflicted outage. The symptom ('devices reject new logins' mid-job, fleet-wide) classifies it as connection limits, not capacity shortage.
The fix is structural: size concurrency to the fleet's smallest VTY capacity, hold sessions open only as long as needed, and retry refusals with exponential backoff plus jitter so retries do not stampede the device. More hardware never fixes VTY exhaustion.
*Sync pool with workers sized to VTY capacity — the structural fix* (python)

```python
# vty_safe.py — cap concurrency to the fleet's smallest VTY line count
import os
from concurrent.futures import ThreadPoolExecutor

import netmiko

HOSTS = [f"10.0.{i}.1" for i in range(1, 101)]
VTY_CAPACITY = 24                     # smallest VTY line count in the fleet
MAX_WORKERS = VTY_CAPACITY - 2        # leave room for operators' sessions

def collect(host: str) -> str:
    conn = netmiko.ConnectHandler(device_type="cisco_ios", host=host,
                                  username=os.environ["LAB_USER"],
                                  password=os.environ["LAB_PASS"],
                                  conn_timeout=15)
    try:
        return conn.send_command("show version")
    finally:
        conn.disconnect()              # release the VTY line as soon as done

with ThreadPoolExecutor(max_workers=MAX_WORKERS) as pool:
    results = list(pool.map(collect, HOSTS))
print(f"{len(results)} hosts collected with <= {MAX_WORKERS} concurrent sessions")
```
> **Warning:** Check show users and AAA logs before blaming hardware — VTY exhaustion and AAA rate limiting mimic a device/CPU fault. Backoff must be exponential AND jittered.

#### Control-plane impact

Control-plane impact means routing/protocol state breaks: BGP neighbors fall to Idle/Active, OSPF adjacencies disappear, routes get withdrawn. The symptoms are topology and reachability questions — answered by protocol-state evidence: show ip bgp summary, show ip ospf neighbor, show ip route.
A BGP neighbor stuck in Idle/Active with healthy interfaces is control-plane. The automation change that caused it (bad route policy, withdrawn peer) is found by diffing the source of truth against the running config — the fix lands in the SOT, not on the device.
*Collect BGP neighbor state and flag non-Established neighbors* (python)

```python
# bgp_state.py — control-plane evidence: protocol state, not forwarding
import os

import netmiko

conn = netmiko.ConnectHandler(device_type="cisco_ios", host="sw-core-01",
                              username=os.environ["LAB_USER"],
                              password=os.environ["LAB_PASS"],
                              conn_timeout=15)
try:
    raw = conn.send_command("show ip bgp summary")
finally:
    conn.disconnect()

# The State/PfxRcd column is the last token: a number means Established;
# a word (Idle, Active, ...) means the neighbor is down.
for line in raw.splitlines():
    tokens = line.split()
    if len(tokens) >= 10 and tokens[0] != "Neighbor":
        state = tokens[-1]
        status = "Established" if state.isdigit() else state
        print(tokens[0], "->", status)
```
> **Warning:** Match evidence to symptom: protocol-state questions are control plane; throughput/drop questions are data plane. Check both before concluding.

#### Data-plane impact

Data-plane impact means forwarding breaks even when protocols look healthy: blackholed traffic, interface drops, ACLs applied wrongly. The symptoms are throughput and drop questions — answered by counters, policy match counts, and CEF/forwarding lookups.
Established neighbors with rising interface drop counters and a blackholed flow is data-plane. The evidence: show interfaces counters errors, show policy-map interface, show ip cef exact-route for one flow. As with control-plane issues, the causing change is found by diffing the SOT against the running config.
*Data-plane evidence: interface counters + CEF lookup via Netmiko* (python)

```python
# dataplane_evidence.py — forwarding questions answered with counters + CEF
import os

import netmiko

conn = netmiko.ConnectHandler(device_type="cisco_ios", host="sw-core-01",
                              username=os.environ["LAB_USER"],
                              password=os.environ["LAB_PASS"],
                              conn_timeout=15)
try:
    counters = conn.send_command("show interfaces counters errors")
    flow = conn.send_command("show ip cef exact-route 10.1.1.2 10.2.2.2")
finally:
    conn.disconnect()

# Interfaces with rising error counters explain blackholed traffic
lines = [ln for ln in counters.splitlines() if ln.strip()]
print(f"{len(lines)} counter lines captured")
print("forwarding decision for the flow:")
print(flow)
```
> **Warning:** Healthy protocols do not prove forwarding health — check counters and CEF lookups before concluding the data plane is fine.


### Hands-on lab task (Module 2 style)

> **Task — Cap concurrency and prove the devices stay healthy:** Acme's nightly assurance job must collect 'show version' from 200 lab IOS-XE hosts without exhausting VTY lines or tripping AAA rate limits. Implement an async collector capped by a semaphore, with exponential backoff plus jitter on connection refusals; run it; then verify device-side evidence that in-flight sessions never exceeded the cap and no exhaustion messages were logged.

```python
# collect.py — VTY-safe async fan-out (cap + backoff + jitter)
# Scrapli pinned API: scrapli==2025.1.30 core drivers (see 1.1).
import asyncio
import os
import random

from scrapli.driver.core import AsyncIOSXEDriver

HOSTS = [f"10.0.{i}.1" for i in range(1, 201)]
MAX_CONCURRENT = 50            # GLOBAL pool cap; 1 session per host from this job
RETRIES = 3
sem = asyncio.Semaphore(MAX_CONCURRENT)

async def collect(host: str):
    async with sem:            # cap in-flight sessions
        for attempt in range(RETRIES):
            try:
                async with AsyncIOSXEDriver(
                    host=host, transport="asyncssh",
                    auth_username=os.environ["LAB_USER"],
                    auth_password=os.environ["LAB_PASS"],
                    auth_strict_key=False,  # lab shortcut: skips host-key checks
                    timeout_socket=10, timeout_transport=15, timeout_ops=20,
                ) as conn:
                    resp = await conn.send_command("show version")
                    return host, resp.result
            except Exception as exc:
                if attempt == RETRIES - 1:
                    raise RuntimeError(f"{host}: failed after {RETRIES} attempts: {exc}") from exc
                await asyncio.sleep((2 ** attempt) + random.uniform(0, 1))  # backoff + jitter

async def main():
    results = await asyncio.gather(*(collect(h) for h in HOSTS), return_exceptions=True)
    ok = [r for r in results if isinstance(r, tuple)]
    print(f"{len(ok)}/{len(HOSTS)} hosts collected")
    for r in results:
        if isinstance(r, Exception):
            print("FAILED:", r)

if __name__ == "__main__":
    asyncio.run(main())
```

*Verification:* Run: python collect.py — prints 200/200 collected. Device-side proof: on any target, show users lists at most one new session per target during the run, and show logging | include line shows no VTY-exhaustion messages. Re-run immediately after to confirm backoff doesn't trigger a retry storm.

### Practice questions (scenario-driven)

**D1-Q15.** *(Topic 1.5 · single-choice)* An automation job opens 500 simultaneous SSH sessions and devices start rejecting logins. Most likely root cause and fix?

- A. VTY/AAA connection limits exhausted — cap concurrency and back off
- B. Wrong Python version
- C. Git merge conflict
- D. Device CPU overload — add more devices

<details>
<summary>Answer & explanation</summary>
**A.** Too many sessions exhaust VTY lines / trigger AAA login rate limiting — a self-inflicted outage. Cap concurrency (semaphore) and back off.
</details>

**D1-Q16.** *(Topic 1.5 · matrix)* Match each symptom to its diagnostic domain:

| Requirement | Data-plane | Long-running task | Control-plane | Auth/authz | Connection limits |
|---|---|---|---|---|---|
| BGP neighbor down, route missing |  |  |  |  |  |
| Devices reject new logins |  |  |  |  |  |
| Task hangs, never completes |  |  |  |  |  |
| Traffic blackholed, forwarding broken |  |  |  |  |  |
| "Permission denied" on login |  |  |  |  |  |

<details>
<summary>Answer & explanation</summary>
**"Permission denied" on login → Auth/authz; Devices reject new logins → Connection limits; Task hangs, never completes → Long-running task; BGP neighbor down, route missing → Control-plane; Traffic blackholed, forwarding broken → Data-plane.** Permission denied → auth/authz. Reject new logins → connection limits. Task hangs → long-running task. BGP down/route missing → control-plane. Blackholed traffic → data-plane. Use assurance/telemetry data to confirm.
</details>

**D1-Q21.** *(Topic 1.5 · single-choice)* An automation job logs in successfully and can run show commands, but configure terminal is rejected by TACACS+ command authorization. Which domain is this, and what is the structural fix?

- A. Authentication — rotate the expired password
- B. Data plane — an ACL is dropping the session traffic
- C. Authorization — the identity authenticated but lacks the permitted action; assign exec privilege 15 / the correct TACACS+ set or API scope
- D. Connection limits — VTY lines are full; cap concurrency below the VTY count

<details>
<summary>Answer & explanation</summary>
**C.** Login succeeded (authentication passed); the ACTION was denied, which is authorization. Fix the privilege/TACACS+ command authorization or API scope — rotating credentials and tuning concurrency do not address a denied command.
</details>

**D1-Q22.** *(Topic 1.5 · multiple-answer)* Which mechanisms bound a long-running or hung network automation task? (Select all that apply)

- A. Disable terminal paging (--More--) so a pager cannot stall the read
- B. Raise the thread pool until all 800 hosts run at once and remove timeouts so slow devices finish
- C. Explicit connection and per-command timeouts inside the worker (conn_timeout/read budgets)
- D. asyncio.wait_for as the outer deadline PLUS inner device-call timeouts (wait_for alone does not stop the worker thread)

<details>
<summary>Answer & explanation</summary>
**A, C, D.** Bound every phase: connect timeout, command/read timeout, paging off. wait_for bounds the await only — the synchronous thread keeps running (holding its VTY) until its own inner timeout fires, so the inner budgets must be shorter than the outer deadline. Removing timeouts and unbounded fan-out make hangs worse.
</details>

> **Summary:** Classify the symptom into its failure domain (long-running task, authn/authz, connection limits, control plane, data plane), collect the matching evidence, and fix that layer: bound timeouts, verify AAA role/privilege, cap concurrency with backoff+jitter, or check protocol vs forwarding state.

---

## Topic 1.6 — Design a network automation solution that leverages AI

Mental model: ask what the AI must DO, not what model to buy. Acting on the network requires callable MCP tools with validated inputs and least-privilege scope; answering questions requires grounded retrieval (RAG); and no design may combine private data, untrusted content, and an exfiltration channel in one agent.

The exam asks you to design automation solutions that use AI in one or more of three ways: agentic capabilities (an LLM reasons and calls tools to act on the network), conversational interfaces (natural language mapped to automation actions), and/or data processing (AI extracting/summarizing operational data for decisions). The concrete implementation hook is MCP servers (topic 2.4), which expose network-automation actions to LLMs with authentication, elicitation, auditing, metadata, and structured I/O — plus guardrails that keep the design safe.

*Why it matters:* This is the new v1.2 focus. Items 1.6 are single-choice (which design enables action), multiple-answer (guardrails), drag-and-drop matching (MCP capability → purpose), and single-choice (which capability matters for auditing) — D1-Q17..Q20.

### Key concepts

- **Agentic capabilities** — The LLM runs in an observe → reason → act loop: it selects and calls tools (device APIs, NaC, CLI via the automation systems) to carry multi-step work, rather than only answering questions. Tool access is what turns a chatbot into an agent.
- **Conversational interfaces** — A natural-language front-end (chat or CLI) that maps user intents to automation actions and returns structured results conversationally. The interface translates intent; the tools execute.
- **Data processing** — AI over operational data (telemetry, logs, CLI output) for summarization, classification, and extraction that feeds decisions — often grounded by retrieval so answers cite authoritative data instead of model memory.
- **MCP primitives** — Tools (actions the LLM can call), resources (data exposed by URI), and prompts (templates) are the three things an MCP server exposes to an MCP client (the LLM host). Full implementation lives in Domain 2.0 topic 2.4.
- **MCP server features required by the blueprint (2.4.a–e; protocol primitives are tools/resources/prompts)** — Authentication/authorization (who may call a tool), elicitation (gather missing input from the user mid-call instead of failing), logging/auditing (record every call), custom metadata (carry context between client/server), structured I/O (validated shaped inputs/outputs). Memorize the capability → purpose mapping — it is a common matching item.
- **Guardrails** — Validate tool inputs, constrain scope (least privilege: allowlists of devices/actions), require human approval for destructive operations, and audit every call. Guardrails are the difference between a demo agent and a production one.
- **Lethal trifecta** — A single agent that holds private data AND processes untrusted content AND can communicate externally is the prompt-injection exfiltration risk you must avoid — split the agent or remove one leg. It is the classic wrong answer in guardrail items.
- **RAG over network data** — Retrieval-augmented generation: retrieve relevant runbooks, YANG models, and device facts into the prompt so answers are grounded in authoritative data rather than model memory — reducing hallucinated commands.
- **Evaluation** — Run golden tasks (known intents → expected tool calls/outputs) and measure tool-call correctness before exposing tools in production. An unevaluated agent is an unaudited risk.
- **Embeddings and RAG in 60 seconds** — An embedding model turns text into a vector; similar texts land near each other, so retrieve() cosine-matches the query vector against runbook vectors and injects the top chunks as context (RAG). MCP exposes three primitive kinds: tools (model calls them), resources (app-controlled read-only data by URI), prompts (user-selected templates).

### Installation & setup — MCP Python SDK

1. **Install the MCP Python SDK (pip)**

```bash
python3 -m pip install "mcp[cli]>=1,<2"  # v1 API: mcp.server.fastmcp (2.x renamed it)
```

*Official python-sdk (modelcontextprotocol/python-sdk); the cli extra adds the `mcp` command (mcp dev / mcp run / mcp install). Requires Python 3.11+.*

2. **Verify**

```bash
python3 -c "import mcp; print('MCP SDK OK')"
```

*FastMCP 1.0 ships inside the SDK (mcp.server.fastmcp) — the course examples target that API.*


### Installation & setup — FastMCP (standalone)

1. **Install FastMCP (pip) (demoted: course uses SDK-bundled FastMCP)**

```bash
python3 -m # (standalone fastmcp package NOT used by this course - see MCP SDK step)
```

*The maintained standalone successor to FastMCP 1.0 (fastmcp.org); use it when building new servers outside the SDK's bundled API.*

2. **Verify**

```bash
python3 -c "import fastmcp; print('FastMCP OK')"
```

*FastMCP handles connection management, protocol compliance, and message routing.*


### Installation & setup — OpenAI Python SDK (LLM client)

1. **Install the OpenAI Python SDK (pip)**

```bash
python3 -m pip install openai
```

*LLM client library for the agent/conversational/data-processing examples; the API key is read from the OPENAI_API_KEY environment variable.*

2. **Verify**

```bash
python3 -c "import openai; print('openai OK')"
```

*client.chat.completions.create(...) with tools= is the intent→tool-call shape used in the examples.*


### How AI-assisted automation works

An AI-leveraging automation solution is designed around what the AI must do. The exam names three roles, and a scenario may demand one or several of them:
- Agentic capabilities — the LLM reasons and calls tools to act on the network (read state, apply changes), in an observe → reason → act loop.
- Conversational interfaces — a natural-language front-end that maps intents to automation actions and reports results conversationally.
- Data processing — AI extracts/summarizes operational data (telemetry, logs, CLI output) to inform decisions.
The mechanics are uniform: the LLM never touches devices directly. It calls tools exposed by an MCP server; the server validates inputs, enforces scope, audits the call, executes the underlying automation (API/CLI/NaC), and returns structured output the agent reasons over. Destructive actions add a human approval step (elicitation) before execution.

### Reference architecture: MCP server + agent loop

1. Define the intents users will express (read state, summarize, change config).
2. Map each intent to a concrete automation action (API call, NaC apply, CLI command).
3. Expose the actions as MCP tools with authentication and validated structured I/O (2.4.a, 2.4.e).
4. Constrain scope: allowlists of devices/actions (least privilege) and refuse out-of-scope calls.
5. Log/audit every invocation (2.4.c) so agent activity against the network is accountable.
6. Surface structured results through the conversational interface, and evaluate golden tasks before production.
*Design-level MCP server: one validated, audited tool* (python)

```python
# netops_mcp.py — MCP server exposing a validated, audited tool (implementation drills in 2.4)
import logging
import os

import netmiko
from mcp.server.fastmcp import FastMCP

logging.basicConfig(filename="audit.log", level=logging.INFO,
                    format="%(asctime)s %(levelname)s %(message)s")
logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
audit = logging.getLogger("mcp-audit")  # without this handler, audit.info() is silently dropped

ALLOWED_DEVICES = {"sw-core-01", "sw-core-02"}   # least-privilege scope
mcp = FastMCP("netops")

@mcp.tool()
def get_device_state(device: str) -> str:
    """Read-only: return raw 'show version' output for an allowed device."""
    if device not in ALLOWED_DEVICES:
        raise ValueError(f"device {device!r} is out of scope")
    audit.info("tool=get_device_state device=%s", device)   # 2.4.c auditing
    conn = netmiko.ConnectHandler(device_type="cisco_ios", host=device,
                                  username=os.environ["LAB_USER"],
                                  password=os.environ["LAB_PASS"],
                                  conn_timeout=30)
    try:
        return {"device": device, "show_version": conn.send_command("show version")}  # structured output (2.4.e)            # 2.4.e structured output upstream
    finally:
        conn.disconnect()

if __name__ == "__main__":
    mcp.run(transport="stdio")
```
In the Acme scenario, the team wants an assistant that reads device state and can apply a config change on request — that design is exactly an MCP server exposing tools the LLM calls, with validation and auditing; static docs, hand-edited configs, or command spreadsheets give the LLM nothing to call.

### Conversational interface & RAG over network data

The conversational layer maps intents to tools; the grounding layer (RAG) maps questions to authoritative data. Retrieve relevant runbooks, model definitions, and device facts into the prompt so answers are grounded — this is the 'data processing' role and the main defense against hallucinated commands.
*Ground answers in authoritative data (retrieval)* (python)

```python
# Grounding: retrieve relevant runbook/model chunks instead of trusting model memory
import json

# pip install sentence-transformers  (first run downloads all-MiniLM-L6-v2 from the Hub - needs internet)
# create runbooks.json first: [{"text": "...", "source": "runbook-bgp.md"}, ...]
from sentence_transformers import SentenceTransformer

model = SentenceTransformer("all-MiniLM-L6-v2")
docs = json.load(open("runbooks.json"))           # [{"text": ..., "source": ...}, ...]
embeddings = model.encode([d["text"] for d in docs], normalize_embeddings=True)

def retrieve(query: str, k: int = 3):
    scores = model.encode(query, normalize_embeddings=True) @ embeddings.T
    return [docs[i] for i in scores.argsort()[-k:][::-1]]

# The agent prompts with retrieved context:
# context = retrieve("IOS-XE BGP neighbor stuck in Idle")  -> grounded answer
```
> **Tip:** Elicitation (2.4.b) is a feature, not a failure: when the user's intent is missing an argument (which device?), the server asks for it mid-call rather than erroring out.

### Guardrails & the lethal trifecta

Guardrails make the agent safe to point at production: validate every tool input, constrain scope to allowlists, gate destructive operations behind human approval, and audit every call. The anti-pattern to recognize is the lethal trifecta — one agent holding private data while processing untrusted content and communicating externally, which enables prompt-injection-driven exfiltration.
*Write tool gated by scope + human approval* (python)

```python
# apply_change.py — the destructive counterpart, gated by two guardrails
import logging

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
audit = logging.getLogger("mcp-audit")  # without this handler, audit.info() is silently dropped
ALLOWED_DEVICES = {"sw-core-01", "sw-core-02"}

def apply_change(device: str, template_id: str, approved_by: str | None) -> str:
    """Refused unless the device is in scope AND a human approver is named."""
    if device not in ALLOWED_DEVICES:
        raise PermissionError(f"{device!r} out of scope (least privilege)")
    if not approved_by:
        raise PermissionError("destructive changes require a human approver (elicit first)")
    audit.info("tool=apply_change device=%s template=%s approved_by=%s",
               device, template_id, approved_by)
    return f"queued change {template_id} on {device} for {approved_by}"
```
> **Warning:** Never let one agent combine private-data access + untrusted content + external communication. Split responsibilities or remove a leg — that combination is the wrong answer in every guardrail item.

### Common pitfalls

- Letting the LLM generate raw CLI with no validation gate — every action must pass structured, validated tool I/O.
- One agent with all three trifecta legs (private data + untrusted content + external comms).
- Skipping audit logging: without 2.4.c you can't answer 'what did the agent do to the network?'.
- Exposing tools without evaluating golden tasks first — correctness is measured, not assumed.
- Stuffing all documentation into the prompt instead of retrieving relevant chunks (RAG).
- Treating elicitation as an error path instead of a mid-call clarification mechanism.
> **Tip:** Design items reward the option that says 'tools the LLM can call, with validation and auditing' — action requires tool access, and safety requires the guardrail trio (validate, constrain, log).

### Exam tips

- 'Enable the LLM to act on the network' → MCP server exposing network-automation tools the LLM can call.
- 'Most important for auditing agent activity' → logging/auditing of activity (2.4.c) — not metadata, elicitation, or structured I/O.
- Memorize the capability → purpose mapping: auth/authz → who may call; elicitation → gather missing input mid-call; logging → record every call; metadata → carry context client/server; structured I/O → shape data.
- Guardrail multiple-answer items always exclude the trifecta option.
<details>
<summary>Worked example — single-choice: an LLM assistant must read device state and apply config changes on request; a security reviewer warns about the lethal trifecta</summary>

Scenario → Reasoning → Answer. Acting on the network requires the LLM to call tools; the standard mechanism is an MCP server exposing tools with auth, validated inputs, least-privilege scope, and audit logging.

A static FAQ, hand-edited configs, or a command spreadsheet expose nothing callable — they cannot give the LLM agency. Guardrails (validate/constrain/log) answer the reviewer's warning, and the trifecta is avoided by design.

Answer: an MCP server exposing network-automation tools that the LLM can call, with validation + auditing.

</details>
<details>
<summary>Worked example — multiple-answer + matching: guardrails and MCP capability purposes</summary>

Guardrails (select all): validate tool inputs, constrain tool scope (least privilege), log/audit every call — all correct. 'Allow private-data access + untrusted content + external comms in one agent' is the lethal trifecta to avoid.

Matching: 2.4.a auth/authz → control who may call the tool; 2.4.b elicitation → gather missing input mid-call; 2.4.c logging → record every call for accountability; 2.4.d metadata → carry context between client/server; 2.4.e structured I/O → shape data inputs/outputs.

</details>

### Key takeaways

- Agency requires callable tools (MCP server), not retrieved documents: RAG grounds answers, tools let an LLM act.
- 2.4.a–e map to distinct jobs: authn/authz, elicitation (mid-call human input), logging/auditing, custom metadata, structured I/O — auditing questions answer with logging/auditing.
- Break the lethal trifecta: never combine private-data access, untrusted content ingestion, and outbound exfiltration in one agent.
- Destructive tools need allowlists, validated schemas, human approval (a separate host approval control — elicitation itself gathers missing input, it is not the approval mechanism), and an audit record for every invocation — denials included.

### Subtopic breakdown

#### Agentic capabilities

Agentic capabilities mean the LLM runs in an observe → reason → act loop: it selects and calls tools (device APIs, NaC, CLI via the automation systems) to carry multi-step work, rather than only answering questions. Tool access is what turns a chatbot into an agent — static docs, hand-edited configs, and command spreadsheets expose nothing callable and cannot give the LLM agency.
The mechanics are uniform: the LLM never touches devices directly. It calls tools exposed by an MCP server; the server validates inputs, enforces least-privilege scope, audits the call, executes the underlying automation, and returns structured output the agent reasons over. Destructive actions add a human approval step (elicitation) before execution.
*MCP client session — discover the exposed tools, then call one (SDK 1.x API)* (python)

```python
# agent_loop.py — MCP client: list tools, then invoke one
import asyncio

from mcp import ClientSession, StdioServerParameters
from mcp.client.stdio import stdio_client

SERVER = StdioServerParameters(command="python", args=["netops_mcp.py"])

async def main() -> None:
    async with stdio_client(SERVER) as (read, write):
        async with ClientSession(read, write) as session:
            await session.initialize()
            tools = await session.list_tools()
            print("exposed tools:", [t.name for t in tools.tools])
            result = await session.call_tool("get_device_state",
                                             arguments={"device": "sw-core-01"})
            print("structured output:", result.content[0].text[:80])

asyncio.run(main())
```
> **Warning:** 'Enable the LLM to act on the network' → an MCP server exposing network-automation tools the LLM can call. Options with only static content cannot provide agency.

#### Conversational interfaces

A conversational interface is a natural-language front-end (chat or CLI) that maps user intents to automation actions and returns structured results conversationally. The interface translates intent; the tools execute. Intents map to concrete actions — API calls, NaC applies, CLI commands — exposed as callable tools with validated structured I/O.
When the user's intent is missing an argument (which device?), elicitation gathers it mid-call instead of failing — a feature, not an error path. Function schemas give the model the exact argument shape, so the conversation resolves to a validated tool call rather than free-text CLI.
*Map a user intent to a structured tool call with function schemas* (python)

```python
# intent_to_tool.py — conversational layer: NL intent -> structured tool call
from openai import OpenAI

client = OpenAI()                       # API key comes from OPENAI_API_KEY env

TOOLS = [{
    "type": "function",
    "function": {
        "name": "get_device_state",
        "description": "Read-only 'show version' for an allowlisted device",
        "parameters": {
            "type": "object",
            "properties": {"device": {"type": "string"}},
            "required": ["device"],
        },
    },
}]

def route(user_text: str) -> str:
    response = client.chat.completions.create(
        model="gpt-4o-mini",
        messages=[{"role": "user", "content": user_text}],
        tools=TOOLS,
    )
    call = response.choices[0].message.tool_calls[0].function
    return f"{call.name}({call.arguments})"   # executed by the MCP server

print(route("show me version info for sw-core-01"))
```
> **Warning:** Without tool access the interface is a chatbot, not an agent — intents must resolve to callable actions with validated structured I/O.

#### Data processing

Data processing means AI over operational data — telemetry, logs, CLI output — for summarization, classification, and extraction that feeds decisions. The output is structured and feeds the automation workflow: classify events, extract facts, summarize state, then act.
Ground answers with retrieval (RAG): retrieve relevant runbooks, YANG models, and device facts into the prompt so answers cite authoritative data instead of model memory. Stuffing all documentation into the prompt instead of retrieving relevant chunks is the classic wrong answer — retrieval is the main defense against hallucinated commands.
*Classify device-log events with an LLM — structured extraction feeding decisions* (python)

```python
# log_triage.py — data processing: extract events, classify, feed the workflow
from openai import OpenAI

client = OpenAI()

RAW_LOG = (
    "%SYS-5-CONFIG_I: Configured from console by console\n"
    "%LINK-3-UPDOWN: Interface GigabitEthernet0/1, changed state to down\n"
    "%BGP-5-ADJCHANGE: neighbor 10.0.254.10 Down Neighbor down\n"
)

def extract_events(raw: str) -> list[str]:
    return [line.strip() for line in raw.splitlines() if line.strip()]

events = extract_events(RAW_LOG)
prompt = ("Classify each event as control-plane or data-plane, one line each:\n"
          + "\n".join(events))
answer = client.chat.completions.create(
    model="gpt-4o-mini",
    messages=[{"role": "user", "content": prompt}],
).choices[0].message.content
print(answer)
```
> **Warning:** An unevaluated agent is an unaudited risk — run golden tasks (known intents → expected tool calls/outputs) and measure tool-call correctness before exposing tools in production.


### Hands-on lab task (Module 2 style)

> **Task — Ship a validated, audited MCP tool:** Acme wants its LLM assistant to read device state through an MCP server — but the security reviewer requires validation, least-privilege scope, and audit logging. Install the MCP server dependencies, write a FastMCP server exposing a validated read-only tool scoped to an allowlist with audit logging, prove the scope guardrail rejects an out-of-scope device, and confirm exactly one audit line per invocation.

```bash
# 1) Dependencies for the MCP server + device access
pip install "mcp[cli]>=1,<2" netmiko
export LAB_USER=labadmin LAB_PASS=labpass   # credentials from env, never literals
# 2) netops_mcp.py — validated, audited, allowlisted read-only tool
cat > netops_mcp.py <<'EOF'
import logging, os

import netmiko
from mcp.server.fastmcp import FastMCP

logging.basicConfig(filename="audit.log", level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
audit = logging.getLogger("mcp-audit")  # without this handler, audit.info() is silently dropped
ALLOWED_DEVICES = {"sw-core-01"}   # least-privilege scope
mcp = FastMCP("netops")

@mcp.tool()
def get_device_state(device: str) -> str:
    """Read-only: raw 'show version' for an allowed device."""
    # Audit EVERY invocation first (denials included), then enforce scope:
    audit.info("tool=get_device_state device=%s outcome=%s", device,
               "allowed" if device in ALLOWED_DEVICES else "denied_out_of_scope")
    if device not in ALLOWED_DEVICES:
        raise ValueError(f"device {device!r} is out of scope")
    conn = netmiko.ConnectHandler(device_type="cisco_ios", host=device, username=os.environ["LAB_USER"],
                                  password=os.environ["LAB_PASS"], conn_timeout=30)
    try:
        return {"device": device, "show_version": conn.send_command("show version")}  # structured output (2.4.e)
    finally:
        conn.disconnect()

if __name__ == "__main__":
    mcp.run(transport="stdio")
EOF
# 3) Prove the scope guardrail: out-of-scope device must be rejected
python -c "import netops_mcp as srv
try:
    srv.get_device_state('sw-core-99')
    print('FAIL: out-of-scope device accepted')
except ValueError as e:
    print('OK: rejected ->', e)"
# 4) Audit evidence: exactly one log line per invocation (including the Step-3 denial)
grep -c "tool=get_device_state" audit.log
```

*Verification:* Step 3 prints 'OK: rejected -> device 'sw-core-99' is out of scope'. A call against a reachable lab device returns 'show version' output and appends exactly one line to audit.log (grep -c increments by 1 per invocation). MCP client smoke test: npx @modelcontextprotocol/inspector python netops_mcp.py lists the tool.

### Practice questions (scenario-driven)

**D1-Q17.** *(Topic 1.6 · single-choice)* Which design enables an LLM to act on the network (not just answer questions)?

- A. Hand-edited device configs
- B. An MCP server exposing network-automation tools the LLM can call, with validation + auditing
- C. A static FAQ document
- D. A spreadsheet of commands

<details>
<summary>Answer & explanation</summary>
**B.** Agentic capability requires the LLM to call tools. An MCP server exposes actions as tools (auth, structured I/O, auditing) so the LLM can act.
</details>

**D1-Q18.** *(Topic 1.6 · multiple-answer)* Which are key safety guardrails for an agentic automation solution? (Select all that apply)

- A. Allow private-data access + untrusted content + external comms in one agent
- B. Validate tool inputs
- C. Constrain tool scope (least privilege)
- D. Log/audit every call

<details>
<summary>Answer & explanation</summary>
**B, C, D.** Guardrails: validate inputs, constrain scope, log/audit. D is the "lethal trifecta" you must avoid, not a guardrail.
</details>

**D1-Q19.** *(Topic 1.6 · drag-and-drop)* Match each MCP capability (topic 2.4) to its purpose:

Options: record every call for accountability · gather missing input mid-call · shape data inputs/outputs · carry context between client/server · control who may call the tool

<details>
<summary>Answer & explanation</summary>
**2.4.a Authentication/Authorization → control who may call the tool; 2.4.b Elicitations → gather missing input mid-call; 2.4.c Logging/Auditing → record every call for accountability; 2.4.d Custom metadata → carry context between client/server; 2.4.e Structured I/O → shape data inputs/outputs.** 2.4.a → control who may call; 2.4.b → gather missing input mid-call; 2.4.c → record every call for accountability; 2.4.d → carry context client/server; 2.4.e → shape data I/O. This mapping is the heart of topic 2.4.
</details>

**D1-Q20.** *(Topic 1.6 · single-choice)* Which MCP server capability is most important for auditing agent activity against the network?

- A. Structured data inputs/outputs
- B. Elicitations
- C. Logging/auditing of activity
- D. Custom metadata between client/server

<details>
<summary>Answer & explanation</summary>
**C.** Logging/auditing of activity (topic 2.4.c) records every agent/tool call for accountability. Custom metadata carries context; elicitation gathers input; structured I/O shapes data — auditing specifically is logging.
</details>

**D1-Q23.** *(Topic 1.6 · single-choice)* An operations chatbot answers BGP troubleshooting questions from model memory and invents CLI syntax that does not exist. Which design change grounds its answers in authoritative sources?

- A. Give the LLM direct SSH write access so it can check devices itself
- B. Remove audit logging so answers are generated faster
- C. Retrieve relevant runbook/model chunks and inject them as context (RAG), keeping answers grounded in authored sources
- D. Increase the context window and instruct the model to be more careful

<details>
<summary>Answer & explanation</summary>
**C.** Retrieval-augmented generation grounds answers in retrieved authoritative chunks (runbooks, YANG models, device facts) instead of unverified model memory. Direct write access widens blast radius, and a bigger window does not supply missing facts.
</details>

**D1-Q24.** *(Topic 1.6 · single-choice)* Operators type "show BGP peers on nyc-sw-01" into chat and expect one validated, structured tool invocation — not free-text advice. Which component provides this?

- A. A scheduled cron collector that emails a daily report
- B. A static runbook PDF linked from the chat window
- C. A RAG document store by itself, with no tools
- D. A conversational interface that maps natural-language intent onto typed MCP tool schemas

<details>
<summary>Answer & explanation</summary>
**D.** The conversational-interface role translates operator intent into structured tool calls against validated schemas. RAG alone answers questions but cannot act; a cron report and a PDF neither parse intent nor invoke tools.
</details>

> **Summary:** Design AI solutions around what the AI must do: agentic capabilities via MCP-exposed tools (auth, validated inputs, least-privilege scope, audit logging), conversational interfaces mapping intents to actions, and RAG-grounded data processing — with guardrails that exclude the lethal trifecta and evaluation before production.

---
