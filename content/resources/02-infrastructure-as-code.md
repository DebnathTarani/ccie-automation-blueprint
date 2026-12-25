# Domain 2.0 — Infrastructure as Code (30%)

Learning resources gathered for the Domain 2 topics. These are research aids for going deeper; the
course itself is in `../course/02-infrastructure-as-code.md`. Domain 2 is the largest domain (30% of
the exam) and spans building APIs/CLIs, MCP servers, NETCONF/RESTCONF + YANG, Ansible, Terraform, and
Cisco Network as Code.

## Topic coverage

- **2.1** Build, manage & operate a Python-based REST API with a web framework
- **2.2** Build, manage & operate a Python-based CLI application to use a REST API
- **2.3** Consume and use a new API given documentation (REST, GraphQL)
- **2.4** Build Python-based MCP servers for LLM integration (a–e capabilities)
- **2.5** Create a NETCONF filter using XPath
- **2.6** Configure devices with NETCONF/RESTCONF given YANG analysis tools (source of truth)
- **2.7** Create/use an Ansible role/playbook (loops, conditionals, vars/templating, connection plugins)
- **2.8** Use Terraform to manage infrastructure (loops, resource graphs, vars, retrieval, provision, state)
- **2.9** Create/modify/troubleshoot Cisco Network as Code for ACI & SD-WAN

---

## 2.1 — Python REST API with a web framework (Flask)

A REST API is built on HTTP verbs + resource endpoints, returning structured (usually JSON) responses.
Flask is the canonical Python web framework for this. Key concepts: **routes/endpoints**, **HTTP
request/response**, **status codes**, **JSON bodies**, **OpenAPI specification**.

```python
from flask import Flask, jsonify, request

app = Flask(__name__)

@app.route("/devices/<name>", methods=["GET"])
def get_device(name):
    return jsonify({"name": name, "state": "up"})

@app.route("/devices", methods=["POST"])
def add_device():
    data = request.get_json()
    return jsonify(data), 201
```

- **Endpoints** map a URL path + method to a handler function.
- **HTTP verbs**: GET (read), POST (create), PUT/PATCH (update), DELETE (remove).
- **Status codes**: 200 OK, 201 Created, 204 No Content, 400 Bad Request, 401 Unauthorized, 404 Not Found.
- **OpenAPI/Swagger** describes the API contract (paths, schemas) for clients and tooling.

Sources:
- Flask API docs: https://flask.palletsprojects.com/en/stable/api/
- Flask-RESTful/RESTX guide: https://medium.com/@evembijo/the-ultimate-beginners-guide-to-flask-restful-and-flask-restx-660fa8792a52
- RealPython REST API with Flask/Connexion/OpenAPI: https://realpython.com/flask-connexion-rest-api/
- FastAPI Python REST guide (2026): https://www.moesif.com/blog/technical/python-rest-api/

---

## 2.2 — Python CLI application consuming a REST API

A CLI wraps API calls into commands (argparse/Click). The CLI is the client; the REST API is the target.
It parses arguments, builds requests, handles responses/errors, and prints results.

Sources:
- argparse docs: https://docs.python.org/3/library/argparse.html
- Click CLI guide: https://click.palletsprojects.com/
- Cisco DevNet CLI labs: https://developer.cisco.com/learning/

---

## 2.3 — Consume a new API given documentation (REST & GraphQL)

Given API docs, you consume an API you've never used before. Two flavors in v1.2:

- **2.3.a REST** — read the OpenAPI spec, build requests (auth headers, query params, JSON bodies),
  parse responses. Tools: `requests`/`httpx` in Python, `curl`.
- **2.3.b GraphQL** — a single endpoint with a **query language**; you send a query/mutation and get a
  nested response. Key concepts: schema, queries, mutations, fields, variables, `@` directives. No
  multiple endpoints — you shape the response with the query itself.

Sources:
- GraphQL intro: https://graphql.org/learn/
- GraphQL queries/mutations: https://graphql.org/learn/queries/
- REST API consumption (requests/httpx): https://requests.readthedocs.io/ · https://www.python-httpx.org/

---

## 2.4 — Python-based MCP servers (NEW in v1.2)

**Model Context Protocol (MCP)** lets LLMs integrate with network-automation systems in a secure,
standardized way. An MCP server exposes **tools** (actions), **resources** (data), and **prompts**
(templates). Think "a web API designed for LLM interactions." The v1.2 exam requires five capabilities:

- **2.4.a Authentication & Authorization** — require auth; control who may call a tool (OAuth/bearer
  tokens, per-user scope). Never expose production actions without auth.
- **2.4.b Elicitations** — the server can request *more input mid-call* (ask the user for a missing
  argument, e.g. which device). Elicitation gathers missing input rather than failing.
- **2.4.c Logging/Auditing of activity** — record every tool invocation for accountability.
- **2.4.d Custom Metadata between client/server** — carry context (e.g. `x-mcp-header`, tenant id)
  across the client/server boundary.
- **2.4.e Structured data inputs/outputs** — shape tool input/output schemas (validated via type hints
  / JSON Schema) so the LLM gets well-formed data.

```python
from mcp.server import Server
from mcp.types import Tool, TextContent

app = Server("network-automation")

@app.list_tools()
async def list_tools() -> list[Tool]:
    return [Tool(name="get_device_state",
                 description="Get a device's operational state",
                 inputSchema={"type": "object",
                             "properties": {"device": {"type": "string"}},
                             "required": ["device"]})]

@app.call_tool()
async def call_tool(name: str, arguments: dict) -> list[TextContent]:
    # 2.4.a auth check, 2.4.c audit log, 2.4.e structured output
    return [TextContent(type="text", text=structured_result)]
```

- Schemas come from **type hints**; the SDK validates arguments.
- Run over **stdio** or **Streamable HTTP**; add OpenTelemetry tracing; require authorization.

Sources:
- MCP Python SDK: https://github.com/modelcontextprotocol/python-sdk
- MCP spec (server/tools): https://modelcontextprotocol.io/specification/2026-07-28/server/tools
- MCP docs (concepts): https://modelcontextprotocol.io/docs/concepts/tools
- RealPython MCP server tutorial: https://realpython.com/python-mcp/
- Stytch MCP introduction: https://stytch.com/blog/model-context-protocol-introduction/

---

## 2.5 — NETCONF filter using XPath

NETCONF is an XML-based protocol (RFC 4741/8040ish). To read a *subset* of config/state, you send a
`<filter>` with an **XPath** expression in a `get-config`/`get` RPC. XPath selects nodes in the
device's data tree.

```xml
<rpc message-id="1" xmlns="urn:ietf:params:xml:ns:netconf:base:1.0">
  <get-config>
    <source><running/></source>
    <filter type="subtree">
      <interfaces xmlns="urn:ietf:params:xml:ns:yang:ietf-interfaces">
        <interface><name>GigabitEthernet0/1</name></interface>
      </interfaces>
    </filter>
  </get-config>
</rpc>
```

Key XPath concepts: `//` descendant, `/` child, `[@attr='v']` predicate, `*` wildcard, node tests.
Mastering XPath enables **targeted** automation (read just the interfaces you changed) instead of
pulling the whole config.

Sources:
- Cisco blog — Smart filtering with XPath: https://learningnetwork.cisco.com/s/blogs/a0D6e000015LntKEAS/level-up-your-netconf-skills-smart-filtering-with-xpath-expressions
- NETCONF & YANG (NetworkLessons): https://networklessons.com/network-automation/device-programmability
- YANG XPath filter code examples: https://rayka-co.com/course/yang-based-network-automation-using-netconf-restconf-gnmi/

---

## 2.6 — Configure devices with NETCONF/RESTCONF given YANG (source of truth)

Configure devices via NETCONF (XML) or RESTCONF (REST/JSON) using **YANG models**, driven by a **source
of truth** (NetBox/Git/YANG model). Key concepts:

- **YANG** data models describe config/state trees (modules, containers, lists, leaf-lists, leafs,
  grouping, `when`/`must` conditions, leafrefs).
- **YANG analysis tools** map YANG → XML/JSON so you can build payloads without hand-writing XML.
- **RESTCONF** is a RESTful mapping of NETCONF (JSON/YAML bodies, HTTP verbs on `/restconf/...`).
- The solution is **driven by a source of truth** — not hand-edited per device.

```text
YANG model -> analysis tool -> XML/JSON payload -> NETCONF/RESTCONF RPC -> device config
```

Sources:
- NETCONF/YANG config forum: https://forum.networklessons.com/t/netconf-yang-configuration/57725
- Interpreting YANG with NETCONF: https://routebythescript.com/interpreting-yang-for-network-automation-with-netconf/
- Network Management with NETCONF/RESTCONF/YANG (Packet Coders): https://nebula.packetcoders.io/course-detail/network-management-with-netconf-restconf-yang/

---

## 2.7 — Ansible role/playbook

Ansible is **agentless** automation: roles/playbooks + **connection plugins** (`network_cli`, `httpapi`,
`netconf`). v1.2 subtopics:

- **2.7.a Loop control** — `loop`/`with_*`/`until` keywords; `loop_control` (`label`, `pause`,
  `break_when`, `extended`).
- **2.7.b Conditionals** — `when` statements; facts/registered vars drive execution flow.
- **2.7.c Variables & templating** — Jinja2 templates; vars precedence; vars files; set_fact.
- **2.7.d Connection plugins** — `network_cli` (CLI over SSH), `httpapi` (REST/JSON), `netconf`
  (XML/YANG). Platform-independent modules reduce tasks/conditionals.

```yaml
- name: Configure interfaces from source of truth
  ansible.builtin.template:
    src: interfaces.j2
    dest: "{{ inventory_hostname }}-cfg.txt"
  loop: "{{ interfaces }}"
  loop_control:
    label: "{{ item.name }}"
  when: item.enabled | default(true)
```

Sources:
- Ansible Loops: https://docs.ansible.com/projects/ansible/latest/playbook_guide/playbooks_loops.html
- Ansible Conditionals: https://docs.ansible.com/projects/ansible/latest/playbook_guide/playbooks_conditionals.html
- Ansible Templating (Jinja2): https://docs.ansible.com/projects/ansible/latest/playbook_guide/playbooks_templating.html
- Ansible Network best practices: https://docs.ansible.com/projects/ansible/latest/network/user_guide/network_best_practices_2.5.html
- Connection plugins porting guide: https://www.redhat.com/en/blog/porting-ansible-network-playbooks-with-new-connection-plugins

---

## 2.8 — Terraform manage infrastructure

Terraform is **declarative IaC**: you describe desired resources in HCL; Terraform plans + applies,
tracking **state**. v1.2 dropped the word "statefully" but state management remains central.
Subtopics:

- **2.8.a Loop control** — `count`, `for_each`, `dynamic` blocks.
- **2.8.b Resource graphs** — dependencies form a graph; Terraform orders applies by dependency.
- **2.8.c Variables** — input vars, `terraform.tfvars`, locals, sensitive vars.
- **2.8.d Resource retrieval** — `data` sources read existing infra.
- **2.8.e Resource provision** — `resource` blocks declare infra to create/manage.
- **2.8.f State management** — state file (`terraform.tfstate`), drift detection, `terraform state`
  CLI, remote state (S3/Consul), locking.

```hcl
resource "aws_instance" "web" {
  count = 3
  ami   = var.ami_id
  instance_type = "t3.micro"
}

data "aws_vpc" "main" { cidr_block = "10.0.0.0/16" }
```

- **OpenTofu** is the open-source fork (Linux Foundation, MPL 2.0) created after HashiCorp moved
  Terraform to the BSL in Aug 2023. Same HCL syntax/state/provider ecosystem; a drop-in alternative.

Sources:
- Terraform tutorials: https://developer.hashicorp.com/terraform/tutorials
- Terraform state CLI: https://developer.hashicorp.com/terraform/tutorials/state/state-cli
- Terraform crash course (gruntwork): https://www.gruntwork.io/blog/a-crash-course-on-terraform
- OpenTofu: https://opentofu.org/
- OpenTofu vs Terraform (Pulumi): https://www.pulumi.com/topics/infrastructure-as-code/opentofu-vs-terraform/
- OpenTofu vs Terraform (encore): https://encore.dev/articles/opentofu-vs-terraform

---

## 2.9 — Cisco Network as Code (NaC) for ACI & SD-WAN (NEW in v1.2)

NaC applies IaC principles to **ACI** and **Catalyst SD-WAN** config. It *replaces* Cisco NSO in v1.2.
You define desired state in **data files**; the framework maps data → Terraform modules/resources.
Subtopics:

- **2.9.a Data model instances & default files** — define/organize the data needed for deployment;
  use defaults; separate data from logic.
- **2.9.b Syntactic & semantic validation via `nac-validate`** — `nac-validate` checks syntax/structure
  of the data model using a YAML schema (Yamale); semantic rules do compliance checks. It's the
  pre-deployment validation gate.

```bash
cd ~/network-as-code/nac-sdwan
nac-validate ./data/       # no output = passes all checks; non-zero exit = fail
```

Sources:
- NaC docs: https://netascode.cisco.com/docs/
- NaC SD-WAN first steps: https://netascode.cisco.com/docs/start/sdwan/first_steps/
- NaC validate / testing tools: https://netascode.cisco.com/docs/labs/sdwan/using-nac-testing-tools/
- Building NaC data model: https://netascode.cisco.com/docs/labs/sdwan/building-data-model/
- NaC ACI + nac-validate video: https://www.youtube.com/watch?v=H42FtVCsnDA
- Automate Catalyst SD-WAN with NaC (CiscoLive BRKENT-2115): https://www.ciscolive.com/c/dam/r/ciscolive/emea/docs/2026/pdf/BRKENT-2115.pdf

---

## Domain 2 exam-weight note

Domain 2 is **30% of the exam** — the single largest domain. It is also where **MCP servers (2.4)**
live (the AI implementation hook referenced by Domain 1 topic 1.6) and where **NaC replaces NSO
(2.9)** in v1.2. Hands-on coding (Module 2) heavily uses these topics: REST API, CLI, MCP servers,
NETCONF/RESTCONF, Ansible, Terraform, and NaC.