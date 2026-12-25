# Domain 3.0 — Network Programmability & Automation (25%)

Learning resources gathered for the Domain 3 topics. These are research aids for going deeper; the
course itself is in `../course/03-network-programmability-automation.md`. Domain 3 is 25% of the exam
and covers Cisco API automation, IOS XE config automation, pyATS testing, and model-driven telemetry.

## Topic coverage

- **3.1** Modify & troubleshoot Python scripts automating Cisco APIs (ACI, Catalyst Center, Secure FMC,
  Splunk, Catalyst SD-WAN)
- **3.2** Automate Cisco IOS XE config (interfaces, static routes, VLANs, ACLs, BGP peering, routing
  tables, neighbors)
- **3.3** Modify & troubleshoot an automated test using pyATS (testbed, Genie parser, AEtest)
- **3.4** Design a model-driven telemetry solution (gNMI dial-in, gRPC dial-out, NETCONF dial-in)
- **3.5** Create YANG model-driven telemetry subscriptions for a visualization tool (Telegraf+Grafana)

---

## 3.1 — Python scripts automating Cisco APIs (SDKs & libraries)

The v1.2 exam targets **ACI, Catalyst Center, Cisco Secure Firewall Management Center, Splunk, and
Catalyst SD-WAN**. Each has a Python SDK/library. The skill is *modifying and troubleshooting* existing
scripts — auth, rate-limit handling, token refresh, and API call structure.

### Cisco ACI (Cobra SDK / pyaci / ACI Toolkit)
ACI is programmable via the APIC REST API. Tools: **Cobra SDK** (Python), **pyaci**, **ACI Toolkit**,
Postman. Authenticate against the APIC, then make API calls to configure tenants/bridge domains/etc.

### Cisco Catalyst Center (catalystcentersdk)
`catalystcentersdk` is a community Python library wrapping all Catalyst Center REST APIs. It reads
credentials from env vars, handles rate-limit responses automatically, and refreshes tokens when they
become invalid.

### Cisco Secure Firewall Management Center (FMC)
FMC exposes REST APIs for firewall policy/object management; automate policy pushes and object creation
via Python `requests` against the FMC API.

### Splunk (Splunk Enterprise SDK for Python)
`splunk-sdk` for Python builds apps/integrations against Splunk Enterprise/Cloud/Observability — search
jobs, events, indexes.

### Catalyst SD-WAN
Catalyst SD-WAN exposes REST APIs (and is automated via NaC in Domain 2 topic 2.9); modify scripts that
provision/configure SD-WAN via the API.

Sources:
- ACI programmability: https://developer.cisco.com/site/aci/ · Cobra SDK: https://cobra.readthedocs.io/
- Catalyst Center Python SDK: https://developer.cisco.com/docs/catalyst-center/python-sdk-getting-started/
- Splunk Enterprise SDK for Python: https://dev.splunk.com/view/SP-CAAAEE9
- ACI Python example (Cobra): https://developer.cisco.com/codeexchange/github/repo/ilia2344/Aci_python_example/

---

## 3.2 — Automate Cisco IOS XE configuration

Automate IOS XE device config based on a provided architecture/config. v1.2 components:

- **3.2.a Interfaces**
- **3.2.b Static routes**
- **3.2.c VLANs**
- **3.2.d Access control lists (ACLs)**
- **3.2.e BGP peering**
- **3.2.f BGP and OSPF routing tables**
- **3.2.g BGP and OSPF neighbors**

The automation is driven by a source of truth (NetBox/YANG model), not hand-edited per device. Tools:
Netmiko/Scrapli (CLI), NAPALM (diff/commit/rollback), Ansible (`network_cli`/`httpapi`/`netconf`), or
the device RESTCONF/NETCONF APIs.

Sources:
- Automating network device config with Python (Cisco community): https://community.cisco.com/t5/networking-knowledge-base/automating-network-device-configuration-with-python/tac-p/5327235
- Network Journey IOS-XE automation: https://networkjourney.com/tag/cisco-ios-xe-automation/
- Netmiko: https://netmiko.readthedocs.io/ · Scrapli: https://scrapli.readthedocs.io/ · NAPALM: https://napalm.readthedocs.io/

---

## 3.3 — Modify & troubleshoot an automated test using pyATS

pyATS + Genie is Cisco's test automation + CLI→structured-data library. v1.2 subtopics:

- **3.3.a Create a testbed file** for connecting to Cisco IOS, IOS XE, or NX-OS devices
- **3.3.b Gather current configuration and operational state** from devices using the **Genie parser
  and models** included with pyATS
- **3.3.c Develop and execute test jobs and scripts using AEtest** to verify network health

### Key concepts
- **Testbed file:** YAML describing devices, credentials, OS, connections.
- **Genie:** parsers/models that convert unstructured CLI output to structured data (`parse()`,
  `learn()`, `fingerprint()`, `diff()`, `api()`).
- **AEtest:** test structure/jobs — develop and execute test scripts to verify network health.

Sources:
- pyATS & Genie docs: https://developer.cisco.com/docs/pyats/
- NetBox + pyATS + Genie: https://netboxlabs.com/blog/network-test-automation-netbox-pyats-genie/
- pyATS/Genie network testing guide: https://oneuptime.com/blog/post/2026-03-20-pyats-genie-network-testing/view
- pyATS ecosystem (Richard Killeen): https://richardkilleen.co.uk/blog/network-automation/pyats/cisco-pyats-blog-3-cisco-pyats-ecosystem/

---

## 3.4 — Design a model-driven telemetry solution

Model-driven telemetry (MDT) replaces SNMP polling: the device **pushes** structured, model-driven
updates. v1.2 interfaces: **gNMI dial-in**, **gRPC dial-out**, **NETCONF dial-in**.

- **gNMI dial-in** — the collector opens the gRPC session to the device and subscribes to paths.
- **gRPC dial-out** — the device opens the session to the collector (works behind NAT/firewall, no
  inbound ports).
- **NETCONF dial-in** — NETCONF-based telemetry subscription.

### Key concepts
- **gNMI RPC surface:** Capabilities, Get, Set, **Subscribe** (telemetry is the Subscribe RPC).
- **Subscription modes:** stream / once / poll; **sample-interval** streaming; **on-change** streaming.
- **Dial-in vs dial-out:** who initiates the connection.
- **Encoding:** gRPC uses protobuf (e.g. `kvGPB` for gRPC; `gzip`/`raw` variants).

Sources:
- Cisco gRPC workflow with Telegraf/InfluxDB/Grafana on Catalyst 9800: https://www.cisco.com/c/en/us/support/docs/wireless/catalyst-9800-series-wireless-controllers/222054-configure-advanced-grpc-workflow-with-te.html
- Streaming telemetry gNMI/OpenConfig/gRPC (ipinfusion): https://www.ipinfusion.com/technology/telemetry/
- Cisco IOS-XE programmability lab MDT: https://github.com/jeremycohoe/cisco-ios-xe-programmability-lab-module-6-mdt
- MDT with Catalyst 9000 (NETCONF/gNMI dial-in/gRPC dial-out): https://www.youtube.com/watch?v=bhkDU98J4T4

---

## 3.5 — Create YANG model-driven telemetry subscriptions (Telegraf + Grafana)

Create MDT subscriptions for a **provided visualization tool** (e.g. Telegraf + Grafana, the "TIG"
stack: Telegraf, InfluxDB, Grafana). v1.2 subtopics:

- **3.5.a Identify model elements and cadence** — find the YANG module/grouping/leaf for the metric
  (e.g. `Cisco-IOS-XE-process-cpu-oper` → `cpu-utilization` → `five-seconds`).
- **3.5.b On-change or event driven** — stream on change/event vs sample-interval.
- **3.5.c Optimize frequency** — set the sample interval (in 100ths of a second) sensibly.
- **3.5.d Dial-out subscription** — configure the device to push to the collector.
- **3.5.e Secure telemetry streams** — TLS/auth on the telemetry stream.

### Key concepts
- **YANG model → XPath** — inspect the YANG model to find the metric path (e.g.
  `/process-cpu-ios-xe-oper:cpu-usage/cpu-utilization/five-seconds`).
- **Telegraf** — `cisco_telemetry_mdt` input module receives the stream and stores it in InfluxDB.
- **Subscription config** — id, encoding (`kvGPB`), XPath filter, source/receiver IP+port, stream type
  (YANG Push / gRPC), frequency, protocol.

Sources:
- Cisco gRPC workflow (Telegraf/InfluxDB/Grafana): https://www.cisco.com/c/en/us/support/docs/wireless/catalyst-9800-series-wireless-controllers/222054-configure-advanced-grpc-workflow-with-te.html
- Telegraf cisco_telemetry_mdt input: https://github.com/influxdata/telegraf/blob/master/plugins/inputs/cisco_telemetry_mdt/README.md
- Cisco IOS-XE YANG models: https://github.com/YangModels/yang/tree/main/vendor/cisco/xe
- Dial-in MDT with TIG stack (xrdocs): https://xrdocs.io/programmability/blogs/Dial-in-MDT-with-TIG
- Grafana device health monitoring dashboard: https://grafana.com/grafana/dashboards/13462-device-health-monitoring/

---

## Domain 3 exam-weight note

Domain 3 is **25% of the exam**. It is where **pyATS/Genie** (testing/parsing, also referenced by Domain
1 topic 1.1) and **model-driven telemetry** live. v1.2 updated the API targets to **ACI, Catalyst Center,
Secure Firewall Management Center, Splunk, and Catalyst SD-WAN**, and clarified telemetry subscriptions
for a **given visualization tool (Telegraf + Grafana)**.