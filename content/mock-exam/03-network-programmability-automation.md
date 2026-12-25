# Mock Exam — Domain 3.0 Network Programmability & Automation (25%)

A scenario-driven question bank mirroring the real CCIE Automation Module 1 item types:
**single-choice, multiple-answer, drag-and-drop, and matrix decision tables.** Attempt all questions
first (no going back, as in the real exam), then check the answer key at the bottom. Each question
references the topic it covers so you can jump back to the course for review.

> **Shared scenario (Domain 3):** *Acme Corp's network team automates against Cisco APIs (ACI, Catalyst
> Center, Secure FMC, Splunk, Catalyst SD-WAN), configures an IOS XE fleet from a source of truth,
> verifies health with pyATS, and streams telemetry to a Telegraf+Grafana stack. A CTO email and chat
> transcripts evolve question-by-question. Several answer options will look plausible — resolve them by
> combining the scenario with the business and technical requirements, not by recall.*

---

### Questions

**D3-Q1.** *(Topic 3.1 · single-choice)* Which library wraps the Catalyst Center REST APIs and handles
rate-limit/token refresh automatically?
- A. Cobra SDK
- B. catalystcentersdk
- C. splunk-sdk
- D. pyaci

**D3-Q2.** *(Topic 3.1 · multiple-answer)* Which are valid troubleshooting steps for a failing Cisco API
script? *(Select all that apply)*
- A. Verify credentials are read from env vars (not hardcoded)
- B. Check whether the failure is auth vs rate-limit vs token expiry
- C. Rely on the SDK's automatic rate-limit/token handling where available
- D. Hand-edit the device config to bypass the API

**D3-Q3.** *(Topic 3.1 · matrix)* Tick the correct SDK/library for each Cisco platform:

| Platform | Cobra/pyaci | catalystcentersdk | splunk-sdk | FMC REST API |
|---|---|---|---|---|
| Cisco ACI (APIC) | | | | |
| Cisco Catalyst Center | | | | |
| Splunk Enterprise | | | | |
| Cisco Secure Firewall Management Center | | | | |

**D3-Q4.** *(Topic 3.2 · single-choice)* Which tool provides diff/commit/rollback for IOS XE config
changes?
- A. Netmiko
- B. NAPALM
- C. argparse
- D. splunk-sdk

**D3-Q5.** *(Topic 3.2 · matrix)* Tick the correct IOS XE component for each requirement:

| Requirement | Interfaces | Static routes | VLANs | ACLs | BGP peering |
|---|---|---|---|---|---|
| Create a new access VLAN | | | | | |
| Block a specific subnet | | | | | |
| Establish a BGP session with a peer | | | | | |
| Add a route to a remote prefix | | | | | |

**D3-Q6.** *(Topic 3.2 · drag-and-drop)* Arrange the IOS XE automation workflow in correct order:
```
[ ] Commit with rollback available
[ ] Read desired config from source of truth (NetBox/YANG)
[ ] Generate candidate config (diff)
[ ] Validate (lint/dry-run)
```

**D3-Q7.** *(Topic 3.3 · single-choice)* Which pyATS component converts unstructured CLI output into
structured data?
- A. AEtest
- B. Genie
- C. Testbed file
- D. NAPALM

**D3-Q8.** *(Topic 3.3 · multiple-answer)* Which are correct pyATS facts? *(Select all that apply)*
- A. A testbed file is YAML describing devices/credentials/OS
- B. AEtest is used to develop/execute test jobs and scripts
- C. Genie parses CLI output into structured data
- D. pyATS requires the device to run SNMP only

**D3-Q9.** *(Topic 3.3 · matrix)* Tick the correct pyATS component for each task:

| Task | Testbed file | Genie | AEtest |
|---|---|---|---|
| Describe devices/credentials/OS in YAML | | | |
| Convert CLI output to structured data | | | |
| Develop/execute test jobs to verify health | | | |

**D3-Q10.** *(Topic 3.4 · single-choice)* Which telemetry interface works when the device is behind NAT/
firewall with no inbound ports?
- A. gNMI dial-in
- B. gRPC dial-out
- C. SNMP polling
- D. CLI scraping

**D3-Q11.** *(Topic 3.4 · matrix)* Tick the correct telemetry interface for each requirement:

| Requirement | gNMI dial-in | gRPC dial-out | NETCONF dial-in |
|---|---|---|---|
| Collector connects to device | | | |
| Device connects to collector (behind NAT) | | | |
| NETCONF-based subscription | | | |

**D3-Q12.** *(Topic 3.4 · single-choice)* Which gNMI RPC is the telemetry (Subscribe) operation?
- A. Capabilities
- B. Get
- C. Set
- D. Subscribe

**D3-Q13.** *(Topic 3.5 · single-choice)* Which stack receives the telemetry stream and stores it for
Grafana dashboards?
- A. Cobra SDK
- B. Telegraf (cisco_telemetry_mdt) → InfluxDB → Grafana
- C. splunk-sdk
- D. pyATS

**D3-Q14.** *(Topic 3.5 · multiple-answer)* Which are correct MDT subscription facts? *(Select all that
apply)*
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

**D3-Q16.** *(Topic 3.5 · single-choice)* What does the Telegraf `cisco_telemetry_mdt` input module do?
- A. Sends CLI commands to the device
- B. Receives the telemetry stream and stores it (e.g. in InfluxDB)
- C. Parses YANG models into Python objects
- D. Replaces SNMP polling on the device

<details>
<summary>(hidden — answers at bottom)</summary>
</details>

**D3-Q17.** *(Topic 3.1 · single-choice)* Which SDK is used for Cisco ACI (APIC) automation?
- A. catalystcentersdk
- B. Cobra SDK / pyaci
- C. splunk-sdk
- D. NAPALM

**D3-Q18.** *(Topic 3.2 · multiple-answer)* Which are valid IOS XE automation components (3.2.a–g)?
*(Select all that apply)*
- A. Interfaces and static routes
- B. VLANs and access control lists
- C. BGP peering and routing tables
- D. Kubernetes deployment tasks

<details>
<summary>(hidden — answers at bottom)</summary>
</details>

**D3-Q19.** *(Topic 3.4 · multiple-answer)* Which are correct model-driven telemetry facts? *(Select all
that apply)*
- A. MDT replaces SNMP polling by pushing structured updates
- B. gNMI dial-in means the collector connects to the device
- C. gRPC dial-out means the device connects to the collector
- D. Telemetry requires the device to run CLI scraping only

**D3-Q20.** *(Topic 3.5 · matrix)* Tick the correct MDT subscription element for each need:

| Need | YANG model | XPath filter | Encoding | Frequency |
|---|---|---|---|---|
| Locate the CPU metric element | | | | |
| Select which metrics to stream | | | | |
| Choose wire encoding for gRPC | | | | |
| Control how often updates arrive | | | | |

---

## Answer Key

| Q | Type | Answer | Topic | Explanation |
|---|---|---|---|---|
| D3-Q1 | single | **B** | 3.1 | `catalystcentersdk` wraps all Catalyst Center REST APIs, reads credentials from env vars, handles rate-limit responses automatically, and refreshes tokens when invalid. Cobra/pyaci are ACI; splunk-sdk is Splunk. |
| D3-Q2 | multi | **A, B, C** | 3.1 | Troubleshoot by isolating the layer (auth/rate-limit/token), using env-var credentials, and leveraging SDK auto-handling. D is wrong — hand-editing bypasses the API and increases drift. |
| D3-Q3 | matrix | ACI → Cobra/pyaci; Catalyst Center → catalystcentersdk; Splunk → splunk-sdk; Secure FMC → FMC REST API | 3.1 | Match each platform to its SDK/library: Cobra/pyaci (ACI), catalystcentersdk (Catalyst Center), splunk-sdk (Splunk), FMC REST API (Secure FMC). |
| D3-Q4 | single | **B** | 3.2 | NAPALM provides a common API with diff/commit/rollback across vendors (including IOS). Netmiko is a connection library (no commit semantics); argparse is CLI parsing; splunk-sdk is Splunk. |
| D3-Q5 | matrix | New access VLAN → VLANs; block subnet → ACLs; BGP session → BGP peering; route to prefix → static routes | 3.2 | VLANs (3.2.c), ACLs (3.2.d), BGP peering (3.2.e), static routes (3.2.b) each address one requirement. |
| D3-Q6 | drag | **Read config from source of truth → Generate candidate config (diff) → Validate → Commit with rollback** | 3.2 | Source of truth drives the config; generate a diff, validate, then commit with rollback available. Validation gates the commit. |
| D3-Q7 | single | **B** | 3.3 | Genie is the parser/models library that converts CLI output to structured data (`parse()`, `learn()`, `api()`). AEtest is the test structure; the testbed file describes devices; NAPALM is an abstraction library (not pyATS). |
| D3-Q8 | multi | **A, B, C** | 3.3 | Testbed = YAML device description; AEtest = test jobs/scripts; Genie = CLI→structured-data. D is wrong — pyATS connects via CLI/SSH (or APIs), not SNMP-only. |
| D3-Q9 | matrix | Describe devices → testbed file; CLI→structured data → Genie; develop/execute tests → AEtest | 3.3 | Testbed file describes devices/credentials/OS; Genie parses CLI output; AEtest develops/executes test jobs. |
| D3-Q10 | single | **B** | 3.4 | gRPC dial-out lets the **device** open the session to the collector (device → collector), so devices behind NAT/firewall need no inbound ports. gNMI dial-in requires the collector to reach the device inbound. |
| D3-Q11 | matrix | Collector→device → gNMI dial-in; device→collector (NAT) → gRPC dial-out; NETCONF subscription → NETCONF dial-in | 3.4 | Dial-in = collector connects to device; dial-out = device connects to collector (behind NAT); NETCONF-based subscription uses NETCONF dial-in. |
| D3-Q12 | single | **D** | 3.4 | Telemetry is the **Subscribe** RPC in the gNMI surface (Capabilities, Get, Set, Subscribe). |
| D3-Q13 | single | **B** | 3.5 | The TIG stack (Telegraf, InfluxDB, Grafana): Telegraf's `cisco_telemetry_mdt` input receives the stream and stores it in InfluxDB; Grafana renders dashboards. |
| D3-Q14 | multi | **A, B, C** | 3.5 | The metric path comes from the YANG model; gRPC uses `kvGPB` encoding; frequency is in 100ths of a second. D is wrong — SNMP polling is what MDT *replaces*; MDT pushes model-driven updates. |
| D3-Q15 | drag | **Identify YANG metric path → Set encoding + XPath filter → Set stream type + frequency → Set receiver IP/port + protocol** | 3.5 | Find the metric path first, then set encoding/filter, then stream type/frequency, then the receiver. Order matters for a valid subscription. |
| D3-Q16 | single | **B** | 3.5 | Telegraf's `cisco_telemetry_mdt` input receives the telemetry stream and stores it (e.g. in InfluxDB) for Grafana. It does not send CLI, parse YANG into Python, or replace SNMP. |
| D3-Q17 | single | **B** | 3.1 | Cobra SDK / pyaci are the Python tools for Cisco ACI (APIC) automation. catalystcentersdk is Catalyst Center; splunk-sdk is Splunk; NAPALM is an abstraction library. |
| D3-Q18 | multi | **A, B, C** | 3.2 | IOS XE components (3.2.a–g): interfaces/static routes, VLANs/ACLs, BGP peering/routing tables. D is wrong — Kubernetes deployment tasks were *removed* in v1.2 (v1.1 topic 4.3). |
| D3-Q19 | multi | **A, B, C** | 3.4 | MDT replaces SNMP polling by pushing updates; dial-in = collector→device; dial-out = device→collector. D is wrong — telemetry is model-driven push, not CLI scraping. |
| D3-Q20 | matrix | Locate metric element → YANG model; select metrics → XPath filter; wire encoding → encoding; update frequency → frequency | 3.5 | YANG model identifies the metric element; the XPath filter selects which metrics stream; encoding (kvGPB for gRPC) sets wire format; frequency controls update cadence. |