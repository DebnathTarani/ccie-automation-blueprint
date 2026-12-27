# Domain 2.0 — Infrastructure as Code (30%)

Build and consume APIs/CLIs, create MCP servers for LLM integration, configure devices with NETCONF/RESTCONF + YANG, write Ansible roles and Terraform configs, and work with Cisco Network as Code. The largest domain (30%) and where the MCP (2.4) and NaC (2.9) v1.2 changes live.

> **Shared scenario:** Acme Corp is building an internal automation platform. A CTO email and chat transcripts evolve question-by-question: a Python REST API for device inventory, a CLI that consumes it, MCP servers so an LLM can act on the network, NETCONF/RESTCONF configuration driven by a source of truth, Ansible/Terraform/NaC pipelines. Several answer options will look plausible — resolve them by combining the scenario with the business and technical requirements, not by recall.

---

## Topic 2.1 — Build, manage & operate a Python-based REST API with a web framework

Mental model: a REST API is a route table in front of handlers, and every request walks the same four steps — parse, route, validate, respond. Status codes are the vocabulary of those steps: 201 with Location when something is created, 422 when FastAPI validation rejects the payload, 401 vs 403 for who you are vs what you may do.

A REST API exposes resources over HTTP so clients can create, read, update, and delete them using standard verbs (GET, POST, PUT/PATCH, DELETE) against URLs that identify each resource. In Python you build one with a web framework — FastAPI or Flask — which maps routes to handler functions, parses and validates request payloads, and serializes responses with explicit status codes. Acme Corp's device inventory API is the running example of the whole domain: a FastAPI service that lists and registers devices, which the CLI (2.2), API consumers (2.3), and MCP servers (2.4) all depend on.

*Why it matters:* Topics 2.1–2.3 are the 'build and consume APIs' core of Domain 2 — the largest domain at 30% of the exam — and this topic shows up as web-format items in Module 1: POST status codes, request lifecycle ordering, OpenAPI characteristics, and authentication semantics. Everything downstream in the scenario rests on reasoning about a well-formed REST API.

### Key concepts

- **REST resource model** — Resources are identified by URLs, not RPC names: /devices and /devices/42 are two resources. HTTP verbs map onto CRUD operations, the API is stateless per request, and the JSON representation is decoupled from how the server stores data.
- **Web framework** — A framework wires HTTP requests to Python handler functions. FastAPI is async/ASGI-first with built-in Pydantic request validation and automatic OpenAPI generation; Flask is a minimal WSGI microframework with explicit route registration and manual validation. *(tool: FastAPI / Flask)*
- **Routing** — A route binds an HTTP method plus URL path to one handler — @app.get('/devices/{id}') in FastAPI or @app.route('/devices/<int:id>', methods=['GET']) in Flask. The route table is the API's public contract and drives 404 responses when no route matches.
- **Request lifecycle** — Every request flows through four ordered stages: parse (decode method, path, headers, body), route (match to a handler), validate (check payload against the declared schema), and respond (serialize the handler's return value with a status code). The exam tests this exact order.
- **Status codes** — Success: 200 OK, 201 Created (with a Location header on resource creation), 204 No Content. Client errors: 400 malformed request, 409 conflict, 404 missing resource, 422 validation failure (FastAPI default). Server errors: 500. 401 means missing/invalid credentials; 403 means authenticated but not permitted.
- **OpenAPI / Swagger** — FastAPI generates a machine-readable OpenAPI document (JSON) describing every path, schema, and auth requirement, served at /openapi.json with interactive docs at /docs. The spec is language-agnostic — clients can be generated in Go, TypeScript, or Java from it. *(tool: OpenAPI / Swagger)*
- **Error handling** — Handlers raise HTTPException(status_code=..., detail=...) which the framework converts into a JSON error body; custom exception handlers can reshape the error envelope. Unhandled exceptions become 500 responses.
- **Operating the API** — The app object is run by an ASGI server (uvicorn), optionally with multiple workers; production APIs add logging middleware, health endpoints, and environment-based config. 'Operate' means running, observing, and troubleshooting that service. *(tool: uvicorn)*

### Installation & setup — FastAPI

1. **Create and activate a virtual environment**

```bash
python3 -m venv .venv
source .venv/bin/activate
```

*FastAPI requires Python 3.10+; the lab uses 3.12.*

2. **Install FastAPI and the ASGI server**

```bash
pip install "fastapi[standard]"
```

*The standard extra pulls uvicorn and the CLI tooling together.*

3. **Verify the install**

```bash
python -c "import fastapi; print(fastapi.__version__)"
```


### Installation & setup — uvicorn

1. **Install the ASGI server (included with fastapi[standard])**

```bash
pip install uvicorn
```

*Only needed separately if you skip the fastapi[standard] extra.*

2. **Run the app module**

```bash
uvicorn inventory:app --reload --port 8000
```

3. **Verify the server answers**

```bash
curl -s http://localhost:8000/devices | head -c 200
```


### Installation & setup — Flask (alternative framework)

1. **Install Flask from PyPI**

```bash
pip install flask
```

*Synchronous WSGI alternative; no automatic OpenAPI generation.*

2. **Verify the install**

```bash
python -c "import flask; print(flask.__version__)"
```


### How it works: routes, handlers, and status codes

A web framework's job is mechanical: accept a request, find the handler registered for that method and path, execute it, and serialize the return value with a status code. You write handlers as ordinary Python functions; the framework handles parsing, validation, routing, and encoding. Two frameworks dominate the exam:
- FastAPI: async-first (ASGI), Pydantic-validated type hints, automatic OpenAPI docs at /docs.
- Flask: a minimal WSGI microframework — decorator routes with explicit methods, manual parsing and validation.
- Both produce JSON APIs; FastAPI additionally emits the OpenAPI contract for free.
*Minimal FastAPI app: two routes, path parameter, and a typed response* (python)

```python
from fastapi import FastAPI

app = FastAPI(title="Acme Device Inventory")

@app.get("/health")
def health():
    return {"status": "ok"}

@app.get("/devices/{device_id}")
def get_device(device_id: int):
    return {"id": device_id, "hostname": f"sw-{device_id}"}
```
**Flask vs FastAPI — what the exam expects you to know**

| Aspect | Flask | FastAPI |
|---|---|---|
| Interface | WSGI (synchronous) | ASGI (async-capable) |
| Route registration | @app.route(path, methods=[...]) | @app.get / @app.post decorators |
| Payload validation | Manual — you parse and check | Automatic via Pydantic models |
| Validation failure code | Whatever you return (often 400) | 422 Unprocessable Content by default |
| API documentation | Only with an extension | OpenAPI at /openapi.json + Swagger UI at /docs |
| Typical exam role | Lifecycle reasoning, manual parsing | Validation, status codes, OpenAPI contract |

### Request lifecycle: parse → route → validate → respond

The exam asks for the lifecycle of a request through a framework-based API in strict order. Getting the order right is the difference between passing and failing these web items, so learn it as a chain you can recite:
1. Parse — the framework reads the method, path, headers, and body, and decodes the JSON. A malformed body fails here (the server cannot even build a payload object).
2. Route — the framework matches method + path against the route table. No match means 404 Not Found and the handler never runs.
3. Validate — the declared schema (a Pydantic model in FastAPI, manual checks in Flask) checks the parsed payload, path/query parameters. Invalid input produces 422 (FastAPI) before the handler body executes.
4. Respond — the handler returns a value (or raises HTTPException); the framework serializes it to JSON with the route's status code. Errors become a structured JSON error body.
*A POST that succeeds — note the 201 status and the Location header pointing at the new resource* (http)

```http
POST /devices HTTP/1.1
Content-Type: application/json

{"hostname": "nyc-sw-01", "site": "NYC", "os": "nxos"}

---

HTTP/1.1 201 Created
Content-Type: application/json
Location: /devices/42

{"id": 42, "hostname": "nyc-sw-01", "site": "NYC", "os": "nxos"}
```
> **Tip:** A successful POST that creates a resource returns 201 Created with a Location header naming the new resource's URL. FastAPI's default POST status is 200 — declare status_code=201 explicitly — and set the Location header yourself (response.headers["Location"] = ...); FastAPI does not add it automatically.

### Code and configuration in practice: the inventory API

This is Acme Corp's inventory API end to end: a filtered list endpoint, a get-by-id that 404s, a create that 201s and rejects duplicate hostnames with 409, and the uvicorn command that operates it. Reproduce it fluently under exam conditions:
*inventory.py — FastAPI device inventory with creation, lookup, and conflict handling* (python)

```python
from fastapi import FastAPI, HTTPException, Response, status
from pydantic import BaseModel

app = FastAPI(title="Acme Device Inventory")

class DeviceCreate(BaseModel):   # request shape: NO id (server assigns it)
    hostname: str
    site: str
    os: str

class Device(DeviceCreate):      # response shape: id added by the server
    id: int

DEVICES: dict[int, Device] = {}
next_id = 0

@app.get("/devices", response_model=list[Device])
def list_devices(site: str | None = None):
    return [d for d in DEVICES.values() if site is None or d.site == site]

@app.get("/devices/{device_id}", response_model=Device)
def get_device(device_id: int):
    if device_id not in DEVICES:
        raise HTTPException(status_code=404, detail="device not found")
    return DEVICES[device_id]

@app.post("/devices", status_code=status.HTTP_201_CREATED, response_model=Device)
def create_device(payload: DeviceCreate, response: Response):
    global next_id
    if any(d.hostname == payload.hostname for d in DEVICES.values()):
        raise HTTPException(status_code=409, detail="hostname already exists")
    next_id += 1
    dev = Device(id=next_id, **payload.model_dump())
    DEVICES[dev.id] = dev
    response.headers["Location"] = f"/devices/{dev.id}"  # FastAPI never adds this for you
    return dev
```
*Operating the API and probing it* (bash)

```bash
uvicorn inventory:app --host 0.0.0.0 --port 8000
curl -s 'http://localhost:8000/devices?site=NYC'
curl -s -i -X POST http://localhost:8000/devices \
  -H 'Content-Type: application/json' \
  -d '{"hostname":"nyc-sw-01","site":"NYC","os":"nxos"}'
```
- response_model keeps the response schema honest — FastAPI validates outgoing data too.
- Optional query parameters (site: str | None = None) are part of the OpenAPI spec automatically.
- uvicorn is the ASGI server that runs the app; add --workers for multi-process deployments.

### Status codes you must recognize on sight

Status codes are the densest cluster of Module 1 web questions; the question bank swaps them around (401↔403, 200↔201, 404↔400), so learn them as pairs:
**Status codes for REST APIs**

| Code | Name | When the API returns it |
|---|---|---|
| 200 | OK | Successful GET/PUT/PATCH with a body |
| 201 | Created | POST created a new resource; include a Location header |
| 204 | No Content | Success with no body (e.g., DELETE) |
| 400 | Bad Request | Malformed request the server cannot parse |
| 401 | Unauthorized | Missing or invalid credentials — the caller is not authenticated |
| 403 | Forbidden | Authenticated, but the caller lacks permission for this resource/action |
| 404 | Not Found | The route or the resource does not exist |
| 409 | Conflict | Duplicate creation, state conflict (e.g., hostname already exists) |
| 422 | Unprocessable Content | FastAPI's default for payload validation failures |
| 500 | Internal Server Error | Unhandled exception in the handler |
> **Tip:** 401 vs 403 is a guaranteed confusion point: 401 answers 'who are you?' (no valid credentials); 403 answers 'you are authenticated, but may not do this.' When an endpoint is protected by a Bearer-token dependency, a missing or wrong token returns 401 (the lab API above has no auth dependency, so it never returns 401).

### Common pitfalls & troubleshooting

Failure modes that bite people building or operating FastAPI/Flask APIs, each mapped to a recognizable symptom:
- Wrong creation status: FastAPI defaults POST to 200; if the spec demands 201 you must pass status_code=status.HTTP_201_CREATED explicitly.
- Validation confusion: FastAPI rejects invalid payloads with 422, not 400 — don't assume 'bad input means 400' for every framework.
- Blocking handlers: blocking I/O inside async def handlers blocks the event loop; plain def handlers run in FastAPI's threadpool (still off-load genuinely slow work).
- Mutable global state: DEVICES dicts are per-process across uvicorn workers — worker 1's devices are invisible to worker 2; production APIs need shared storage.
- Route shadowing: /devices/{id} registered before /devices/latest parses 'latest' as an id — register literal routes carefully.
- 500s instead of structured errors: exceptions escaping the handler become bare 500s; raise HTTPException so clients get a JSON error body.
> **Warning:** The most common exam trap: 'POST creates a device' questions hinge on 201 Created with a Location header. If the option says 200 OK for a creation endpoint, the framework default is being tested — the correct REST answer is 201.

### Exam tips

- Recite the lifecycle order — parse → route → validate → respond — before opening any web item; most distractors shuffle it.
- Memorize the 201/Location pairing for successful POSTs and the 401/403 distinction.
- OpenAPI is language-agnostic — it generates clients in any language, which is why teams pick frameworks that emit it.
- Resources-as-URLs: if an option describes operations as RPC-style function calls or hides resources behind a single action endpoint, that is not REST.
- For 'operate' questions, think uvicorn workers, logging, and health endpoints — not framework internals.
<details>
<summary>Worked example (Q1): what status code does a successful POST return?</summary>

Scenario: Acme's CLI registers a new switch via POST /devices on the inventory API. Question: which status code indicates success?

1. The POST creates a new resource — this is the textbook 201 Created case.
2. REST convention pairs 201 with a Location header pointing at /devices/{new_id}.
3. 200 would mean 'updated/read succeeded'; 204 means 'succeeded, no body'; 409 is the duplicate-conflict case, not success.
4. Answer: 201 Created (with Location). FastAPI needs status_code=201 declared explicitly because its default is 200.

</details>
<details>
<summary>Worked example (Q2): OpenAPI properties and auth semantics</summary>

Scenario: the platform team wants clients generated for Python, Go, and TypeScript from one spec, and the CLI sometimes gets rejected before reaching the handler. Question: what does the OpenAPI document give them, and what does a rejection without credentials mean?

1. OpenAPI is a language-agnostic, machine-readable contract: paths, methods, schemas, and auth requirements — generators consume it in any language.
2. A request with missing/invalid credentials is rejected with 401 Unauthorized (unauthenticated), not 403 (which presumes successful authentication).
3. REST's resource model means URLs identify resources (/devices/42); options describing actions as verbs on one endpoint describe RPC, not REST.
4. Answer: language-agnostic spec + 401 for missing credentials.

</details>

### Key takeaways

- Lifecycle order is parse, route, validate, respond — most web distractors are shuffles of this chain.
- Creation returns 201 with a Location header you must set yourself (response.headers), and the request model must not require the server-assigned id.
- FastAPI validation failures are 422 (including malformed JSON); 400 is the manual/Flask case. 401 = unauthenticated, 403 = authenticated but not authorized.
- Register literal routes before parameterized ones, and remember in-memory state is per-process under uvicorn workers.

### Subtopic breakdown

#### Endpoints & routing

An endpoint is one method-and-path binding in the route table: GET /devices, POST /devices, GET /devices/{device_id}. The route table is the API's public contract — it decides which requests are answered and which return 404 Not Found because no route matches. Frameworks register routes with decorators: FastAPI uses @app.get/@app.post with path parameters typed in the handler signature, while Flask uses @app.route with converters such as <int:id> and an explicit methods list. Paths mirror the resource hierarchy: collections (/devices) and individual resources (/devices/42) are distinct addresses, and query parameters refine collections without changing the address. Registration order matters — literal routes must be declared before parameterized ones, or /devices/latest is captured as an id. The verb on each path carries the CRUD meaning: GET reads, POST creates, PUT/PATCH updates, DELETE removes.
Two frameworks reach the same place with different ergonomics. FastAPI's ASGI design lets handlers be async, and its Pydantic type hints validate path and query parameters automatically; Flask is a synchronous WSGI microframework where you parse and validate manually. The exam rarely tests framework syntax depth — it tests what routing implies: resources identified by URLs, verbs operating on them, and 404 when the contract has no match. Acme's inventory API is the running example: one route table, one contract, consumed by the CLI (2.2), API consumers (2.3), and MCP servers (2.4).
*Route registration — literal routes before parameterized ones, verbs per resource* (python)

```python
from fastapi import FastAPI

app = FastAPI(title="Acme Device Inventory")

DEVICES = {42: {"id": 42, "hostname": "nyc-sw-01", "site": "NYC", "os": "nxos"}}

@app.get("/devices")
def list_devices(site: str | None = None):
    return [d for d in DEVICES.values() if site is None or d["site"] == site]

@app.get("/devices/latest")  # literal route declared before the parameterized one
def latest_device():
    return max(DEVICES.values(), key=lambda d: d["id"])

@app.get("/devices/{device_id}")
def get_device(device_id: int):
    return DEVICES[device_id]

@app.post("/devices", status_code=201)
def create_device(payload: dict):
    new_id = max(DEVICES) + 1
    DEVICES[new_id] = {"id": new_id, **payload}
    return DEVICES[new_id]
```

#### HTTP request/response lifecycle

Every request flows through four ordered stages, and the exam tests the order itself. Parse: the framework decodes the method, path, headers, and body — a malformed JSON body fails here because the server cannot even build a payload object. Route: the framework matches method plus path against the route table; no match means 404 and the handler never runs. Validate: the declared schema (a Pydantic model in FastAPI, manual checks in Flask) checks the parsed payload and parameters; invalid input produces 422 in FastAPI before the handler body executes. Respond: the handler returns a value or raises HTTPException, and the framework serializes it to JSON with the route's status code — errors become a structured JSON error body rather than a bare traceback.
Requests are stateless: each carries everything needed — credentials in headers, intent in the body — and the server keeps no per-client conversation state between them. The response has three parts: a status line, headers (Content-Type, Location on creation, authentication challenges), and the body. Knowing which stage a failure occurs at tells you which status code to expect: parse failures at 400 in a manual/Flask handler (FastAPI returns 422 json_invalid for malformed JSON), routing misses at 404, schema violations at 422, and handler-level conflicts at 409. Reciting the chain (a pedagogical model — Starlette actually matches routes first, and FastAPI malformed JSON surfaces as 422 after routing) — parse, route, validate, respond — before opening any web item is the discipline most distractors shuffle.
*Two failure exchanges — validation failure (422) and missing credentials (401)* (http)

```http
POST /devices HTTP/1.1
Host: inventory.acme.example
Content-Type: application/json
Authorization: Bearer ***

{"hostname": "nyc-sw-01"}

---

HTTP/1.1 422 Unprocessable Content
Content-Type: application/json

{"detail": [{"loc": ["body", "site"], "msg": "field required", "type": "value_error.missing"}]}

---

GET /devices HTTP/1.1
Host: inventory.acme.example

---

HTTP/1.1 401 Unauthorized
WWW-Authenticate: Bearer
```

#### OpenAPI specification

The OpenAPI document is a machine-readable, language-agnostic contract describing every path, method, parameter, payload schema, and authentication requirement of the API. FastAPI generates it automatically: /openapi.json serves the spec as JSON and /docs renders interactive Swagger UI against it. Because the spec is independent of the implementation language, clients can be generated from it in Go, TypeScript, Java, or Python — teams pick frameworks that emit it precisely so one service can serve many client ecosystems without hand-written contracts going stale. The spec also documents status codes and error shapes, which is what lets consumers (topic 2.3) build correct requests before touching code.
Operationally, the spec is documentation-as-data: CI can lint it, diff it across versions, and regenerate clients when handlers change. If an option claims that OpenAPI documentation requires manual annotation in Flask, or that the spec is tied to Python, those are distractors — FastAPI emits it from type hints for free, and the format itself is language-agnostic. The interactive docs at /docs are rendered from the same document, so what humans read and what clients consume never diverge.
*FastAPI-generated openapi.json fragment — paths, parameters, and schema refs* (json)

```json
{
  "openapi": "3.1.0",
  "info": {"title": "Acme Device Inventory", "version": "0.1.0"},
  "paths": {
    "/devices": {
      "get": {
        "parameters": [
          {"name": "site", "in": "query", "required": false,
           "schema": {"type": "string"}}
        ],
        "responses": {"200": {"description": "Successful Response"}}
      },
      "post": {
        "requestBody": {
          "content": {"application/json": {"schema": {"$ref": "#/components/schemas/Device"}}}
        },
        "responses": {"201": {"description": "Created"}}
      }
    }
  }
}
```
<details>
<summary>Exam tip: why teams pick frameworks that emit OpenAPI</summary>

Scenario: Acme's platform team will consume the inventory service from a Python CLI, a Go controller, and a TypeScript dashboard, and wants one contract instead of three hand-maintained ones.

1. OpenAPI is a language-agnostic, machine-readable description of paths, schemas, and auth — generators consume it in any language.
2. FastAPI emits /openapi.json automatically from the handlers' type hints; no separate contract file drifts out of sync.
3. Interactive docs at /docs render from the same document, so humans and generated clients share one source.
4. Answer: one OpenAPI spec yields typed clients in Python, Go, and TypeScript.

</details>


### Hands-on lab task (Module 2 style)

> **Task — Build and operate the Acme inventory API:** Create inventory.py — a FastAPI app with an in-memory device store exposing GET /devices (optional ?site= filter), GET /devices/{id} (404 when absent), and POST /devices returning 201 Created and rejecting duplicate hostnames with 409. Run it with uvicorn and probe every behavior with curl.

```bash
cat > inventory.py <<'EOF'
from fastapi import FastAPI, HTTPException, Response, status
from pydantic import BaseModel

app = FastAPI(title="Acme Device Inventory")

class DeviceCreate(BaseModel):   # request shape: NO id (server assigns it)
    hostname: str
    site: str
    os: str

class Device(DeviceCreate):      # response shape: id added by the server
    id: int

DEVICES: dict[int, Device] = {}
next_id = 0

@app.get("/devices", response_model=list[Device])
def list_devices(site: str | None = None):
    return [d for d in DEVICES.values() if site is None or d.site == site]

@app.get("/devices/{device_id}", response_model=Device)
def get_device(device_id: int):
    if device_id not in DEVICES:
        raise HTTPException(status_code=404, detail="device not found")
    return DEVICES[device_id]

@app.post("/devices", status_code=status.HTTP_201_CREATED, response_model=Device)
def create_device(payload: DeviceCreate, response: Response):
    global next_id
    if any(d.hostname == payload.hostname for d in DEVICES.values()):
        raise HTTPException(status_code=409, detail="hostname already exists")
    next_id += 1
    dev = Device(id=next_id, **payload.model_dump())
    DEVICES[dev.id] = dev
    response.headers["Location"] = f"/devices/{dev.id}"  # FastAPI never adds this for you
    return dev
EOF
uvicorn inventory:app --port 8000 & sleep 2
curl -s -i -X POST http://localhost:8000/devices -H 'Content-Type: application/json' -d '{"hostname":"nyc-sw-01","site":"NYC","os":"nxos"}' | head -5
curl -s -o /dev/null -w '%{http_code}\n' -X POST http://localhost:8000/devices -H 'Content-Type: application/json' -d '{"hostname":"nyc-sw-01","site":"NYC","os":"nxos"}'
curl -s 'http://localhost:8000/devices?site=NYC'
curl -s -o /dev/null -w '%{http_code}\n' http://localhost:8000/devices/99
```

*Verification:* The first POST prints 'HTTP/1.1 201 Created' with a Location header; the duplicate POST prints 409; the filtered GET returns the device list; GET /devices/99 prints 404. Opening http://localhost:8000/docs shows the auto-generated Swagger UI, confirming the OpenAPI contract is live.

### Practice questions (scenario-driven)

**D2-Q1.** *(Topic 2.1 · single-choice)* Which HTTP verb + status code pair correctly creates a new device resource?

- A. PUT, 404
- B. GET, 200
- C. POST, 201
- D. DELETE, 204

<details>
<summary>Answer & explanation</summary>
**C.** POST creates a resource and returns 201 Created. GET reads (200), DELETE removes (204), PUT updates — 404 is "not found." The exam pairs verbs with status codes.
</details>

**D2-Q2.** *(Topic 2.1 · multiple-answer)* Which are correct OpenAPI/REST concepts? (Select all that apply)

- A. OpenAPI describes the API contract (paths, methods, schemas)
- B. A 401 status means "unauthorized"
- C. OpenAPI requires the server to be written in Java
- D. REST resources are modeled as URLs

<details>
<summary>Answer & explanation</summary>
**A, B, D.** OpenAPI is a language-agnostic contract; 401 = unauthorized; REST resources are URLs. C is wrong — OpenAPI is language-agnostic (Flask/FastAPI/etc. all produce it).
</details>

**D2-Q3.** *(Topic 2.1 · drag-and-drop)* Arrange the REST request lifecycle in correct order:

```
[ ] Parse the incoming request (path, method, body, headers)
[ ] Return structured JSON + status code
[ ] Validate the request payload
[ ] Route the request to the matching endpoint handler
```

<details>
<summary>Answer & explanation</summary>
**Parse the incoming request (path, method, body, headers) → Route the request to the matching endpoint handler → Validate the request payload → Return structured JSON + status code.** Correct order: Parse request → Route to handler → Validate payload → Return JSON + status. The request lifecycle is parse, route, validate, then respond.
</details>

**D2-Q37.** *(Topic 2.1 · matrix)* Match each scenario outcome to the HTTP status code the API should return:

| Requirement | 409 Conflict | 201 Created | 422 Unprocessable Content | 404 Not Found |
|---|---|---|---|---|
| POST /devices with a hostname that already exists |  |  |  |  |
| GET /devices/99 for a device that does not exist |  |  |  |  |
| POST /devices with a payload missing the required site field (FastAPI validation) |  |  |  |  |
| POST /devices creates a new device |  |  |  |  |

<details>
<summary>Answer & explanation</summary>
**POST /devices creates a new device → 201 Created; POST /devices with a hostname that already exists → 409 Conflict; POST /devices with a payload missing the required site field (FastAPI validation) → 422 Unprocessable Content; GET /devices/99 for a device that does not exist → 404 Not Found.** Creation is 201 (with a Location header the handler must set); duplicate hostname is a 409 conflict; FastAPI schema validation fails 422; a missing resource is 404. 401/403 are authn/authz, not validation outcomes.
</details>

> **Summary:** A Python REST API is a route table plus handlers plus a lifecycle: parse, route, validate, respond — with 201/Location on successful creation and 401 versus 403 kept straight. FastAPI validates payloads automatically (422 on failure) and emits the language-agnostic OpenAPI contract that the rest of the Acme platform consumes.

---

## Topic 2.2 — Build, manage & operate a Python-based CLI application to use a REST API

Mental model: a CLI is a thin deterministic pipeline wrapped around an HTTP client — parse arguments, load credentials from the environment, make the request, check the status, render, and exit with a code a script can trust. Each layer owns exactly one job, and secret storage belongs to none of the visual layers.

A CLI application wraps a REST API so operators can drive it from a terminal: it parses command lines and options, authenticates to the API, issues HTTP requests, parses JSON responses, maps errors to readable messages and exit codes, and prints results for humans or machines. Python CLIs are built with Click (decorator-driven commands) or argparse (stdlib subparsers), with requests/httpx as the HTTP client. Credentials come from environment variables or a secret store — never from source code.

*Why it matters:* The scenario's junior engineer hardcoded an API token 'to make it work fast' and the lead rejected the change — that decision is question 4, and question 5 asks you to assign responsibilities across the CLI's components. Module 1 web items test where secrets belong and what each layer of a CLI is responsible for.

### Key concepts

- **CLI frameworks** — Click builds commands from decorated functions with automatic option/argument parsing and help text; argparse is the stdlib alternative using ArgumentParser and subparsers. Both produce a parse step that turns sys.argv into structured values. *(tool: Click / argparse)*
- **Command structure** — Commands map to subcommands and flags: inventory devices list --site NYC. Positional arguments carry values (device id), options carry modifiers (filter, output format), and the command tree mirrors the API's resource tree.
- **HTTP client layer** — requests or httpx issues the actual calls. An httpx.Client holds base_url, auth headers, and timeout defaults (requests.Session has no base_url and no default timeout — full URLs and per-request timeout= are required there); raise_for_status() (or status checks) turns HTTP errors into exceptions the CLI can map to messages and retry policies. *(tool: requests / httpx)*
- **Secret management** — Tokens and API keys are read from environment variables or a secret store (Vault, cloud secret managers) at runtime. Secrets are never committed to git, never hardcoded in source, and never echoed into logs.
- **Output formatting** — Human output is formatted (tables via rich, aligned text); --json emits machine-readable responses. Exit codes communicate success (0) versus failure (non-zero) to scripts and CI. *(tool: rich)*
- **Error handling and retries** — The CLI distinguishes auth failures (401/403), missing resources (404), conflicts (409), and transient failures (5xx, 429) — retrying transient ones with backoff while failing fast on deterministic errors.
- **Packaging** — A CLI ships as an installable package (pyproject.toml with a console_scripts entry point) so 'inventory' resolves to the function on PATH inside a venv or pipx environment. *(tool: pipx / pyproject.toml)*

### Installation & setup — requests

1. **Install the HTTP client library**

```bash
pip install httpx requests
```

*Used by the CLI's API layer; sessions + raise_for_status().*

2. **Verify the install**

```bash
python -c "import requests; print(requests.__version__)"
```


### Installation & setup — click

1. **Install the CLI framework**

```bash
pip install click
pip install httpx
```

*argparse needs no install — it ships with Python.*

2. **Verify the CLI runs**

```bash
python -c "import click; print(click.__version__)"
python inventory_cli.py --help
```


### Installation & setup — rich (formatted output)

1. **Install the rendering library**

```bash
pip install rich
pip install httpx
```

*Aligned tables for human output; --json path stays raw.*

2. **Verify the install**

```bash
python -c "import rich; print(rich.__version__)"
```


### How it works: the CLI as an API client

A CLI for a REST API is a thin, deterministic pipeline: parse the command line into structured arguments, build an authenticated HTTP request, send it, parse the JSON response, and render it. Nothing about the pipeline is 'smart' — its reliability comes from strict error mapping and exit codes. The two frameworks you should know both handle the parse step for you:
*Click skeleton — commands, options, and a placeholder for the API call* (python)

```python
import click

@click.group()
def cli():
    """Acme device inventory CLI."""

@cli.command()
@click.option("--site", help="Filter by site")
@click.option("--json", "as_json", is_flag=True, help="Emit raw JSON")
def devices(site, as_json):
    """List devices from the inventory API."""
    click.echo("...")  # filled in by the API layer below
```
- Click: decorators declare commands and options; help text is generated automatically.
- argparse: ArgumentParser.add_subparsers() builds the same command tree from stdlib code.
- Both end at the same place: a function receiving typed arguments that calls the API.

### Step-by-step workflow of a CLI invocation

Follow one invocation end to end — this decomposition is exactly what question 5 tests:
1. Parse — the framework converts argv into command name, options, and positional args; unknown flags fail here with usage errors (exit code 2 in Click/argparse convention).
2. Authenticate — the CLI reads credentials from the environment (e.g., INVENTORY_API_TOKEN) and refuses to run if they are absent, with a message pointing at setup, not at the code.
3. Request — the HTTP client layer builds the URL, headers (Authorization: Bearer ...), and timeout, then sends the request via requests/httpx.
4. Handle status — 2xx proceeds; 401/403 fail with an auth message; 404 reports 'not found'; 5xx/429 may be retried with backoff.
5. Parse response — JSON is decoded into structured data; malformed JSON is an error, not a crash.
6. Render and exit — formatted output for humans or --json for machines; exit code 0 on success, non-zero on failure so scripts can branch.

### Code and configuration in practice: the inventory CLI

This is the complete shape of Acme's CLI: an env-sourced token, an httpx session with raise_for_status, per-error messaging, and two output modes. Reproduce it fluently:
*inventory_cli.py — Click CLI consuming the inventory API with env-based auth* (python)

```python
import json
import os
import sys

import click
import httpx

BASE_URL = os.environ.get("INVENTORY_URL", "http://localhost:8000")

def client() -> httpx.Client:
    token = os.environ.get("INVENTORY_API_TOKEN")
    if not token:
        raise click.UsageError(
            "INVENTORY_API_TOKEN is not set — export it or load it from the secret store"
        )
    return httpx.Client(
        base_url=BASE_URL,
        headers={"Authorization": f"Bearer {token}"},
        timeout=10.0,
    )

@click.group()
def cli():
    """Acme device inventory CLI."""

@cli.command("list")
@click.option("--site", help="Filter by site")
@click.option("--json", "as_json", is_flag=True)
def list_devices(site, as_json):
    """List devices from the inventory API."""
    params = {"site": site} if site else {}
    try:
        with client() as c:
            resp = c.get("/devices", params=params)
            resp.raise_for_status()
        data = resp.json()
    except httpx.HTTPStatusError as exc:
        code = exc.response.status_code
        click.echo(f"inventory API error: HTTP {code}", err=True)
        sys.exit(1)
    except httpx.HTTPError as exc:
        click.echo(f"connection error: {exc}", err=True)
        sys.exit(2)
    if as_json:
        click.echo(json.dumps(data))
    else:
        for d in data:
            click.echo(f"{d['id']:>4}  {d['hostname']:<14} {d['site']:<6} {d['os']}")

if __name__ == "__main__":
    cli()
```
*Running it — credentials from the environment, never from the file* (bash)

```bash
export INVENTORY_URL=http://localhost:8000
export INVENTORY_API_TOKEN=$(vault kv get -field=token secret/acme/inventory)
python inventory_cli.py list --site NYC
python inventory_cli.py list --json | jq '.[0].hostname'
```

### Secrets and security: where credentials belong

Question 4's scenario is explicit: a junior engineer hardcoded the API token into the CLI source 'to make it work fast', and the lead rejected it. The rejection criteria are the exam's criteria:
- Hardcoded secrets are committed to git — every clone, fork, and backup leaks the token.
- Secrets rotate; hardcoded copies silently break deployments when rotation happens.
- Audit and revocation become impossible: you cannot tell who used a leaked token.
- Correct sources, in preference order: environment variables (12-factor), secret stores (Vault, cloud secret managers) fetched at runtime, or credential files with restricted permissions loaded at runtime.
- The CLI fails fast with a usage error when credentials are absent — it never falls back to a baked-in value.
> **Warning:** 'It works when I run it' is not a merge criterion. A hardcoded token is a rejected change regardless of functionality — secret storage is a separate concern from parsing, HTTP, and error handling.

### Common pitfalls & troubleshooting

Failure modes that produce confusing CLI behavior:
- Crash on non-2xx: without raise_for_status()/status checks, a 404 body gets parsed as if it were a device list — always branch on status code first.
- Silent auth failure: 401 surfaces as an empty list or 'no devices' message; map auth errors explicitly so operators see 'token missing/expired'.
- No timeouts: a hung API call blocks the CLI forever; set timeouts and decide retry policy for 5xx/429.
- Exit-code blindness: always exiting 0 hides failures from scripts and CI — exit non-zero on every error path.
- Secrets in logs: printing headers or URLs that embed credentials leaks them into stdout and CI logs; redact.
- JSON decode crashes: malformed responses raise JSONDecodeError — catch it and report the HTTP status plus body snippet instead of a traceback.
> **Warning:** Distractor pattern in question 5: options that assign secret storage to the parsing layer or the rendering layer. Secret storage belongs to configuration/environment loading — it is orthogonal to parsing, HTTP, and error handling.

### Component responsibility matrix

Assign each CLI concern to exactly one layer — matrix items test this attribution, and distractors swap layers (e.g. putting HTTP calls in argument validators, or secret storage in the parsing/rendering layer).
**CLI layers, responsible components, and the distractor to reject**

| CLI layer / concern | Responsible component | Exam distractor to reject |
|---|---|---|
| Convert argv flags/subcommands into typed arguments | Argument parser (Click / argparse) | Mixing HTTP calls inside argument validators |
| Execute HTTP methods, attach Authorization header, enforce timeouts | HTTP client (httpx / requests) | Calling resp.json() before raise_for_status() |
| Map 401/404/5xx to stderr messages and non-zero exit codes | Error handler | Exiting 0 when an API call fails |
| Supply API tokens without committing secrets | Environment / secret store | Hardcoding tokens or storing them in committed config files |
> **Tip:** One responsibility per layer: parsing is not HTTP, HTTP is not error handling, and secret supply belongs to configuration/environment loading — orthogonal to all three.

### Exam tips

- Answer question-5-style matrix items by assigning exactly one responsibility per layer: parsing (argv → values), HTTP client (request/response), error handling (status → message/exit code), secret storage (env/secret store, never source).
- Remember the rejection rule: hardcoded tokens are rejected even when 'functional'.
- Know the exit-code convention: 0 success, non-zero failure; usage errors often exit 2.
- Click vs argparse both parse; the exam rarely tests syntax depth — it tests where responsibilities live.
- Env vars are the 12-factor default; secret stores are the production answer — options mentioning 'config file next to the script' are usually wrong.
<details>
<summary>Worked example (Q4): the hardcoded-token rejection</summary>

Scenario: Acme's junior engineer hardcodes the inventory API token into the CLI source to 'make it work fast'. The lead rejects the change. Why?

1. Hardcoded secrets enter version control — every clone and backup leaks them.
2. Rotation and revocation become impossible without a code change and redeploy.
3. The correct pattern: read credentials from the environment or a secret store at runtime, and fail fast when they are absent.
4. Answer: secret storage must live outside source — environment variables or a secret store, loaded at runtime.

</details>
<details>
<summary>Worked example (Q5): the component-responsibility matrix</summary>

Scenario: match each CLI concern to the component that owns it: parsing, HTTP client, error handling, secret storage.

**Ownership matrix for a REST-consuming CLI**

| Concern | Owner | Evidence in code |
|---|---|---|
| Turning argv into typed values | Parsing layer (Click/argparse) | @click.option, ArgumentParser |
| Sending requests, auth headers, timeouts | HTTP client layer | httpx.Client with headers and timeout |
| Mapping 401/404/5xx to messages and exit codes | Error-handling layer | raise_for_status + HTTPStatusError branch |
| Locating credentials at runtime | Secret storage (env/secret store) | os.environ['INVENTORY_API_TOKEN'] |

Answer: each concern maps to exactly one layer — and secret storage is never 'the parsing layer' or 'the output layer'.

</details>

### Key takeaways

- One layer per job: parser converts argv, HTTP client executes and times out, error handler maps status to stderr plus exit code, environment/secret store supplies tokens.
- Exit-code scheme for this course: 0 success, 1 API HTTP error, 2 transport failure (usage errors also exit 2 by framework convention).
- Check status before parsing bodies (raise_for_status), and match the real response shape — the 2.1 API returns a bare list, paged by limit/offset when supported.
- Missing token means fail fast at startup from the environment/secret store; a hardcoded token is a rejected change regardless of whether it works.

### Subtopic breakdown

#### CLI structure

A CLI's command tree mirrors the API's resource tree: inventory list --site NYC, inventory create --site NYC <hostname>. Positional arguments carry values (the device id or hostname), options carry modifiers (filters, output format), and subcommands group related operations. The parse step converts sys.argv into structured values: the framework resolves the command name, validates flags, and fails unknown options with a usage error — conventionally exit code 2 — before any API call is attempted. Help text is generated from docstrings and option declarations, so --help documents itself. Click builds this tree from decorated functions; argparse builds the same tree from stdlib ArgumentParser and subparsers. Both end at the same place: a function receiving typed arguments that calls the API layer.
Structure decisions matter for question 5's responsibility matrix: parsing owns argv-to-values conversion only — it never authenticates, sends requests, or renders output. Keeping those layers separate is what makes the CLI testable: you can unit-test parsing without a server, and the HTTP layer without an argv. A CLI that merges parsing with HTTP logic cannot fail cleanly on bad input, and its error paths become untestable — the lead's review criterion in the scenario.
*Click command tree — group, subcommand, options, and a positional argument* (python)

```python
import click

@click.group()
def cli():
    """Acme device inventory CLI."""

@cli.group("inventory")
def inventory():
    """Commands for the device inventory API."""

@inventory.command("list")
@click.option("--site", help="Filter by site")
@click.option("--json", "as_json", is_flag=True, help="Emit raw JSON")
def list_devices(site, as_json):
    """List devices from the inventory API."""
    click.echo(f"list site={site} json={as_json}")

@inventory.command("create")
@click.argument("hostname")
@click.option("--site", required=True, help="Site the device belongs to")
def create_device(hostname, site):
    """Register a new device."""
    click.echo(f"create {hostname} in {site}")

if __name__ == "__main__":
    cli()
```

#### Calling a REST API

The HTTP client layer owns everything between structured arguments and parsed JSON: building the URL from the base URL plus path, attaching auth headers, setting a timeout, sending the request, and checking the status before parsing. A session object carries base_url, headers, and (httpx only) timeout defaults so every call inherits them; raise_for_status() converts non-2xx responses into exceptions the CLI can map to messages and exit codes instead of silently parsing an error body as if it were data. Timeout values are mandatory — a hung API call would block the CLI forever otherwise. JSON decoding is wrapped too: malformed responses raise JSONDecodeError, which the CLI reports as an error rather than a traceback.
Status handling follows the API's documented codes: 2xx proceeds, 401/403 fail with an auth message, 404 reports 'not found', 409 reports conflict, and transient failures (5xx, 429) may be retried with backoff while deterministic errors fail fast. Pagination matters for list endpoints: fetching 'all devices' without following cursors silently truncates results — the docs tell you whether responses are page-scoped and how to advance.
*requests-based client — session reuse, status checks, limit/offset pagination* (python)

```python
import requests

BASE_URL = "http://localhost:8000"

def list_devices(session: requests.Session, site: str | None = None) -> list[dict]:
    """GET /devices with an optional site filter; raise on non-2xx."""
    params = {"site": site} if site else {}
    resp = session.get(f"{BASE_URL}/devices", params=params, timeout=10.0)
    resp.raise_for_status()
    return resp.json()  # the 2.1 API returns a bare JSON list (no envelope/cursor)

def list_all_devices(session: requests.Session, page_size: int = 500) -> list[dict]:
    """Page with limit/offset if the API supports it; stop on a short page."""
    devices: list[dict] = []
    offset = 0
    while True:
        resp = session.get(f"{BASE_URL}/devices",
                           params={"limit": page_size, "offset": offset}, timeout=10.0)
        resp.raise_for_status()
        batch = resp.json()
        if isinstance(batch, dict):  # envelope-shaped APIs: items live under a key
            batch = batch.get("items") or batch.get("results") or []
        devices.extend(batch)
        if len(batch) < page_size:
            return devices
        offset += page_size
```

#### Auth handling

Credentials come from the environment or a secret store at runtime — never from source code. The scenario's junior engineer hardcoded an API token 'to make it work fast' and the lead rejected it: hardcoded secrets enter version control, leak through every clone and backup, survive nothing when rotation happens, and make audit and revocation impossible. The correct pattern is fail-fast: read the token from an environment variable (or fetch it from Vault or a cloud secret manager), and exit with a usage error pointing at setup when it is absent — never fall back to a baked-in value. The authed session then attaches Authorization: Bearer <token> to every request, so credential handling is one concern in one place.
Auth failures are mapped explicitly so operators see what happened: 401 means missing or invalid credentials (not authenticated), 403 means authenticated but not permitted. Secrets must also be kept out of logs and error messages — printing headers or URLs that embed credentials leaks them into stdout and CI logs. Environment variables are the 12-factor default; secret stores are the production answer; options mentioning 'a config file next to the script' or 'a constant in the source' are usually wrong.
*authed_session() — token from the environment, fail fast when absent* (python)

```python
import os

import requests

def authed_session() -> requests.Session:
    """Build a session carrying the API token from the environment."""
    token = os.environ.get("INVENTORY_API_TOKEN")
    if not token:
        raise SystemExit(
            "INVENTORY_API_TOKEN is not set — export it or load it from the secret store"
        )
    session = requests.Session()
    session.headers["Authorization"] = f"Bearer {token}"
    session.headers["Content-Type"] = "application/json"
    session.headers["Accept"] = "application/json"
    return session
```
*Credential sourcing at runtime — environment or secret store, never source* (bash)

```bash
# Credentials live outside source — environment or secret store at runtime
export INVENTORY_URL=http://localhost:8000
# Fetch the token from the secret store into the environment (rotation-safe):
export INVENTORY_API_TOKEN=$(vault kv get -field=token secret/acme/inventory)
# Wrong pattern — hardcoded in source, committed to git, rejected in review:
#   INVENTORY_API_TOKEN = "acme-lab-token-2026"
python inventory_cli.py list
echo "exit=$?"   # non-zero when credentials are missing or rejected
```

#### Exit codes & output formatting

Exit codes are how the CLI communicates outcome to scripts and CI: 0 for success, non-zero for failure, with usage errors conventionally exiting 2. A well-designed CLI maps each failure class to a distinct code — auth failures, missing resources, conflicts, connection errors — so pipelines can branch on the code instead of parsing stdout. Always exiting 0 hides failures from automation: a cron job or CI step would treat a 401 as success. The rendering layer stays orthogonal to this: human output is formatted (aligned columns or tables via rich), while --json emits the raw API response for machines.
Two output modes cover the audience split: humans read aligned text or rich tables; scripts and CI consume stable JSON. Neither mode should leak credentials — redact any header or URL that embeds a token. Formatting also implies structure decisions: if the API changes its payload shape, the human formatter may need updating while the --json path passes through unchanged, which is why keeping the two render paths separate keeps the CLI honest.
*render() and exit_for_status() — output modes mapped to exit codes* (python)

```python
import json
import sys

def render(devices: list[dict], as_json: bool) -> int:
    """Print results. Exit codes (ONE scheme for the whole CLI):
    0 = success, 1 = API returned an HTTP error, 2 = connection/transport
    failure (Click usage errors also exit 2 by framework convention)."""
    if as_json:
        print(json.dumps(devices))
        return 0
    if not devices:
        print("no devices found", file=sys.stderr)
        return 0
    for d in devices:
        print(f"{d['id']:>4}  {d['hostname']:<14} {d['site']:<6} {d['os']}")
    return 0

def exit_for_status(status_code: int) -> int:
    """Map any HTTP error status to exit code 1 (stderr carries the detail)."""
    return 0 if 200 <= status_code < 300 else 1
```


### Hands-on lab task (Module 2 style)

> **Task — Write a CLI that consumes the inventory API safely:** Create inventory_cli.py — a Click CLI with a 'list' command that reads the API token from INVENTORY_API_TOKEN (failing with a usage error when unset), calls GET /devices through an httpx session, maps HTTP errors to messages with non-zero exit codes, and supports --json output. Verify the missing-token path and the happy path against the API from topic 2.1's lab.

```bash
cat > inventory_cli.py <<'EOF'
import json, os, sys
import click, httpx
BASE_URL = os.environ.get("INVENTORY_URL", "http://localhost:8000")
def client() -> httpx.Client:
    token = os.environ.get("INVENTORY_API_TOKEN")
    if not token:
        raise click.UsageError("INVENTORY_API_TOKEN is not set")
    return httpx.Client(base_url=BASE_URL,
                        headers={"Authorization": f"Bearer {token}"},
                        timeout=10.0)
@click.group()
def cli():
    """Acme device inventory CLI."""
@cli.command("list")
@click.option("--json", "as_json", is_flag=True)
def list_devices(as_json):
    """List devices from the inventory API."""
    try:
        with client() as c:
            resp = c.get("/devices")
            resp.raise_for_status()
        data = resp.json()
    except httpx.HTTPStatusError as exc:
        click.echo(f"inventory API error: HTTP {exc.response.status_code}", err=True)
        sys.exit(1)
    except httpx.HTTPError as exc:
        click.echo(f"connection error: {exc}", err=True)
        sys.exit(2)
    if as_json:
        click.echo(json.dumps(data))
    else:
        for d in data:
            click.echo(f"{d['id']:>4}  {d['hostname']:<14} {d['site']:<6} {d['os']}")
if __name__ == "__main__":
    cli()
EOF
python inventory_cli.py list; echo "exit=$?"
export INVENTORY_URL=http://localhost:8000 INVENTORY_API_TOKEN=dev-token
python inventory_cli.py list --json | jq '.[0].hostname'
```

*Verification:* With no token exported, the CLI prints the usage error about INVENTORY_API_TOKEN and exits non-zero without contacting the API. With the token exported, 'list --json' prints the device array and jq extracts the hostname — proving the parsing, HTTP client, error handling, and secret layers each did their job.

### Practice questions (scenario-driven)

**D2-Q4.** *(Topic 2.2 · single-choice)* How should a CLI obtain the API token it uses to call the REST API?

- A. Store it in the device running-config
- B. Read it from an environment variable / secret store, never committed
- C. Put it in a comment in the script
- D. Hardcode it in the script and commit

<details>
<summary>Answer & explanation</summary>
**B.** Secrets belong in an environment variable / secret store, injected at runtime — never committed. Hardcoding (D) leaks credentials; comments (C) and running-config (A) are not secure secret storage.
</details>

**D2-Q5.** *(Topic 2.2 · matrix)* Tick the correct CLI concern for each task:

| Requirement | Argument parsing | HTTP client | Error handling | Secret storage |
|---|---|---|---|---|
| Parse get/list/add subcommands and flags |  |  |  |  |
| Obtain the API token securely |  |  |  |  |
| Call the REST API over HTTP |  |  |  |  |
| Exit non-zero with a message on a 404 |  |  |  |  |

<details>
<summary>Answer & explanation</summary>
**Parse get/list/add subcommands and flags → Argument parsing; Call the REST API over HTTP → HTTP client; Exit non-zero with a message on a 404 → Error handling; Obtain the API token securely → Secret storage.** Subcommands/flags → argument parsing (argparse/Click); call REST API → HTTP client (requests/httpx); exit on 404 → error handling; token securely → secret storage (env/secret store).
</details>

**D2-Q25.** *(Topic 2.2 · drag-and-drop)* Arrange one CLI invocation end-to-end in correct order:

```
[ ] Send the HTTP request with an explicit timeout
[ ] Load the API token from the environment / secret store
[ ] Parse argv into typed arguments (Click)
[ ] Render output (table or --json) and exit
[ ] Check the response status and map errors to stderr + exit code
```

<details>
<summary>Answer & explanation</summary>
**Parse argv into typed arguments (Click) → Load the API token from the environment / secret store → Send the HTTP request with an explicit timeout → Check the response status and map errors to stderr + exit code → Render output (table or --json) and exit.** Parse → load credentials from env/secret store → authenticated request with timeout → status handling with the course exit-code scheme (0 success, 1 HTTP error, 2 transport) → render. Secret storage belongs to configuration loading, never to parsing or rendering.
</details>

**D2-Q26.** *(Topic 2.2 · single-choice)* The inventory API is down: the CLI's request gets connection refused (no HTTP response at all). Per this course's unified exit-code scheme, what should the CLI do?

- A. Exit 1 (the same code used for any HTTP error status)
- B. Exit 2 with a connection error on stderr (transport failure)
- C. Exit 0 and print an empty device list
- D. Retry forever until the API returns, with no timeout

<details>
<summary>Answer & explanation</summary>
**B.** No HTTP response means a transport failure: report it on stderr and exit 2 (1 is reserved for HTTP error statuses; usage errors also use 2 by framework convention and are distinguished by their message). Exit 0 would lie to scripts/CI, and unbounded retries hang the pipeline.
</details>

> **Summary:** A REST-consuming CLI is a parse → authenticate → request → status-check → parse-JSON → render pipeline with explicit exit codes. Credentials come from environment variables or a secret store at runtime — never hardcoded source — which is exactly why Acme's lead rejected the junior engineer's 'fast' fix.

---

## Topic 2.3 — Consume and use a new API, given the documentation (REST & GraphQL)

Mental model: read the documentation before you write a line of client code, and extract four facts first — base URL, authentication, request/pagination shape, and the error model. REST means many endpoints and cacheable GETs; GraphQL means one endpoint whose response mirrors your query, errors included.

Consuming a new API means reading its documentation — base URL, auth scheme, endpoints, payload shapes, status codes, and pagination — and driving it correctly without guessing. REST APIs are consumed per-resource: many endpoints, HTTP verbs, cacheable GETs. GraphQL APIs are consumed through a single endpoint where you send a query describing exactly the fields you want, and the response mirrors the shape of your query. The exam gives you documentation and tests whether you can pick the right style, build the right request, and interpret the response.

*Why it matters:* Question 6 tests GraphQL's single endpoint and query-shaped responses; question 7 is a REST-vs-GraphQL matrix (many endpoints → REST, single endpoint → GraphQL, nested fields → GraphQL, HTTP caching → REST). The scenario's topology service is GraphQL, so these items sit directly in the Acme narrative.

### Key concepts

- **Reading API documentation** — Docs tell you four things you must extract before writing a client: the base URL and paths, the auth scheme (header, token type), the request shape (parameters, payload schema), and the response shape plus status codes. Everything else — retries, pagination — follows from those.
- **REST consumption** — One endpoint per resource or collection: GET /devices, POST /devices, GET /devices/42. Each call fetches one resource shape; getting related data often means several round trips. GET responses are cacheable per HTTP semantics. *(tool: curl / httpx)*
- **GraphQL consumption** — Conventionally every request POSTs a query document to a single /graphql endpoint (GET queries are legal; mutations must POST). The query names fields and nesting depth explicitly; variables parameterize it; the response JSON mirrors the query structure exactly — no over-fetching, no under-fetching. *(tool: GraphQL)*
- **GraphQL concepts** — Queries read, mutations change; the schema is introspectable (you can ask the server what fields exist); aliases rename fields; fragments reuse field sets; errors can appear inside an HTTP 200 body as an 'errors' array.
- **REST vs GraphQL trade-offs** — REST wins on simplicity, HTTP caching, and many-endpoint resource APIs. GraphQL wins on single-endpoint access, nested data in one request, and client-shaped responses. The exam matrix maps each property to exactly one style.
- **Practical consumption tools** — curl for quick probes, httpx/requests for programmatic calls, and generated clients from OpenAPI (REST) or schema codegen (GraphQL) for application code. Postman/Insomnia collections are the exploratory equivalent.
- **Response interpretation** — GraphQL EXECUTION errors commonly arrive inside an HTTP 200 body as an 'errors' array — always inspect the body. (Parse/validation errors may return 400, and auth failures 401 before execution; REST encodes all failures in status codes.) REST encodes failures in status codes. Confusing the two error models is a classic distractor.

### Installation & setup — requests (REST consumption)

1. **Install the HTTP client library**

```bash
pip install requests
```

*Also usable with httpx for async consumption.*

2. **Probe the API with curl first**

```bash
curl -s -H "Authorization: Bearer $INVENTORY_API_TOKEN" \
  http://localhost:8000/devices
```

3. **Verify the install**

```bash
python -c "import requests; print(requests.__version__)"
```


### Installation & setup — GraphQL consumption (curl or graphql-core)

1. **Query a service with curl (no install needed)**

```bash
curl -s -X POST https://topology.acme.example/graphql \
  -H "Content-Type: application/json" \
  -d '{"query": "{ site(name: \"NYC\") { name } }"}'
```

*One endpoint, POSTed query documents.*

2. **Or install graphql-core for Python clients**

```bash
pip install graphql-core
```

3. **Verify the install**

```bash
python -c "import graphql; print(graphql.__version__)"
```


### How GraphQL works: one endpoint, query-shaped responses

A GraphQL service exposes exactly one HTTP endpoint (conventionally /graphql) that accepts POSTed query documents. You describe the data you want — fields and nesting — and the server returns JSON shaped exactly like your query. No endpoint sprawl, no over-fetching: if you ask for switches and their links, you get switches and their links, nothing more. Acme's topology service is built this way:
*A GraphQL query with variables — the request is a single POST to one endpoint* (bash)

```bash
curl -s -X POST https://topology.acme.example/graphql \
  -H "Content-Type: application/json" \
  -d '{
    "query": "query Topology($site: String!) {
                site(name: $site) {
                  name
                  switches { hostname mgmtIp links { peer } }
                }
              }",
    "variables": { "site": "NYC" }
  }'
```
*The response mirrors the query structure field for field* (json)

```json
{
  "data": {
    "site": {
      "name": "NYC",
      "switches": [
        { "hostname": "nyc-sw-01", "mgmtIp": "10.0.1.1",
          "links": [ { "peer": "nyc-sw-02" } ] }
      ]
    }
  }
}
```
- Queries read data; mutations change it — both travel through the same endpoint.
- The schema is introspectable: you can ask the server which fields exist before writing queries.
- Variables make queries reusable; aliases rename fields; fragments reuse field sets.

### How REST consumption works: endpoints, verbs, caching

REST consumption is per-resource: the docs list one endpoint per resource or collection, each bound to an HTTP verb. Reading documentation means mapping your intent to the right endpoint and verb, then checking the documented status codes and payload schema:
1. Find the resource in the docs (e.g., /devices) and note the verbs it supports.
2. Check the auth scheme — header name, token format — before the first call.
3. Build the request: path, query parameters, payload schema for POST/PUT.
4. Read the documented status codes: 200/201 success shapes, 404 absence, 409 conflicts.
5. Note pagination and caching semantics — GET responses may be cacheable per HTTP semantics, which is a REST advantage GraphQL does not get for free.
*The same data over REST: two endpoints, two round trips, cacheable GETs* (bash)

```bash
curl -s https://inventory.acme.example/devices?site=NYC
curl -s https://inventory.acme.example/devices/42/links
```
> **Tip:** HTTP caching (ETag/Cache-Control on GET responses) is a REST property; GraphQL responses are POSTed queries and do not benefit from standard HTTP caching the same way.

### Code and configuration in practice: consuming both styles in Python

Programmatic consumption uses httpx for both styles. The REST client branches on status codes; the GraphQL client must inspect the body even on HTTP 200:
*consume.py — REST fetch with status handling, GraphQL query with error inspection* (python)

```python
import httpx

def fetch_device(base: str, device_id: int, token: str) -> dict:
    resp = httpx.get(
        f"{base}/devices/{device_id}",
        headers={"Authorization": f"Bearer {token}"},
        timeout=10.0,
    )
    resp.raise_for_status()
    return resp.json()

def fetch_topology(base: str, site: str) -> dict:
    query = {
        "query": "query ($site: String!) { site(name: $site) { name "
                 "switches { hostname links { peer } } } }",
        "variables": {"site": site},
    }
    resp = httpx.post(f"{base}/graphql", json=query, timeout=10.0)
    resp.raise_for_status()
    body = resp.json()
    if "errors" in body:
        raise RuntimeError(f"GraphQL errors: {body['errors']}")
    return body["data"]
```
- REST failures live in the status code; GraphQL execution failures live in the 200 body's errors array (parse/validation errors may use status codes).
- Both clients set timeouts and auth headers from configuration — never from source.
- OpenAPI (REST) and schema introspection (GraphQL) let you generate typed clients instead of hand-rolling JSON.

### REST vs GraphQL: the comparison matrix

Question 7 is a straight mapping exercise. Learn which property belongs to which style — the distractors swap them:
**REST vs GraphQL properties (exam matrix)**

| Property | Style that owns it | Why |
|---|---|---|
| Many endpoints, one per resource | REST | Resource URLs identify each resource; verbs operate on them |
| Single endpoint for everything | GraphQL | One /graphql endpoint accepts queries and mutations |
| Nested fields fetched in one request | GraphQL | The query shape declares nesting; response mirrors it |
| HTTP caching of responses | REST | GET responses carry Cache-Control/ETag semantics |
| Over/under-fetching risk | GraphQL solves it | Clients request exactly the fields they need |
| Error model | REST: status codes / GraphQL: errors in body | GraphQL returns 200 even when the query failed |
Decision heuristic: if the data is a set of independently-addressed resources with cacheable reads, REST is simpler. If clients need arbitrary nesting from one service and endpoint sprawl is the pain, GraphQL pays off.

### Common pitfalls & troubleshooting

Traps when consuming an unfamiliar API:
- Treating GraphQL 200 as success: queries with execution errors still return HTTP 200 with an 'errors' array (parse/validation errors may be 400; auth fails 401 first) — always inspect the body.
- Guessing endpoints: REST docs list endpoints explicitly; if you invented /device instead of /devices, you get 404 — read the docs, don't infer.
- Under-fetching on REST: related data often needs extra calls (or GraphQL nesting); counting round trips matters for latency budgets.
- Auth scheme mismatch: header-based Bearer tokens vs query-parameter keys behave differently on failure (401 vs empty responses) — match the documented scheme exactly.
- Pagination ignorance: lists may be page-scoped (next cursor/offset); fetching 'all devices' without following pagination silently truncates results.
- Mutation/query confusion: GraphQL mutations change state — sending a mutation where a query was intended can modify production data.
> **Warning:** The single most common exam trap: 'GraphQL errors are signaled by HTTP status codes.' False — GraphQL errors arrive inside an HTTP 200 response body as an 'errors' array; status-code-based errors are the REST model.

### Exam tips

- Anchor on two facts: GraphQL = single endpoint + response mirrors query shape; REST = many endpoints + resource-shaped responses + HTTP caching.
- For matrix items, assign each property to exactly one style — mixed options are usually wrong.
- Remember GraphQL's error model (errors inside a 200 body) versus REST's (status codes).
- When docs are provided, extract base URL, auth, endpoint paths, and payload schema before touching code.
- Nested fields in one request is the GraphQL tell; multiple round trips for related resources is the REST tell.
<details>
<summary>Worked example (Q6): identifying GraphQL characteristics</summary>

Scenario: Acme's topology service is documented with one endpoint and query documents. Question: which statements describe it?

1. Single endpoint: yes — all reads and writes POST to /graphql.
2. Query-shaped responses: yes — the response JSON mirrors the query's field selection and nesting exactly.
3. Many endpoints per resource: no — that is the REST model.
4. HTTP caching of responses: not a GraphQL property — GET/Cache-Control semantics belong to REST.
5. Answer: single endpoint + query-shaped responses.

</details>
<details>
<summary>Worked example (Q7): the REST vs GraphQL matrix</summary>

Scenario: match properties to styles for the platform's API choice.

**Mapping exercise**

| Property | Correct owner |
|---|---|
| Many endpoints | REST |
| Single endpoint | GraphQL |
| Nested fields in one request | GraphQL |
| HTTP caching | REST |

Reasoning: endpoints-per-resource and cacheable GETs are intrinsic to REST's resource model; single-endpoint access and client-shaped nested responses are intrinsic to GraphQL's query model. Any option assigning caching to GraphQL or endpoint sprawl to GraphQL is the distractor.

</details>

### Key takeaways

- Extract four facts from any new API's docs first: base URL/paths, authentication, request schema with pagination, and the response/error model.
- REST: many endpoints, server-shaped responses, cacheable GETs, errors in HTTP status codes.
- GraphQL: single endpoint, client-shaped responses in one round trip, execution errors inside an HTTP 200 errors array (parse/validation may still be 400, auth 401 first).
- GraphQL queries may use GET, mutations must POST; variables parameterize documents, fragments reuse field sets.

### Subtopic breakdown

#### 2.3.a — REST

Consuming a REST API starts from its documentation, which tells you four things before you write a client: the base URL and endpoint paths, the auth scheme (header name, token format), the request shape (parameters and payload schemas), and the response shapes with status codes. REST consumption is per-resource — many endpoints, one per resource or collection — so getting related data often means several round trips. GET responses carry Cache-Control/ETag semantics and are cacheable per HTTP semantics, which is a REST advantage GraphQL does not get for free. Build requests exactly as documented: inventing /device instead of /devices yields 404, and guessing the auth scheme yields confusing failures.
Failures live in status codes: 200/201 success shapes, 404 absence, 409 conflicts, 401 missing credentials. List endpoints may be page-scoped with next cursors or offsets — fetching 'all' without following pagination silently truncates. For application code, generated clients from the OpenAPI spec replace hand-rolled JSON handling; curl and requests/httpx cover exploration and scripting. The docs-first discipline is the exam's point: extract, then build, then interpret — never guess.
*REST consumption with requests — status handling and pagination cursors* (python)

```python
import requests

def fetch_device(base: str, device_id: int, token: str) -> dict:
    """GET one device; failures live in the status code."""
    resp = requests.get(
        f"{base}/devices/{device_id}",
        headers={"Authorization": f"Bearer {token}"},
        timeout=10.0,
    )
    resp.raise_for_status()
    return resp.json()

def list_all_devices(base: str, token: str) -> list[dict]:
    """Follow pagination cursors until the API reports no next page."""
    devices: list[dict] = []
    cursor = None
    while True:
        params = {"cursor": cursor} if cursor else {}
        resp = requests.get(
            f"{base}/devices",
            params=params,
            headers={"Authorization": f"Bearer {token}"},
            timeout=10.0,
        )
        resp.raise_for_status()
        body = resp.json()
        devices.extend(body["items"])
        cursor = body.get("next_cursor")
        if not cursor:
            return devices
```

#### 2.3.b — GraphQL

A GraphQL service exposes exactly one HTTP endpoint, conventionally /graphql, that accepts POSTed query documents. You describe the data you want — fields, nesting depth, variables — and the server returns JSON shaped exactly like your query: no over-fetching, no under-fetching. Queries read data; mutations change it; both travel through the same endpoint. The schema is introspectable, so you can ask the server which fields exist before writing queries, and aliases rename fields while fragments reuse field sets across selections. Variables parameterize queries so one document serves many inputs. This single-endpoint model is what question 6 tests: one endpoint plus query-shaped responses identify GraphQL.
GraphQL's error model differs from REST's and is the classic distractor: a query with errors still returns HTTP 200 with an 'errors' array inside the body — status-code-based failure signaling belongs to REST, not GraphQL. Always inspect the body before treating data as valid. Decision heuristic: if the data is a set of independently-addressed resources with cacheable reads, REST is simpler; if clients need arbitrary nesting from one service and endpoint sprawl is the pain, GraphQL pays off.
*One endpoint, one query document — variables plus a reusable fragment* (bash)

```bash
# Single POST to /graphql; the query names every field; variables parameterize it
curl -s -X POST https://topology.acme.example/graphql \
  -H "Content-Type: application/json" \
  -d '{
    "query": "query Links($site: String!) {
                site(name: $site) {
                  name
                  switches {
                    hostname
                    ...LinkFields
                  }
                }
              }
              fragment LinkFields on Switch {
                links { peer state }
              }",
    "variables": { "site": "NYC" }
  }'
# The response JSON mirrors the query structure field for field;
# query errors arrive inside the HTTP 200 body as an "errors" array.
```


### Hands-on lab task (Module 2 style)

> **Task — Consume a GraphQL topology API and a REST inventory API:** Write consume.py that (1) POSTs a GraphQL query to a local mock /graphql endpoint requesting site name, switches, and nested links, inspecting the body's errors array even on HTTP 200; and (2) GETs a device from the inventory API from topic 2.1's lab with status-code handling. Verify both outputs.

```bash
cat > mock_graphql.py <<'EOF'
from fastapi import FastAPI
from pydantic import BaseModel
app = FastAPI()
class Query(BaseModel):
    query: str
    variables: dict | None = None
@app.post("/graphql")
def graphql(q: Query):
    if "switches" not in q.query:
        return {"errors": [{"message": "query must request switches"}]}
    return {"data": {"site": {"name": "NYC", "switches": [
        {"hostname": "nyc-sw-01", "links": [{"peer": "nyc-sw-02"}]}]}}}
EOF
cat > consume.py <<'EOF'
import httpx
def fetch_topology(base: str) -> dict:
    query = {"query": "query ($site: String!) { site(name: $site) { name "
                      "switches { hostname links { peer } } } }",
             "variables": {"site": "NYC"}}
    resp = httpx.post(f"{base}/graphql", json=query, timeout=10.0)
    resp.raise_for_status()
    body = resp.json()
    if "errors" in body:
        raise RuntimeError(f"GraphQL errors: {body['errors']}")
    return body["data"]

def fetch_device(base: str, device_id: int) -> dict:
    resp = httpx.get(f"{base}/devices/{device_id}", timeout=10.0)
    resp.raise_for_status()
    return resp.json()

if __name__ == "__main__":
    print("topology:", fetch_topology("http://localhost:8001"))
    print("device:", fetch_device("http://localhost:8000", 1))
EOF
uvicorn mock_graphql:app --port 8001 &
uvicorn inventory:app --port 8000 &   # from topic 2.1 lab
sleep 2
python consume.py
```

*Verification:* consume.py prints the topology dict whose 'switches' list contains nested 'links' — one request, query-shaped response — and the device dict from the REST API. Sending a query that omits 'switches' makes fetch_topology raise with the errors array contents despite HTTP 200, proving you inspect GraphQL bodies rather than trusting status codes.

### Practice questions (scenario-driven)

**D2-Q6.** *(Topic 2.3 · single-choice)* How does a GraphQL client retrieve data?

- A. Open an SSH session
- B. Call many endpoints, one per resource
- C. Use SOAP envelopes
- D. Send a query/mutation to a single endpoint and shape the response with the query

<details>
<summary>Answer & explanation</summary>
**D.** GraphQL uses a single endpoint with a query language; the query shapes the nested response. REST (B) uses multiple endpoints per resource; SOAP (C) and SSH (A) are unrelated.
</details>

**D2-Q7.** *(Topic 2.3 · matrix)* Tick the correct API style for each requirement:

| Requirement | REST | GraphQL |
|---|---|---|
| Single endpoint, query shapes the response |  |  |
| Need nested fields in one request |  |  |
| Cache per-endpoint with standard HTTP caching |  |  |
| Many endpoints, one per resource, verb-driven |  |  |

<details>
<summary>Answer & explanation</summary>
**Many endpoints, one per resource, verb-driven → REST; Single endpoint, query shapes the response → GraphQL; Need nested fields in one request → GraphQL; Cache per-endpoint with standard HTTP caching → REST.** Many endpoints/verb-driven → REST; single endpoint/query → GraphQL; nested fields in one request → GraphQL; standard HTTP caching per endpoint → REST.
</details>

**D2-Q27.** *(Topic 2.3 · drag-and-drop)* Arrange consuming a NEW API from its documentation, before writing client code:

```
[ ] Determine the request schema, query and pagination parameters
[ ] Write the client and test both success and error paths
[ ] Extract base URL, paths, and the authentication scheme
[ ] Understand the response and error model (status codes vs in-body errors)
```

<details>
<summary>Answer & explanation</summary>
**Extract base URL, paths, and the authentication scheme → Determine the request schema, query and pagination parameters → Understand the response and error model (status codes vs in-body errors) → Write the client and test both success and error paths.** Docs-first consumption: base URL + auth, then request/pagination shape, then the response/error model (REST status codes vs GraphQL-style in-body errors), then code against both paths. Guessing endpoints or error shapes from habit is the classic failure.
</details>

**D2-Q28.** *(Topic 2.3 · multiple-answer)* Which are correct REST/GraphQL consumption facts? (Select all that apply)

- A. REST GET responses are HTTP-cacheable (ETag / Cache-Control); GraphQL POST queries are not natively cacheable
- B. GraphQL queries may use GET; mutations must use POST
- C. GraphQL execution errors can arrive inside an HTTP 200 body under an "errors" array — inspect the body, do not trust the status alone
- D. GraphQL exposes one endpoint per resource, like REST

<details>
<summary>Answer & explanation</summary>
**A, B, C.** REST is many endpoints with native HTTP caching; GraphQL is a single endpoint with client-shaped responses, execution errors in the 200 body, and GET-legal queries (mutations POST). Parse/validation errors may still be HTTP 400, and auth fails 401 before execution.
</details>

> **Summary:** Consuming an unfamiliar API means extracting base URL, auth, endpoints, and payload shapes from documentation, then matching the style to the data: many endpoints and cacheable GETs mean REST; a single conventional endpoint (/graphql) with query-shaped nested responses means GraphQL — whose errors live inside an HTTP 200 body, not in status codes.

---

## Topic 2.4 — Build Python-based MCP servers for LLM integration (NEW in v1.2)

Mental model: an MCP server is a capability menu published over JSON-RPC — tools the model may call, resources the app controls, prompts the user selects. Security is layered on top: authentication decides who may connect, authorization decides what they may do, and elicitation plus audit logging keep destructive calls accountable.

The Model Context Protocol (MCP) standardizes how LLM applications discover and use server capabilities: tools (actions the model may call), resources (read-only data identified by URIs), and prompts (user-selectable templates), exchanged as JSON-RPC messages. Python MCP servers are built with the official MCP SDK or FastMCP, where decorated functions become primitives with schemas generated from type hints. Servers connect over stdio (local subprocess) or streamable HTTP (remote), and v1.2 adds elicitation — servers asking users for missing input mid-call — plus auth, logging/auditing, custom metadata, and structured I/O concerns.

*Why it matters:* 2.4 is NEW in v1.2 and carries six question-bank items: authentication versus authorization (Q8), capability-to-purpose matching (Q9), guardrails against the lethal trifecta (Q10), the stdio transport (Q11), and elicitation (Q23). The scenario's MCP servers — letting an LLM act on the network — are where the security-reviewer narrative lives.

### Key concepts

- **MCP architecture** — An MCP host runs one or more clients; each client holds a 1:1 connection to a server. Discovery is protocol-driven: the client calls list_tools/list_resources/list_prompts and receives schemas it can hand to the model. All messages are JSON-RPC. *(tool: MCP)*
- **Primitives** — Tools are model-controlled actions (invoke a function); resources are application-controlled read-only data with URI names (inventory://sites); prompts are user-controlled templates the human selects. Each primitive has a distinct control model — that distinction is question 9.
- **Python SDK / FastMCP** — FastMCP exposes functions as primitives with decorators: @mcp.tool(), @mcp.resource(), @mcp.prompt(). Type hints and docstrings become the JSON schema and description; a Context object provides elicitation, logging, and metadata access. *(tool: FastMCP / mcp SDK)*
- **Transports** — stdio: the client spawns the server as a subprocess and exchanges JSON-RPC over stdin/stdout — the default for local tools. Streamable HTTP: servers reachable over the network with session semantics and OAuth-based auth. Question 11 tests which transport matches which deployment. *(tool: stdio / streamable HTTP)*
- **Authentication vs authorization** — Authentication controls who may connect and call the server (identity); authorization controls what an authenticated identity may do (scopes/permissions per tool). Question 8 tests the pair — options that swap them are the distractor.
- **The lethal trifecta** — An agent becomes exploitable when it has all three: access to private data, an exfiltration channel, and exposure to untrusted content. Guardrails break at least one leg: least-privilege tools, allowlists, human approval for destructive actions, and separating untrusted input from privileged operations.
- **Elicitation** — A server can request missing input from the user mid-call via ctx.elicit(...) instead of demanding every parameter upfront — used for confirmations and clarifications. Question 23 tests this mid-execution input-gathering property. *(tool: ctx.elicit)*
- **Logging, auditing, metadata, structured I/O** — Servers emit structured logs and audit records of tool invocations (who called what, when, with which arguments); custom metadata carries tenant/request context; structured output schemas type the tool results so clients can parse them deterministically.
- **async/await and decorators (60-second primer)** — async def + await let one Python process interleave many network waits without a thread per device; the FastMCP decorators (@mcp.tool(), @mcp.resource(...), @mcp.prompt()) register the function under the decorated name, turning type hints into schemas.

### Installation & setup — MCP Python SDK

1. **Check the Python version**

```bash
python3 --version
```

*The SDK requires Python 3.11+.*

2. **Install the SDK with CLI extras**

```bash
pip install ""mcp[cli]>=1,<2""
```

*Official PyPI package is mcp; uv add "mcp[cli]" works too.*

3. **Verify the install**

```bash
python -c "import mcp; print(mcp.__version__ if hasattr(mcp, '__version__') else 'mcp SDK ok')"
mcp --version 2>/dev/null || echo "CLI entry point available"
```


### Installation & setup — FastMCP

1. **Install FastMCP from PyPI**

```bash
pip install "mcp[cli]>=1,<2"  # official SDK; FastMCP is bundled as mcp.server.fastmcp
```

*Pin mcp<2 (v1 API: mcp.server.fastmcp) for the v2 line the lab examples target.*

2. **Verify the install**

```bash
python -c "import fastmcp; print(fastmcp.__version__)"
fastmcp version
```


### How MCP works: primitives and discovery

An MCP server publishes capabilities; an MCP client (inside an LLM host) discovers them via protocol calls rather than hardcoding. The model then decides which tool to invoke with which arguments, using the schemas the server published. Three primitive types, three different control models:
**MCP primitives and who controls them**

| Primitive | Controlled by | Purpose | Example |
|---|---|---|---|
| Tool | The model | Executable actions with schemas | list_devices(site) |
| Resource | The application/client | Read-only data, URI-identified | inventory://sites |
| Prompt | The user | Selectable templates | reboot-checklist |
*FastMCP server — tools, resources, and prompts as decorated functions* (python)

```python
from mcp.server.fastmcp import FastMCP

mcp = FastMCP("acme-inventory")

DEVICES = [
    {"hostname": "nyc-sw-01", "site": "NYC", "os": "iosxe"},
    {"hostname": "nyc-sw-02", "site": "NYC", "os": "iosxe"},
]

@mcp.tool()
def list_devices(site: str | None = None) -> list[dict]:
    """List inventory devices, optionally filtered by site."""
    return [d for d in DEVICES if site is None or d["site"] == site]

@mcp.resource("inventory://sites")
def sites() -> list[str]:
    """All sites known to the inventory service."""
    return sorted({d["site"] for d in DEVICES})

@mcp.prompt()
def reboot_checklist(device: str) -> str:
    """Prompt template for a safe reboot workflow."""
    return f"Before rebooting {device}: verify redundancy, notify on-call."

if __name__ == "__main__":
    mcp.run()  # stdio transport (local subprocess) by default
```
- Type hints become the JSON schema; docstrings become the description the model reads.
- Discovery is list_tools/list_resources/list_prompts — no out-of-band contract needed.
- All messages are JSON-RPC over the chosen transport.

### Transports: stdio vs streamable HTTP

The transport decides how JSON-RPC messages travel. Question 11's scenario is the classic local case: a desktop LLM client spawning a Python server as a subprocess — that is stdio:
1. Client reads the server config (command, args, env).
2. Client spawns the server process; stdout/stdin carry JSON-RPC messages.
3. Client performs initialize, then list_tools/list_resources/list_prompts.
4. The model invokes tools; results return over the same pipes.
5. For remote/shared servers, use streamable HTTP instead — with auth and session semantics appropriate to network exposure.
*stdio server configuration — the client launches the server as a subprocess* (json)

```json
{
  "mcpServers": {
    "acme-inventory": {
      "command": "python",
      "args": ["server.py"],
      "env": {"INVENTORY_API_TOKEN": "${INVENTORY_API_TOKEN}"}
    }
  }
}
```
> **Tip:** stdio = local subprocess pipes (no network auth surface); streamable HTTP = remote service where authentication and authorization matter. Match the transport to the deployment before reasoning about auth.

### Code and configuration in practice: a guarded ops server

Acme's ops server exposes a read tool and a destructive reboot tool with least privilege and audit logging — the shape question 9's capability-matching expects:
*ops_server.py — least-privilege tools with audit logging and structured output* (python)

```python
import logging

from mcp.server.fastmcp import FastMCP

mcp = FastMCP("acme-ops")
log = logging.getLogger("acme-ops")

DEVICES = {
    "nyc-sw-01": {"hostname": "nyc-sw-01", "site": "NYC", "os": "iosxe"},
}

def dispatch_reboot(hostname: str) -> str:
    """Stand-in for the real dispatch (change ticket + device session)."""
    return f"reboot queued for {hostname} (dry-run in this example)"

@mcp.tool()
def get_device(hostname: str) -> dict:
    """Read one device's inventory record (read-only)."""
    log.info("tool=get_device host=%s", hostname)
    return DEVICES[hostname]

@mcp.tool()
def reboot_device(hostname: str, reason: str) -> str:
    """Reboot a device. Destructive — require an explicit reason."""
    if not reason:
        raise ValueError("reason is required for destructive actions")
    log.warning("tool=reboot_device host=%s reason=%s", hostname, reason)
    return dispatch_reboot(hostname)

@mcp.tool()
def list_devices(site: str | None = None) -> list[dict]:
    """List devices; read-only, safe for unattended use."""
    return [d for d in DEVICES.values() if site is None or d["site"] == site]

if __name__ == "__main__":
    mcp.run()  # stdio transport by default
```
- Read tools and write tools are separate primitives — the model cannot escalate from one to the other.
- Structured output (typed returns) lets clients parse results deterministically.
- Audit logs record who/what/when/arguments for every invocation.

### Security: auth, guardrails, and the lethal trifecta

Question 8 separates two words the exam loves to swap: authentication establishes identity (who may call); authorization establishes permissions (what they may do). Question 10 then tests guardrail design against the lethal trifecta — the three ingredients that make an LLM agent exploitable:
**The lethal trifecta and the guardrail that breaks it**

| Trifecta leg | What it looks like | Guardrail |
|---|---|---|
| Access to private data | Tools can read inventory, configs, credentials | Least-privilege tools; scope credentials narrowly |
| Exfiltration channel | Tools can send data anywhere (HTTP, email, web) | Allowlist destinations; block free-form outbound calls |
| Untrusted content | Model processes attacker-controlled text/web pages | Isolate untrusted input; never combine with privileged tools |
- Human-in-the-loop approval for destructive actions (reboots, deletes) breaks the action leg.
- Auth (identity) and authorization (permissions) are complementary: auth without authz lets any identity do everything.
- Custom metadata and structured I/O keep request context auditable across tools.
> **Warning:** A server that combines private-data access, an exfiltration channel, and untrusted content processing is exploitable even if every individual tool looks harmless. The security reviewer's warning in the scenario targets exactly this combination.

### Elicitation, logging, and structured I/O (2.4.b–e)

Elicitation lets a server ask the user for missing input during a tool call instead of failing upfront or guessing — confirmations, clarifications, and progressive disclosure. FastMCP exposes it through the Context object:
*Elicitation — typed yes/no confirmation before a destructive action* (python)

```python
from pydantic import BaseModel
from mcp.server.fastmcp import Context, FastMCP

mcp = FastMCP("acme-ops")

class ConfirmAction(BaseModel):
    """Typed elicitation schema: a yes/no the operator answers in the client."""
    confirm: bool

@mcp.tool()
async def reboot_device(device: str, ctx: Context) -> str:
    """Reboot a device after operator confirmation."""
    result = await ctx.elicit(
        message=f"Reboot {device}? This drops traffic.", schema=ConfirmAction)
    # result.action is 'accept' | 'decline' | 'cancel'; .data only set on accept
    if result.action == "accept" and result.data.confirm:
        return f"reboot dispatched for {device}"
    return "reboot cancelled by operator"
```
- Elicitation gathers missing input mid-call — question 23's defining property.
- Logging/auditing: structured records of every tool invocation support incident review.
- Custom metadata: carry tenant/request identifiers through tool calls for attribution.
- Structured I/O: typed inputs and outputs keep the model and client on the same contract.

### Exam tips

- Primitives: tools = model-controlled actions; resources = app-controlled read-only data; prompts = user-controlled templates. Match capability to purpose accordingly.
- Auth = who may call; authorization = what they may do. Options swapping the pair are distractors.
- stdio = local subprocess; streamable HTTP = remote with auth. Match transport to deployment.
- Lethal trifecta = private data access + exfiltration channel + untrusted content; guardrails must break at least one leg.
- Elicitation = server asks the user for missing input during a tool call.
<details>
<summary>Worked example (Q10): guardrails against the lethal trifecta</summary>

Scenario: Acme's security reviewer warns that the proposed MCP server configuration lets the LLM both read private configs and fetch arbitrary web content. Which guardrail design is safe?

1. Identify the legs present: private-data access (config tools) + untrusted content (web fetch). An exfiltration channel would complete the trifecta.
2. A safe design breaks a leg: allowlist outbound destinations, isolate untrusted content from privileged tools, or require human approval for outbound calls.
3. Options that merely add logging without restricting the combination do not break any leg — logging observes risk, it does not reduce it.
4. Answer: the design that constrains or separates at least one trifecta leg.

</details>
<details>
<summary>Worked example (Q11 + Q23): transport and elicitation pairing</summary>

Scenario: a desktop LLM client launches the inventory server locally; later, the reboot tool needs the operator to confirm a missing parameter.

1. Local subprocess with JSON-RPC over stdin/stdout = stdio transport (Q11).
2. Remote deployments instead use streamable HTTP with authentication (Q11 contrast).
3. Gathering missing input from the user mid-call = elicitation via ctx.elicit (Q23).
4. Answer: stdio for the local case; elicitation for mid-call input.

</details>

### Key takeaways

- Primitives: tools are model-controlled actions, resources are app-controlled read-only URIs, prompts are user-selected templates — all JSON-RPC, schemas generated from type hints.
- Transports: stdio spawns a local subprocess over stdin/stdout; streamable HTTP exposes a remote server and therefore needs transport authentication.
- Elicitation pauses a tool call mid-execution for typed human input/confirmation (schema model, check result.action then result.data); logging/auditing records identity, tool, arguments, and outcome.
- Authorization decisions come from verified presented claims/request metadata — never from the server's own environment and never from model-supplied tool arguments.

### Subtopic breakdown

#### 2.4.a — Authentication and Authorization

Authentication controls who may connect and call the server — it establishes identity. Authorization controls what an authenticated identity may do — scopes and permissions per tool or resource. The two are complementary: authentication without authorization lets every identity do everything, and authorization without authentication has no identity to attach permissions to. Question 8 tests the pair, and options that swap the two words are the planted distractors. The transport decides the auth surface: stdio servers run as local subprocesses where JSON-RPC travels over stdin/stdout pipes with no network auth surface, while streamable HTTP servers are reachable over the network and need authentication appropriate to that exposure — OAuth or bearer tokens with per-user scopes.
For production actions — reboots, deletes, credential-bearing reads — authorization must be explicit: least-privilege tools, scopes checked per invocation, and credentials scoped narrowly. A server that exposes destructive tools to any identity without scope checks is exactly what Acme's security reviewer warns about. The guardrail pattern combines authentication (identity verified) with authorization (permissions checked) and human approval for destructive actions, breaking at least one leg of the lethal trifecta rather than relying on any single mechanism.
*Identity verified, then per-tool scope checked before dispatch* (python)

```python
from mcp.server import Server
from mcp.types import TextContent, Tool

app = Server("acme-ops")

@app.list_tools()
async def list_tools() -> list[Tool]:
    return [
        Tool(
            name="reboot_device",
            description="Reboot a device (destructive — requires approval)",
            inputSchema={
                "type": "object",
                "properties": {"hostname": {"type": "string"}},
                "required": ["hostname"],
            },
        )
    ]

@app.call_tool()
async def call_tool(name: str, arguments: dict) -> list[TextContent]:
    # Authentication/authorization use claims PRESENTED BY THE CLIENT and verified
    # by the server (e.g. a Bearer token validated at the transport layer, whose
    # verified scopes arrive with the request) — never values read from the
    # server's own environment variables, which would authorize everyone equally.
    raise NotImplementedError("wire verified claims into this handler (see prose)")
    # if "ops.reboot" not in verified_scopes and name == "reboot_device":
    #     raise PermissionError("token lacks the ops.reboot scope")
```
<details>
<summary>Exam tip: authentication passed but authorization missing</summary>

Scenario: Acme's MCP server authenticates every client with a valid bearer token, yet any authenticated identity can invoke the reboot_device tool. Question: what is missing?

1. Authentication succeeded — identity is established, so 401-style failures are not the issue.
2. Authorization is missing: no scope or permission check gates the destructive tool per identity.
3. The fix is an authz layer: per-tool scopes (e.g., ops.reboot) checked before dispatch, plus human approval for destructive actions.
4. Answer: authorization — what an authenticated identity may do — must be enforced separately from authentication.

</details>

#### 2.4.b — Elicitations

Elicitation lets a server request missing input from the user mid-call instead of demanding every parameter upfront or guessing one. It is used for confirmations and clarifications — which device, which site, yes-or-no before a destructive action — and it is the mechanism behind human-in-the-loop guardrails. In FastMCP, tools declare a Context parameter and call ctx.elicit(...) with a message and a response type; the client surfaces the request to the human and the server receives an accepted, declined, or cancelled result it must handle explicitly. Question 23's defining property is exactly this: gathering missing input during execution rather than failing upfront.
Elicitation results are three-valued — accepted with data, declined, cancelled — and a well-written tool treats non-acceptance as a safe outcome (no action taken) rather than an error to retry. Combined with audit logging, elicitation gives operators a recorded confirmation trail for every destructive invocation: who was asked, what was asked, and what they answered. That trail is what turns 'the LLM rebooted a switch' from an incident into a reviewable event.
*ctx.elicit — typed confirmation before a destructive action* (python)

```python
from pydantic import BaseModel
from mcp.server.fastmcp import Context, FastMCP

mcp = FastMCP("acme-ops")

class ConfirmAction(BaseModel):
    """Typed elicitation schema: a yes/no the operator answers in the client."""
    confirm: bool

@mcp.tool()
async def delete_site(site: str, ctx: Context) -> str:
    """Delete every device record for a site — destructive, confirm first."""
    result = await ctx.elicit(
        message=f"Delete ALL devices in site '{site}'? This cannot be undone.", schema=ConfirmAction)
    # result.action is 'accept' | 'decline' | 'cancel'; .data only set on accept
    if result.action == "accept" and result.data.confirm:
        return f"site '{site}' deleted"
    return "reboot cancelled by operator"
```

#### 2.4.c — Logging/Auditing of activity

Auditing means recording every tool invocation — who called what, when, with which arguments — as structured records the team can review after an incident. Logging is the mechanism: the server emits log entries per call, with destructive operations at a higher severity than read-only ones, and the records carry caller identity, tool name, timestamp, and arguments. This accountability is what makes an LLM-driven ops server reviewable: when something unexpected happens on a device, the audit trail reconstructs the exact invocation chain rather than leaving 'the model probably did it' as the only story. Structured output and custom metadata feed the same records with request context.
Logging observes risk; it does not reduce it. A server that combines private-data access, an exfiltration channel, and untrusted content processing remains exploitable no matter how much it logs — the security reviewer's warning targets that combination, and the guardrails that break the lethal trifecta's legs are least-privilege tools, allowlists, and human approval. Auditing complements those guardrails: it does not replace them, but it makes every guardrail decision reviewable and every invocation attributable.
*audit_call() — structured records of every tool invocation* (python)

```python
import json
import logging
import os
import time

log = logging.getLogger("acme-ops.audit")
log.setLevel(logging.INFO)

def audit_call(identity: str, tool: str, arguments: dict, action: str) -> None:
    """Record one tool invocation as a structured audit line."""
    severity = logging.WARNING if action == "destructive" else logging.INFO
    record = {
        "identity": identity,
        "tool": tool,
        "arguments": arguments,
        "action": action,
        "ts": time.time(),
    }
    log.log(severity, json.dumps(record))
```

#### 2.4.d — Custom Metadata between client/server

Custom metadata carries application-defined context between client and server — request identifiers, tenant names, correlation ids, approval tokens — alongside the protocol's own fields. The server may use it for authorization decisions ONLY from transport-verified claims (for example the verified token sub/scopes) — client-supplied _meta on its own is not proof of identity and must be validated, routing (which backend handles this request?), and audit enrichment (which human approved this action?). Metadata travels per request rather than in the connection setup: one client session can carry different metadata per call, so authorization and auditing stay granular.
Design rules keep metadata trustworthy: values must be validated server-side (an attacker controls client headers unless the server treats them as claims from an authenticated identity), sensitive credentials must not ride in metadata (they leak into logs), and the client/server pair must agree on the schema — a missing key reads as missing context, not as permission. The exam's point is that metadata is context the server acts on, not decoration: what the server uses it for is the answer they test.
*Request-scoped metadata the server acts on (tenant + approval id)* (python)

```python
from mcp.server import Server
from mcp.types import TextContent

app = Server("acme-ops")

@app.call_tool()
async def call_tool(name: str, arguments: dict) -> list[TextContent]:
    # Custom metadata travels in the request _meta (or in verified token claims) —
    # NOT in tool `arguments`, which the model supplies and can simply lie about.
    # Read tenant/approval from the verified request context, e.g.:
    #   meta = request_context.meta  # _meta sent by the client, validated server-side
    #   tenant = meta.get("tenant"); approval = meta.get("approval_id")
    raise NotImplementedError("read validated _meta/claims here — never arguments")
```

#### 2.4.e — Structured data inputs/outputs

Structured data means typed schemas rather than free text: tool inputs are declared with JSON Schema (properties, types, required fields), so the client knows what to send and the server can validate before executing. Results may be unstructured content blocks or typed structuredContent (structured conformance applies only when an outputSchema is defined; outputSchema is optional) — so consumers can parse results programmatically instead of scraping prose. The exam tests this distinction: a tool returning JSON conforming to its declared schema is structured; a tool returning a paragraph of human text is not, no matter how polite the paragraph is.
Why it matters for MCP servers: an LLM host reads schemas to construct valid calls, so schema drift between declaration and implementation produces client errors, not silent successes. Structured outputs also feed audit logging (topic 2.4.c) — the recorded arguments are parseable because they conform to the declared schema. For destructive tools, the schema is the contract the approval flow checks: the exact arguments the human approved are the exact arguments that execute.
*Typed input schema + typed text output — structured both ways* (python)

```python
import json

from mcp.server import Server
from mcp.types import EmbeddedResource, TextContent, TextResourceContents, Tool

app = Server("acme-ops")

@app.list_tools()
async def list_tools() -> list[Tool]:
    return [
        Tool(
            name="get_device",
            description="Fetch one device's inventory record",
            inputSchema={
                "type": "object",
                "properties": {"hostname": {"type": "string"}},
                "required": ["hostname"],
            },
        )
    ]

@app.call_tool()
async def call_tool(name: str, arguments: dict) -> list[TextContent]:
    hostname = arguments["hostname"]
    payload = {"hostname": hostname, "os": "nxos", "site": "NYC"}
    return [
        TextContent(type="text", text=json.dumps(payload)),
        EmbeddedResource(
            type="resource",
            resource=TextResourceContents(
                uri=f"device://{hostname}", mimeType="application/json",
                text=json.dumps(payload)),
        ),
    ]
```


### Hands-on lab task (Module 2 style)

> **Task — Build a guarded FastMCP inventory server:** Create server.py — a FastMCP server exposing a read-only list_devices tool, an inventory://sites resource, and an async reboot_device tool that elicits operator confirmation before dispatching. Verify the server starts over the stdio transport and publishes its primitives.

```bash
cat > server.py <<'EOF'
import logging
from pydantic import BaseModel
from mcp.server.fastmcp import Context, FastMCP

DEVICES = [{"hostname": "nyc-sw-01", "site": "NYC"}]
log = logging.getLogger("acme-inventory")
mcp = FastMCP("acme-inventory")

class ConfirmReboot(BaseModel):
    confirm: bool

@mcp.tool()
def list_devices(site: str | None = None) -> list[dict]:
    """List inventory devices, optionally filtered by site (read-only)."""
    log.info("tool=list_devices site=%s", site)
    return [d for d in DEVICES if site is None or d["site"] == site]

@mcp.resource("inventory://sites")
def sites() -> list[str]:
    """All sites known to the inventory service."""
    return sorted({d["site"] for d in DEVICES})

@mcp.tool()
async def reboot_device(hostname: str, ctx: Context) -> str:
    """Reboot a device after operator confirmation (destructive)."""
    result = await ctx.elicit(
        message=f"Reboot {hostname}? This drops traffic.", schema=ConfirmReboot)
    if result.action == "accept" and result.data.confirm:
        log.warning("tool=reboot_device host=%s", hostname)
        return f"reboot dispatched for {hostname}"
    return "reboot cancelled by operator"

if __name__ == "__main__":
    mcp.run()  # stdio transport by default
EOF
python - <<'EOF'
import asyncio
from mcp import ClientSession, StdioServerParameters
from mcp.client.stdio import stdio_client

async def main():
    server = StdioServerParameters(command="python", args=["server.py"])
    async with stdio_client(server) as (read, write):
        async with ClientSession(read, write) as client:
            await client.initialize()
            tools = await client.list_tools()
            resources = await client.list_resources()
            print("tools:", [t.name for t in tools.tools],
                  "resources:", [str(r.uri) for r in resources.resources])
asyncio.run(main())
EOF
```

*Verification:* The client discovery prints tools ['list_devices', 'reboot_device'] and the resource inventory://sites — proving the server publishes all three primitive classes over the stdio transport. reboot_device's signature carries the Context, and its body elicits confirmation before dispatching, satisfying the guardrail pattern from the security review.

### Practice questions (scenario-driven)

**D2-Q8.** *(Topic 2.4 · single-choice)* Which MCP capability controls who may call a tool?

- A. 2.4.e Structured I/O
- B. 2.4.c Logging/Auditing
- C. 2.4.a Authentication & Authorization
- D. 2.4.b Elicitations

<details>
<summary>Answer & explanation</summary>
**C.** 2.4.a Authentication & Authorization controls who may call a tool (OAuth/bearer, per-user scope). Elicitation gathers missing input; logging records calls; structured I/O shapes data.
</details>

**D2-Q9.** *(Topic 2.4 · drag-and-drop)* Match each MCP capability (2.4.a–e) to its purpose:

Options: carry context between client/server · gather missing input mid-call · shape data inputs/outputs · control who may call the tool · record every call for accountability

<details>
<summary>Answer & explanation</summary>
**2.4.a Authentication/Authorization → control who may call the tool; 2.4.b Elicitations → gather missing input mid-call; 2.4.c Logging/Auditing → record every call for accountability; 2.4.d Custom metadata → carry context between client/server; 2.4.e Structured I/O → shape data inputs/outputs.** 2.4.a → control who may call; 2.4.b → gather missing input mid-call; 2.4.c → record every call for accountability; 2.4.d → carry context between client/server; 2.4.e → shape data I/O. This mapping is the heart of topic 2.4.
</details>

**D2-Q10.** *(Topic 2.4 · multiple-answer)* Which are key guardrails for an MCP-backed agentic solution? (Select all that apply)

- A. Require authentication on every tool
- B. Log/audit every call
- C. Validate tool inputs (structured schemas)
- D. Allow private data + untrusted content + external comms in one agent

<details>
<summary>Answer & explanation</summary>
**A, B, C.** Guardrails: require auth, validate inputs, log/audit. D is wrong — the "lethal trifecta" (private data + untrusted content + external comms) you must avoid, not a guardrail.
</details>

**D2-Q11.** *(Topic 2.4 · single-choice)* Which MCP transport is used to run a server locally over standard I/O?

- A. SNMP
- B. SOAP
- C. stdio
- D. FTP

<details>
<summary>Answer & explanation</summary>
**C.** MCP servers run over stdio (local standard I/O) or Streamable HTTP. SOAP/FTP/SNMP are unrelated protocols.
</details>

**D2-Q23.** *(Topic 2.4 · single-choice)* Which MCP capability gathers missing input from the user mid-call rather than failing?

- A. 2.4.c Logging/Auditing
- B. 2.4.a Authentication/Authorization
- C. 2.4.b Elicitations
- D. 2.4.d Custom metadata

<details>
<summary>Answer & explanation</summary>
**C.** 2.4.b Elicitations let the server request more input from the user mid-call, rather than failing. Auth (B) controls access; logging (A) records calls; metadata (D) carries context.
</details>

> **Summary:** An MCP server publishes tools (model-controlled), resources (app-controlled), and prompts (user-controlled) via JSON-RPC over stdio or streamable HTTP, with schemas generated from Python type hints. Security is layered: auth answers who may call, authorization answers what they may do, guardrails break the lethal trifecta's legs, and elicitation gathers missing input from the user mid-call.

---

## Topic 2.5 — Create a NETCONF filter by using XPath

Mental model: a NETCONF filter is a stencil held over the YANG data tree — only the part of the tree matching the stencil comes back. Subtree filters match XML structure (with the module namespace mandatory); XPath filters select by path and predicate instead.

NETCONF is an RPC-based network management protocol (RFC 6241) that carries XML operations — get, get-config, edit-config — over SSH or TLS. Its filters select which parts of a configuration or operational state a reply contains, and subtree filters select by XML structure (namespace selection, containment/selection/content-match nodes) — // descendant axes and [predicate] syntax belong to type="xpath" filters only: element names, attribute predicates, and descendant axes like //. Question 12 asks you to name a specific interface in a filter; question 13 tests the XPath concepts themselves — descendant-or-self (//), attribute predicates ([@attr='v']), and the subtree filter type.

*Why it matters:* NETCONF filtering sits at the heart of Domain 2's device-configuration items (2.5 and 2.6) and the scenario's NETCONF/RESTCONF pipeline driven from NetBox. Module 1 web items test filter syntax and which datastores filters apply to.

### Key concepts

- **NETCONF protocol** — NETCONF exchanges <rpc> documents containing one operation (get-config, get, edit-config, copy-config, ...) and receives matching <rpc-reply> documents. Transport is SSH (port 830) or TLS; messages are XML in defined namespaces. *(tool: NETCONF)*
- **Subtree filter** — A filter with type='subtree' whose body is an XML fragment: the server returns only the subtrees of the target datastore that match the fragment's nodes. Matching is structural — unspecified elements act as wildcards at their level.
- **XPath in filters** — XPath selects nodes: '/' is a path separator, '//' is descendant-or-self (match anywhere in the tree), '[predicate]' restricts matches (element-value predicates like [name='Gi0/1'] or attribute predicates like [@direction='down']), and '*' is a wildcard. *(tool: XPath)*
- **Datastores and filters** — get-config targets configuration datastores (running, candidate, startup); <get> retrieves operational state. The same subtree-filter syntax applies to both — the datastore decides which kind of data comes back.
- **Namespaces matter** — Filter fragments must declare the YANG module's namespace (xmlns) so the server can match elements to the right model; without it the element is a namespace wildcard (RFC 6241 §6.2.1) — declare the correct xmlns to target the intended module.
- **filter type attribute** — type='subtree' means XML-fragment semantics; type='xpath' means pure XPath expression semantics. The exam's questions focus on subtree filters — the common operational case.
- **Client tooling** — ncclient (Python) wraps NETCONF sessions and accepts (filter_type, filter_text) tuples for get_config/get; Cisco IOS-XR/NX-OS and other NOSs expose the same RPCs over SSH port 830. *(tool: ncclient)*
- **XML namespaces (60-second primer)** — YANG data is XML-tagged with a namespace URI (xmlns="urn:ietf:params:xml:ns:yang:ietf-interfaces"). A subtree filter element must carry the right xmlns or it matches nothing; element names alone are ambiguous without the namespace.

### Installation & setup — ncclient

1. **Create and activate a virtual environment**

```bash
python3 -m venv .venv
source .venv/bin/activate
```

2. **Install ncclient**

```bash
pip install ncclient
```

*Pulls paramiko for the SSH transport; needs lxml for XML.*

3. **Verify the install**

```bash
python -c "import ncclient; print(ncclient.__version__ if hasattr(ncclient, '__version__') else 'ncclient ok')"
```


### Installation & setup — lxml

1. **Install the XML library**

```bash
pip install lxml
```

*Included as an ncclient dependency; install explicitly for XPath work.*

2. **Verify the install**

```bash
python -c "import lxml.etree; print('lxml ok')"
```


### How NETCONF RPCs carry filters

Every NETCONF interaction is one RPC in, one reply out. The <filter> element inside get-config/get says which portion of the datastore the reply should contain; without a filter you get the entire datastore. A subtree filter is an XML fragment whose nodes match against the datastore:
*get-config for running configuration filtered to one interface* (xml)

```xml
<rpc message-id="101" xmlns="urn:ietf:params:xml:ns:netconf:base:1.0">
  <get-config>
    <source>
      <running/>
    </source>
    <filter type="subtree">
      <interfaces xmlns="urn:ietf:params:xml:ns:yang:ietf-interfaces">
        <interface>
          <name>GigabitEthernet0/1</name>
        </interface>
      </interfaces>
    </filter>
  </get-config>
</rpc>
```
- The fragment names the container (interfaces), the list entry (interface), and the key value (name = GigabitEthernet0/1).
- The server replies with only the matching subtree — all other interfaces are absent.
- source selects the datastore: <running/> config, or operational state via <get>.
- Declare the module namespace once on the top element (descendants inherit it); an unqualified filter element is a namespace WILDCARD (RFC 6241 §6.2.1 — the server evaluates all supported namespaces), so a missing xmlns does not simply match nothing. A qualified xmlns binds the element to its intended YANG module.

### XPath in practice: paths, predicates, and wildcards

The XPath vocabulary the exam tests is small and compositional — learn each piece and how they combine:
**XPath building blocks used in NETCONF filters**

| Construct | Meaning | Example |
|---|---|---|
| / | Path separator — child step | /interfaces/interface |
| // | Descendant-or-self — match anywhere in the tree | //interface |
| [element='value'] | Element-value predicate | [name='Gi0/1'] |
| [@attr='value'] | Attribute predicate | [@direction='down'] |
| * | Wildcard node or attribute | * / @* |
| [position] | Positional predicate | [1] — first match |
*Composing selectors — descendant axis plus predicates* (text)

```text
//interface[name='GigabitEthernet0/1']   # any interface, wherever it sits (child-element key predicate)
/interfaces/interface[name='GigabitEthernet0/1']/state/oper-status
//links[@direction='down']               # ATTRIBUTE predicate: only for real XML attributes (direction), never for YANG key leaves like name
```
> **Tip:** // means 'descendant-or-self': it matches the node anywhere in the document, not just as a direct child of the root. Combined with a predicate it selects specific entries regardless of nesting depth.

### Code and configuration in practice: ncclient filtering

ncclient is the standard Python NETCONF client. get_config takes a source and a filter as a (type, fragment) tuple — the fragment is raw XML with namespaces:
*ncclient get-config with a subtree filter for one interface* (python)

```python
import os

from ncclient import manager

FILTER = """
<interfaces xmlns="urn:ietf:params:xml:ns:yang:ietf-interfaces">
  <interface>
    <name>GigabitEthernet0/1</name>
  </interface>
</interfaces>
"""

with manager.connect(
    host="rtr1.acme.example",
    port=830,
    username=os.environ["NETCONF_USER"],
    password=os.environ["NETCONF_PASS"],
    hostkey_verify=False,
) as m:
    reply = m.get_config(source="running", filter=("subtree", FILTER))
    print(reply.data_xml)
```
- filter=('subtree', xml_fragment) — the tuple's first element is the filter type.
- Credentials come from the environment, never from source (same rule as 2.2).
- For operational state use m.get(...) with the same filter tuple against state data.

### Building a filter step by step

Derive any exam-style filter mechanically:
1. Identify the target data: configuration datastore (get-config) or operational state (get).
2. Name the top-level container from the YANG model (interfaces, not 'interface').
3. Descend to the list element you want (interface) and select entries by key predicate.
4. Declare the module namespace on each model element (xmlns=...).
5. Wrap in <filter type='subtree'> inside the RPC, with <source> for get-config.
6. Send over SSH port 830 and verify the reply contains only the matching subtrees.
*get (operational state) filtered to interface state — same syntax, different operation* (xml)

```xml
<rpc message-id="102" xmlns="urn:ietf:params:xml:ns:netconf:base:1.0">
  <filter type="subtree">
    <interfaces xmlns="urn:ietf:params:xml:ns:yang:ietf-interfaces">
      <interface>
        <name>GigabitEthernet0/1</name>
        <state/>
      </interface>
    </interfaces>
  </filter>
</rpc>
```

### Common pitfalls & troubleshooting

Where filter construction goes wrong:
- Missing namespaces: a fragment without xmlns matches nothing — the server cannot bind elements to YANG modules.
- Wrong container level: filtering at <interface> alone when the model nests it under <interfaces> yields no match; the fragment must start at the container.
- Predicate syntax errors: [name='Gi0/1'] matches an element's child value; [@name='Gi0/1'] matches an attribute — using the wrong form silently returns everything or nothing.
- Confusing config and state datastores: get-config returns configuration; operational state comes from get — asking get-config for /state subtrees returns nothing.
- Assuming JSON: NETCONF RPCs and filters are XML; JSON encoding belongs to RESTCONF, not NETCONF.
- Over-filtering: an overly specific fragment can exclude the container itself, so even matching leaves come back empty.
> **Warning:** Question 13's trap: 'NETCONF filters are JSON-only.' False — NETCONF is XML-based; JSON payloads are a RESTCONF property. Filters are XPath-expressed XML fragments.

### Exam tips

- Recite the three XPath facts: // = descendant-or-self, [@attr='v'] = attribute predicate, subtree filters = XML-fragment matching.
- get-config = configuration datastores; get = operational state; same filter syntax.
- Namespaces are mandatory in filter fragments — missing xmlns is the classic 'empty reply' cause.
- NETCONF = XML over SSH/TLS; RESTCONF = HTTP with JSON/XML — do not mix their encodings.
- For 'name a specific interface' items, the answer shape is container → list → key predicate ([name='...']).
<details>
<summary>Worked example (Q12): naming one interface in a filter</summary>

Scenario: Acme's pipeline must read only GigabitEthernet0/1's configuration from rtr1 via NETCONF. Which filter names that interface?

1. Start at the model's top-level container: interfaces (ietf-interfaces).
2. Select the list entry with the key predicate: interface > name = GigabitEthernet0/1.
3. Wrap as <filter type='subtree'> with the ietf-interfaces xmlns declared.
4. Answer: the fragment interfaces/interface/name='GigabitEthernet0/1' inside a subtree filter — options using JSON bodies or attribute predicates on the name element are distractors.

</details>
<details>
<summary>Worked example (Q13): XPath concept matching</summary>

Scenario: match each XPath property to its meaning.

**Matching exercise**

| Property | Correct meaning |
|---|---|
| // | Descendant-or-self axis — match anywhere in the tree |
| [@attr='v'] | Attribute predicate — restrict by attribute value |
| type='subtree' | XML-fragment matching against the datastore |
| JSON-only filters | False — NETCONF filters are XML |

Reasoning: the descendant axis and attribute predicates are XPath mechanics; the subtree type defines fragment semantics; and NETCONF's encoding is XML — JSON belongs to RESTCONF.

</details>

### Key takeaways

- Every RPC wraps its filter in an operation element: <get-config> for configuration datastores (running/candidate/startup), <get> for configuration plus state.
- Subtree filters match XML structure and REQUIRE the YANG module xmlns; a missing namespace matches nothing. The list key is a child element (<name>), not an attribute.
- XPath filters carry the expression in select="...": / child, // descendant-or-self, [leaf='val'] element predicate, [@attr='val'] attribute predicate, * wildcard.
- NETCONF is RFC 6241 over SSH port 830 (or TLS); ncclient replies expose .data_xml (string) and .data (element) — there is no .data.xml.

### Subtopic breakdown

#### Filter anatomy & namespaces

A filter query selects a subtree of configuration data for retrieval: <filter><interfaces><interface><name>ge-0/0/1</name></interface></interfaces></filter> says 'give me the interfaces element containing interface ge-0/0/1'. The filter tree mirrors the configuration tree's nesting — each element narrows the selection one level deeper. Namespaces matter because NETCONF modules declare yang namespaces per element: filtering on interface without the right namespace prefix may match nothing, because the server resolves unprefixed names to its own default namespace. The exam tests two properties of filters: they select data by shape, and they travel inside the <rpc> alongside the operation — a filter never rides in a separate message.
Filter semantics are subset-based and composable: multiple elements in one filter form a conjunction (match all), and a filter can be empty (return the whole datastore) or selective (return one subtree). ncclient's get() takes the filter as a string or an XML element; the reply carries only the matching subtree. The distractors to watch: filters do not execute operations, they do not change configuration, and they do not authenticate anything — selection is the whole job.
*ncclient filter — interface subtree selection via get()* (python)

```python
import os

from ncclient import manager

with manager.connect(
    host="10.0.0.10",
    port=830,
    username=os.environ["NETCONF_USER"],
    password=os.environ["NETCONF_PASS"],
    hostkey_verify=False,
) as m:
    reply = m.get(
        filter=(
            "subtree",
            '<interfaces xmlns="urn:ietf:params:xml:ns:yang:ietf-interfaces">'
            "<interface><name>GigabitEthernet0/1</name></interface></interfaces>",
        )
    )
    print(reply.data_xml)  # only the matching subtree comes back (with its xmlns)
```

#### XPath syntax

XPath addresses nodes inside the data tree: /interfaces/interface[name='GigabitEthernet0/1'] selects the interface element whose child name is ge-0/0/1; /interfaces/interface[state/oper-status='up'] selects only operational-up interfaces. The leading slash anchors at the root, slashes descend one level, and brackets apply predicates (child-value equality, attribute tests, position steps like [1]). XPath is how you point at exactly the node a get-config or get operation should return, and how edit-config targets the node to change.
For the exam, know what XPath can and cannot do: it selects and constrains — it does not create, delete, or verify semantics. Syntactic validity (well-formed XML, valid paths) is checked by XML parsers and validation tools; semantic correctness (does the target exist, do values make sense) is the server's and nac-validate's job. A predicate that matches nothing returns empty data, not an error — knowing that distinction keeps you from misreading silence as failure.
*XPath filter — select expression inside <get-config>* (xml)

```xml
<get-config>
  <source><running/></source>
  <filter type="xpath" select="/interfaces/interface[name='GigabitEthernet0/1']/state"/>
</get-config>
<!-- XPath filter: the select attribute carries the expression; quotes are literal -->
```

#### RPC request examples

Every NETCONF exchange is an RPC: the client sends <rpc> containing one operation element, the server replies with <rpc-reply> containing data or an rpc-error. get-config with a source attribute (running/startup/candidate), get with a filter, edit-config with target and defaults, commit, copy-config, close-session, and lock/unlock are the operations the exam enumerates. The message structure is fixed: rpc envelope, operation, optional content, reply — a question showing a bare <data> element without an rpc-reply wrapper is testing whether you know the envelope.
Operation ordering is the practical trap: edit-config targets a named datastore: candidate+commit stages atomically, while <running/> (with :writable-running) takes effect immediately; get-config reads one named datastore; copy-config moves a whole datastore's contents. An exam item showing edit-config followed by an uncommitted state is testing exactly that: the running config is unchanged until commit succeeds. ncclient wraps the same structure: m.get_config(source='running'), m.edit_config(target='candidate'), m.commit().
*Complete RPC exchange — edit-config request, reply, commit* (xml)

```xml
<!-- client -> server -->
<rpc message-id="101">
  <edit-config>
    <target><candidate/></target>
    <config>
      <interfaces>
        <interface>
          <name>ge-0/0/1</name>
          <enabled>false</enabled>
        </interface>
      </interfaces>
    </config>
  </edit-config>
</rpc>

<!-- server -> client -->
<rpc-reply message-id="101">
  <ok/>
</rpc-reply>

<!-- changes take effect only after commit -->
<rpc message-id="102">
  <commit/>
</rpc>
```
<details>
<summary>Exam tip: envelope first, operation second</summary>

A question shows a NETCONF exchange and asks which message carries the operation. Distractors include a bare <data> element and a standalone <edit-config> without a wrapper.

Answer: <rpc> envelope containing <edit-config>; replies always use <rpc-reply> with <ok/> or <rpc-error>. The envelope is mandatory — that is the structure question they are testing.

</details>


### Hands-on lab task (Module 2 style)

> **Task — Fetch one interface's running config with a subtree filter:** Using ncclient against a NETCONF-capable device (or a simulator such as ncsim/netconf-server), connect over SSH port 830 with environment-sourced credentials and run get_config with a subtree filter naming GigabitEthernet0/1. Verify the reply contains only that interface's configuration.

```python
import os

from ncclient import manager

FILTER = """
<interfaces xmlns="urn:ietf:params:xml:ns:yang:ietf-interfaces">
  <interface>
    <name>GigabitEthernet0/1</name>
  </interface>
</interfaces>
"""

HOST = os.environ.get("NETCONF_HOST", "192.18.133.100")

with manager.connect(
    host=HOST,
    port=int(os.environ.get("NETCONF_PORT", "830")),
    username=os.environ["NETCONF_USER"],
    password=os.environ["NETCONF_PASS"],
    hostkey_verify=False,
    device_params={"name": "csr"},
) as m:
    print("capabilities:", len(m.server_capabilities))
    reply = m.get_config(source="running", filter=("subtree", FILTER))
    xml = reply.data_xml
    assert "<name>GigabitEthernet0/1</name>" in xml, "target interface missing"
    assert xml.count('<interface>') + xml.count('<interface ') == 1  # namespace prefixes vary; parse XML in real code, "filter did not restrict to one interface"
    print(xml)
```

*Verification:* The script prints the server's capability count (proving the session negotiated), then the filtered reply. The two asserts guarantee the reply contains exactly one <interface> subtree and names GigabitEthernet0/1 — i.e., the subtree filter restricted the datastore correctly.

### Practice questions (scenario-driven)

**D2-Q12.** *(Topic 2.5 · single-choice)* Which NETCONF subtree filter reads only the GigabitEthernet0/1 interface subtree from the running config?

- A. <filter type="subtree"><interfaces xmlns="urn:ietf:params:xml:ns:yang:ietf-interfaces"><interface><name>GigabitEthernet0/2</name></interface></interfaces></filter>
- B. <filter type="subtree"><interfaces xmlns="urn:ietf:params:xml:ns:yang:ietf-interfaces"/></filter>
- C. No filter (read the whole running config)
- D. <filter type="subtree"><interfaces xmlns="urn:ietf:params:xml:ns:yang:ietf-interfaces"><interface><name>GigabitEthernet0/1</name></interface></interfaces></filter>

<details>
<summary>Answer & explanation</summary>
**D.** A subtree filter naming the specific interface (with the ietf-interfaces xmlns — without it the filter matches nothing) returns only that interface's subtree. An empty <interfaces/> (the second option) matches ALL interfaces, no filter reads everything, and the last option targets the wrong interface (GigabitEthernet0/2).
</details>

**D2-Q13.** *(Topic 2.5 · multiple-answer)* Which are valid XPath concepts? (Select all that apply)

- A. subtree filter type returns the matched subtree
- B. XPath works on the JSON body only
- C. [@attr='v'] is a predicate on an attribute
- D. // selects descendant elements anywhere in the tree

<details>
<summary>Answer & explanation</summary>
**A, C, D.** // = descendant, [@attr='v'] = predicate, subtree returns the subtree. B is wrong — XPath applies to the XML data tree (NETCONF), not JSON bodies.
</details>

**D2-Q29.** *(Topic 2.5 · drag-and-drop)* Match each XPath construct to its meaning:

Options: Child step: from this node to its children · Attribute predicate: an XML attribute equals this value · Descendant-or-self: match anywhere below this node · Child-element predicate: the key leaf <name> equals this value

<details>
<summary>Answer & explanation</summary>
**/ → Child step: from this node to its children; // → Descendant-or-self: match anywhere below this node; [name='GigabitEthernet0/1'] → Child-element predicate: the key leaf <name> equals this value; [@direction='down'] → Attribute predicate: an XML attribute equals this value.** "/" is a single child step, "//" searches the whole subtree below, [leaf='val'] predicates on a child ELEMENT (the YANG key case), and [@attr='val'] predicates on an XML ATTRIBUTE — key leaves like name are elements, not attributes.
</details>

**D2-Q30.** *(Topic 2.5 · single-choice)* You need the interface entry in running-config whose operational status is up, selected by an XPath filter (not a subtree fragment). Which filter is correct?

- A. <filter type="xpath" select="/interfaces/interface[state/oper-status='up']"/>
- B. <filter type="subtree"><interface><state><oper-status>up</oper-status></state></interface></filter> (no xmlns)
- C. No filter element at all (read the whole datastore and grep locally)
- D. <filter type="node">*</filter>

<details>
<summary>Answer & explanation</summary>
**A.** type="xpath" carries the expression in select="..."; predicates quote literal values. A subtree fragment needs the correct xmlns and matches structure, not a computed state predicate; type="node" is not a NETCONF filter type; and no filter returns everything (the exact waste filters exist to avoid).
</details>

> **Summary:** NETCONF filters are XML fragments with type='subtree' whose nodes match against configuration (get-config) or operational state (get) datastores, using XPath mechanics: // for descendants, [name='...'] element predicates, [@attr='v'] attribute predicates, and mandatory module namespaces. NETCONF speaks XML over SSH/TLS — JSON encoding is a RESTCONF property.

---

## Topic 2.6 — Configure devices with NETCONF/RESTCONF given YANG analysis tools (source of truth)

Mental model: YANG defines the data trees, NETCONF and RESTCONF move them, and a source of truth generates the intent. Read the tree with pyang, prove payloads with yanglint, then address the node you mean: PATCH merges a RESTCONF entry, POST creates it, PUT replaces it.

YANG models network configuration as data trees; NETCONF and RESTCONF are the protocols that read and write those trees — NETCONF with XML RPCs over SSH/TLS, RESTCONF with HTTP methods over HTTPS using JSON or XML. Analysis tools (pyang, yanglint, yang-search) turn a YANG module into validatable trees and answer which nodes/URIs exist, so configuration can be generated from a source of truth (NetBox) instead of hand-typed CLI. Question 14 tests that the source of truth drives configuration; question 15 tests true statements about YANG trees, RESTCONF mapping, and the analysis tools — including that the stack is not 'SSH only'.

*Why it matters:* These two topics form the scenario's configuration pipeline: NetBox as single source of truth → intent → validated push via NETCONF/RESTCONF. Module 1 items test YANG/RESTCONF mapping facts and tool capabilities; the 'SSH only' distractor is a guaranteed trap.

### Key concepts

- **YANG data modeling** — YANG (RFC 7950) defines configuration and state as data trees: modules contain containers, lists (with keys), and leaves; groupings factor out reusable structures. Every NETCONF/RESTCONF payload maps to a YANG node path. *(tool: YANG)*
- **Datastores** — NETCONF datastores: running (active config), candidate (editable staging), startup (boot). RESTCONF exposes the same data via URLs; operational state is read-only data under /state conventions or operational endpoints.
- **NETCONF vs RESTCONF** — NETCONF: XML RPCs (<rpc>/<rpc-reply>) over SSH (port 830) or TLS. RESTCONF: RFC 8040 — standard HTTP methods (GET/POST/PUT/PATCH/DELETE) over HTTPS (IOS XE RESTCONF rides the HTTP server ports: ip http secure-server = 443, ip http server = 80; RFC 8040 defines no port) with JSON or XML bodies. The stack supports both transports — it is not SSH-only. *(tool: NETCONF / RESTCONF)*
- **RESTCONF URI mapping** — YANG nodes map to URLs: /restconf/data/<module>:<container>/<list>=<key>/<leaf>. The module prefix and colon appear once per path segment group; list keys ride in the URI; JSON bodies use <module>:<element> keys.
- **YANG analysis tools** — pyang validates modules, converts between YANG dialects, and prints data trees (--tree). yanglint validates modules and instance data. yang-search queries which modules/nodes implement a capability or expression. Together they answer 'what does the device support and how do I address it?' *(tool: pyang / yanglint / yang-search)*
- **Source of truth** — NetBox (or similar) holds authoritative intent: devices, interfaces, addresses. Configuration is generated from that data — never hand-typed — so drift is detectable and changes are reviewable. Question 14's defining fact. *(tool: NetBox)*
- **edit-config semantics** — NETCONF edit-config applies operations (merge, replace, remove, create) to a datastore with a commit; RESTCONF equivalents are POST (create), PUT (replace), PATCH (merge), DELETE (remove) against resource URLs. *(tool: edit-config)*

### Installation & setup — pyang

1. **Install pyang from PyPI**

```bash
pip install pyang
```

*Plugins (tree, restconf, lint, capability) ship inside the package.*

2. **Check the version**

```bash
pyang --version
```

3. **Prove a module parses**

```bash
pyang --tree ietf-interfaces.yang
```

*Silence means the module is syntactically valid.*

4. **Install the RESTCONF/NetBox clients and export lab endpoints**

```bash
pip install pynetbox httpx
export DEVICE_IP=10.0.1.1 NETCONF_USER=netconfops NETCONF_PASS='<from vault>'
export NETBOX_URL=https://netbox.lab.example NETBOX_TOKEN='<from vault>'
```

*DEVICE_IP is the IOS XE RESTCONF endpoint (port 443 via ip http secure-server on IOS XE). The snippets read every credential from the environment - never literals.*


### Installation & setup — yanglint (libyang)

1. **Ubuntu**

```bash
sudo apt update && sudo apt install yang-tools
```

*Package name on Ubuntu is yang-tools.*

2. **Debian**

```bash
sudo apt update && sudo apt install libyang-tools
```

3. **macOS**

```bash
brew install libyang
```

*Community-maintained Homebrew formula.*

4. **Verify the install**

```bash
yanglint --version
```


### Installation & setup — yang-search (Yang Catalog frontend)

1. **Use the web frontend — no local package exists**

```bash
open https://yangcatalog.org/yang-search/
```

*Search modules by keyword across the catalog; the Python repo (YangCatalog/search) is archived.*

2. **Or query a local libyang install instead**

```bash
yanglint -p ./models ietf-interfaces.yang
```


### How YANG, NETCONF, and RESTCONF fit together

Three layers, one stack. YANG defines what the data looks like; NETCONF/RESTCONF define how to read and write it; the analysis tools tell you what a specific device implements. The mapping chain is mechanical: YANG tree → node path → protocol message (XML RPC or HTTP URL) → device:
1. Model: YANG module ietf-interfaces defines interfaces → interface (list, keyed by name) → leaves (name, description, enabled, mtu...).
2. Analyze: pyang --tree prints the module's tree; yang-search finds modules implementing a capability; yanglint validates your payloads against the model.
3. Address: RESTCONF URL /restconf/data/ietf-interfaces:interfaces/interface=Gi0/1; NETCONF filter fragment interfaces/interface[name='Gi0/1'].
4. Push: RESTCONF POST/PUT/PATCH/DELETE or NETCONF edit-config + commit.
5. Verify: read operational state back and diff against the source of truth.
*Analysis tools in action — validate and visualize a model* (bash)

```bash
pyang ietf-interfaces.yang      # structural validation — silence means valid
pyang --tree ietf-interfaces.yang  # print the module's data tree
yanglint ietf-interfaces.yang   # validate module syntax
# yang-search then queries which modules/nodes implement a capability
```

### Mapping YANG trees to RESTCONF URIs

RESTCONF turns every YANG node into a URL segment. The rules are fixed and worth memorizing because the exam swaps module prefixes and key syntax around:
**YANG node → RESTCONF URL**

| YANG construct | URL mapping | Example |
|---|---|---|
| Module | Prefix before colon | ietf-interfaces: |
| Container | Path segment | /restconf/data/ietf-interfaces:interfaces |
| List (keyed) | List=name-in-URI | /interface=GigabitEthernet0/1 |
| Leaf | Final segment or JSON body key | .../interface=GigabitEthernet0%2F1/enabled |
| Operation | HTTP method | GET read, POST create, PUT replace, PATCH merge, DELETE remove |
*RESTCONF edit — merge interface config via PATCH with JSON body* (bash)

```bash
# PATCH = merge (create-or-update the named leaves); POST to an existing entry fails 409.
# Keys containing '/' MUST be URL-encoded (%2F) or RESTCONF parses two path segments.
curl -s -X PATCH \
  'https://rtr1.acme.example:443/restconf/data/ietf-interfaces:interfaces/interface=GigabitEthernet0%2F1' \
  -u "$NETCONF_USER:$NETCONF_PASS" -H 'Content-Type: application/yang-data+json' -k \
  -d '{
    "ietf-interfaces:interface": {
      "name": "GigabitEthernet0/1",
      "description": "uplink to NYC core",
      "enabled": true
    }
  }'
```
> **Tip:** JSON member names use <module>:<element> at the top level and on namespace change only (RFC 7951 §4); nested same-namespace members use the simple form. XML bodies use namespace attributes instead. Both encode the same YANG tree.

### Code and configuration in practice: source-of-truth-driven push

Acme's pipeline generates the RESTCONF call from NetBox data — the intent lives in NetBox, the device receives exactly what the model says, and validation happens before any push:
*push_interface.py — NetBox intent → validated RESTCONF edit* (python)

```python
import os
from urllib.parse import quote

import httpx
import pynetbox

nb = pynetbox.api(os.environ["NETBOX_URL"], token=os.environ["NETBOX_TOKEN"])
iface = nb.interfaces.get(name="Gi0/1", device__name="rtr1")

payload = {
    "ietf-interfaces:interface": {
        "name": iface.name,
        "description": iface.description or "",
        "enabled": iface.enabled,
        "mtu": iface.mtu or 1500,
    }
}

# RESTCONF: PATCH merges into the existing entry (POST would create -> 409 first time only).
# The list key goes in the path as interface=<key>, URL-encoded (%2F for 'Gi0/1').
url = (
    "https://rtr1.acme.example:443/restconf/data/"
    f"ietf-interfaces:interfaces/interface={quote(iface.name, safe='')}"
)
resp = httpx.patch(
    url,
    json=payload,
    headers={"Content-Type": "application/yang-data+json"},
    auth=(os.environ["NETCONF_USER"], os.environ["NETCONF_PASS"]),
    verify="/path/to/ca-bundle.pem",  # never verify=False in production
    timeout=15.0,
)
resp.raise_for_status()
print(f"pushed {iface.name}: HTTP {resp.status_code}")
```
- NetBox supplies name/description/enabled/mtu — nothing is hardcoded in the script.
- The URL and JSON body follow the RESTCONF mapping rules exactly.
- raise_for_status turns device rejection (400/409/500) into a pipeline failure.

### Workflow: source of truth to running configuration

1. Capture intent in the source of truth (NetBox devices/interfaces/addresses).
2. Generate desired configuration from that data using the YANG model's structure.
3. Validate payloads against the model with pyang/yanglint before touching devices.
4. Resolve the addressing: RESTCONF URLs or NETCONF filters for each target.
5. Push with the correct method: POST/PUT/PATCH/DELETE (RESTCONF) or edit-config + commit (NETCONF).
6. Read back operational state and diff against intent — drift means the push did not land or something else changed the device.
*NETCONF equivalent — edit-config to candidate, then commit* (bash)

```bash
# Stage in the CANDIDATE datastore, review, then commit (like the RESTCONF PATCH flow):
python - <<'EOF'
import os
from ncclient import manager

CONFIG = """
<interfaces xmlns="urn:ietf:params:xml:ns:yang:ietf-interfaces">
  <interface>
    <name>GigabitEthernet0/1</name>
    <description>uplink to NYC core</description>
    <enabled>true</enabled>
  </interface>
</interfaces>
"""

with manager.connect(host="rtr1.acme.example", port=830,
                     username=os.environ["NETCONF_USER"],
                     password=os.environ["NETCONF_PASS"],
                     hostkey_verify=False) as m:
    m.lock(target="candidate")
    try:
        m.edit_config(target="candidate", config=CONFIG)  # merge into candidate
        m.commit()                                          # then commit atomically
    finally:
        m.unlock(target="candidate")
EOF
```

### Common pitfalls & troubleshooting

Failure modes in the YANG/protocol stack:
- Assuming SSH-only: false — RESTCONF runs over HTTPS; the stack supports both transports (question 15's trap).
- Missing module prefixes: URLs and JSON keys without <module>: prefixes 404 or fail validation.
- Key syntax errors: interface=Gi0/1 must exactly match the YANG list key value; URL-encoded slashes or wrong-case keys silently miss.
- Skipping validation: pushing payloads that violate the model produces device-side errors that are hard to read back — validate with pyang/yanglint first.
- Config vs state confusion: operational data lives under state conventions; asking for it as configuration (or vice versa) returns empty trees.
- Drift blindness: without reading state back and diffing against the source of truth, manual changes accumulate invisibly.
> **Warning:** 'Configuring devices requires SSH and nothing else' is false: RESTCONF uses HTTPS with standard HTTP methods, and NETCONF can run over TLS as well as SSH port 830.

### Exam tips

- Recite the mapping rules: /restconf/data/<module>:<container>/<list>=<key>/<leaf>, JSON keys prefixed <module>:<element>.
- Know the tool roles: pyang = validate/convert/print trees; yanglint = validate modules + instance data; yang-search = find modules/nodes for a capability.
- Source of truth drives configuration (NetBox) — options describing hand-typed CLI scripts as the intended design are wrong.
- NETCONF = XML RPC over SSH/TLS; RESTCONF = HTTP/HTTPS with JSON/XML. Both exist.
- edit-config operations (merge/replace/remove) + commit are NETCONF's write path; HTTP methods are RESTCONF's.
<details>
<summary>Worked example (Q14): source of truth drives configuration</summary>

Scenario: Acme wants device configuration generated from NetBox so changes are reviewable and drift is detectable. What architecture satisfies that?

1. NetBox holds authoritative intent (devices, interfaces, addresses).
2. Configuration is generated from that data and validated against YANG models.
3. Push lands via NETCONF edit-config or RESTCONF method calls — never hand-typed CLI.
4. Read-back diffs against intent expose drift.
5. Answer: source-of-truth-driven, validated, protocol-pushed configuration.

</details>
<details>
<summary>Worked example (Q15): true statements about the stack</summary>

Scenario: evaluate four statements about YANG analysis and RESTCONF mapping.

**Statement evaluation**

| Statement | Verdict | Why |
|---|---|---|
| YANG models configuration as data trees | True | Modules define containers/lists/leaves |
| RESTCONF maps YANG nodes to URL paths | True | /restconf/data/<module>:<container>/<list>=<key> |
| pyang/yanglint/yang-search aid analysis | True | Validate, print trees, find capabilities |
| The stack works only over SSH | False | RESTCONF uses HTTPS; NETCONF can use TLS |

Reasoning: three statements describe real mechanics; the SSH-only claim ignores RESTCONF's HTTPS transport — the question's planted distractor.

</details>

### Key takeaways

- YANG trees map mechanically to RESTCONF URIs: /restconf/data/<module>:<container>/<list>=<key>/<leaf>, with keys URL-encoded (%2F for interface names).
- PATCH merges, POST creates (409 if the entry exists), PUT replaces unwanted siblings away; JSON media type is application/yang-data+json; IOS XE RESTCONF rides the HTTP server ports (ip http secure-server = 443, ip http server = 80).
- pyang validates modules and prints trees, yanglint validates instance payloads, YANG Catalog search finds modules by capability — analyze before you push.
- NETCONF edits stage in candidate and commit atomically (<default-operation>merge|replace in edit-config); drive everything from a source of truth so drift is diffable.

### Subtopic breakdown

#### NETCONF vs RESTCONF operations

NETCONF and RESTCONF manipulate the same config datastores through different protocols: NETCONF speaks XML RPC over SSH/TLS (port 830), RESTCONF speaks HTTP methods against RFC 8040 resource paths (port 443 typically, over HTTPS). NETCONF's edit-config/commit pair is transactional — candidate datastore, staged changes, explicit commit — while RESTCONF's PATCH is applied to a target resource directly, with content=config|nonconfig|all for GETs (RFC 8040 §4.8.1) and NMDA datastores under /restconf/ds/<datastore> (RFC 8527). Base RESTCONF has no commit RPC and no client lock operation — transaction management is server-handled, both answer to the same datastores (running, startup, candidate), and both carry errors as structured bodies.
For the exam, the discriminator questions are transport and transaction shape: 'XML RPC over SSH with candidate/commit' is NETCONF; 'HTTP PATCH against a resource path' is RESTCONF. Capability negotiation is NETCONF-specific — the hello exchange declares yang modules, rpc support, and notification support — RESTCONF has no equivalent handshake beyond HTTP semantics. Knowing which protocol answers which question covers the whole objective.
*Same change, two protocols — NETCONF RPC vs RESTCONF PATCH* (bash)

```bash
# NETCONF: XML RPC over SSH (port 830), staged then committed
netconf-client edit-config --target candidate \
  --config '<interfaces xmlns="..."><interface><name>ge-0/0/1</name><enabled>false</enabled></interface></interfaces>'
netconf-client commit

# RESTCONF: HTTP PATCH against the resource path (port 443)
curl -X PATCH https://router.acme.example:443/restconf/data/ietf-interfaces:interfaces/interface=ge-0/0/1 \
  -u netconf:$(cat ~/.netconf_pass) \
  -H "Content-Type: application/yang-data+xml" \
  --data '<interface xmlns="urn:ietf:params:xml:ns:yang:ietf-interfaces"><enabled>false</enabled></interface>'

# RESTCONF staged variant: stage via the candidate datastore (NETCONF) — RFC 8040 base defines no draft-content staging parameter; use a candidate/commit-capable flow or PATCH directly
```

#### Datastores & edit-config

A datastore is a named copy of configuration: running is what the device operates on now, startup is what loads at boot, candidate is the scratch area edit-config stages into. edit-config names a target datastore and carries default behavior for absent nodes — merge (add/update), replace (delete absent), create, remove, none. copy-config copies one datastore's content to another (candidate→running is effectively the commit path). The exam tests the workflow shape: edit into candidate, inspect with get-config, commit to apply, or discard to abandon.
Defaults are the fine-grained test: merge preserves nodes you did not mention, replace deletes everything not mentioned, remove deletes named nodes, create fails if the node exists. A question showing edit-config with default='replace' on a subset is testing whether you know absent siblings get deleted — the difference between merge and replace is the classic distractor pair.
*edit-config with explicit defaults — merge keeps siblings, replace deletes them* (xml)

```xml
<!-- merge: only the named interface changes, siblings untouched -->
<edit-config>
  <target><candidate/></target>
  <default-operation>merge</default-operation>
  <config>
    <interfaces>
      <interface>
        <name>ge-0/0/1</name>
        <description>uplink to core</description>
      </interface>
    </interfaces>
  </config>
</edit-config>

<!-- replace: every interface NOT named ge-0/0/1 is deleted -->
<edit-config>
  <target><candidate/></target>
  <default-operation>replace</default-operation>
  <config>
    <interfaces>
      <interface>
        <name>ge-0/0/1</name>
        <description>uplink to core</description>
      </interface>
    </interfaces>
  </config>
</edit-config>
```

#### YANG analysis tool workflow

The validation workflow is tool-chained: pyang proves syntactic validity of a module (pip install pyang; pyang --tree module.yang prints the tree of nodes), yanglint proves validity against a target model or against other modules (yanglint -s module.yang with strict mode; part of libyang — apt install libyang2-tools on Ubuntu 24.04 (package names are distro/version-specific), brew install libyang on macOS), and the Yang Catalog's yang-search frontend locates modules by keyword when you need the definition yourself. Syntactic validity means the module parses and references resolve; semantic validity means the module's constraints and references hold against the models it imports. Running all three answers 'is this module valid, and what does it define?'
For the exam, map tool to question: 'prove the module parses' → pyang; 'validate against RFC models / strict semantics' → yanglint; 'find the module that defines X' → Yang Catalog search. Silence from pyang means success; yanglint errors name the offending node. The distractor to reject is any claim that one tool covers the other's job — the three tools answer different questions and the workflow uses each for its own purpose.
*Tool chain — locate (search), parse (pyang), validate (yanglint)* (bash)

```bash
# 1) Locate the module you need: Yang Catalog search frontend
#    https://yangcatalog.org/yang-search/  (keyword search across the catalog)

# 2) Prove the module parses and print its node tree
pip install pyang
pyang --tree ietf-interfaces.yang          # silence (no output) = syntactically valid
pyang --version

# 3) Validate semantics against imported models, strict mode
# Ubuntu: apt install yang-tools   Debian: libyang-tools   macOS: brew install libyang
yanglint -s -p ./models ietf-interfaces.yang
yanglint --version
```


### Hands-on lab task (Module 2 style)

> **Task — Validate a model and push one interface via RESTCONF:** Create a minimal YANG module describing interfaces, validate it with pyang, print its data tree, then POST the intended interface configuration to the device's RESTCONF endpoint using the module-prefixed URL and JSON key rules derived from that tree. Verify validation output, the URL shape, the body prefixing, and the response.

```bash
cat > acme-interfaces.yang <<'EOF'
module acme-interfaces {
  namespace "urn:acme:params:xml:ns:yang:acme-interfaces";
  prefix ai;

  container interfaces {
    list interface {
      key "name";
      leaf name { type string; }
      leaf description { type string; }
      leaf enabled { type boolean; default true; }
      leaf mtu { type uint16; default 1500; }
    }
  }
}
EOF

pip install pyang httpx
pyang acme-interfaces.yang            # structural validation — silence means valid
pyang --tree acme-interfaces.yang  # prints the tree (silence is only for bare pyang validation)

# Tree says: interfaces (container) > interface (keyed list by name) > leaves.
# So the URL is /restconf/data/<module>:<container>/<list>=<key>/<leaf>
IFACE="GigabitEthernet0/1"
ENC_IFACE=$(printf %s "$IFACE" | sed 's|/|%2F|g')  # keys with / must be URL-encoded
curl -s -X PATCH "https://${DEVICE_IP}:443/restconf/data/acme-interfaces:interfaces/interface=${ENC_IFACE}" \
  -u "${NETCONF_USER}:${NETCONF_PASS}" -H 'Content-Type: application/yang-data+json' -k \
  -d '{ "acme-interfaces:interface": {
          "name": "'"${IFACE}"'",
          "description": "uplink to NYC core",
          "enabled": true } }' \
  -o /dev/null -w '%{http_code}\n'

# Read the leaf back at its mapped URL segment
curl -s -k -u "${NETCONF_USER}:${NETCONF_PASS}" \
  "https://${DEVICE_IP}:443/restconf/data/acme-interfaces:interfaces/interface=${ENC_IFACE}/description"
```

*Verification:* pyang prints no errors (module validates) and --tree shows interfaces > interface > name/description/enabled/mtu — the exact structure the URL and body encode. The PATCH returns a 2xx status, and the read-back GET returns the description leaf at its mapped URL segment, confirming the YANG→RESTCONF mapping was applied correctly.

### Practice questions (scenario-driven)

**D2-Q14.** *(Topic 2.6 · single-choice)* What drives the device configuration in a well-designed NETCONF/RESTCONF solution?

- A. Each engineer's local notes
- B. Random CLI commands
- C. Hand-editing running-config per device
- D. A source of truth (NetBox/YANG model) that generates payloads

<details>
<summary>Answer & explanation</summary>
**D.** The solution is driven by a source of truth (NetBox/YANG model) that generates the NETCONF/RESTCONF payload, giving consistency and repeatability. Hand-edits (C), local notes (A), and random commands (B) increase drift and risk.
</details>

**D2-Q15.** *(Topic 2.6 · multiple-answer)* Which are correct YANG/RESTCONF facts? (Select all that apply)

- A. YANG models describe config/state data trees
- B. RESTCONF is a RESTful mapping of NETCONF
- C. NETCONF requires the device to support SSH only
- D. YANG analysis tools help build XML/JSON payloads from a model

<details>
<summary>Answer & explanation</summary>
**A, B, D.** YANG describes data trees; RESTCONF is a RESTful NETCONF mapping; analysis tools build payloads. C is wrong — NETCONF/RESTCONF typically run over SSH/HTTPS, but "SSH only" is not a defining requirement.
</details>

**D2-Q31.** *(Topic 2.6 · drag-and-drop)* Match each tool/construct to its YANG/RESTCONF purpose:

Options: Validate YANG module syntax and print the node tree (pyang -f tree) · Find which modules/nodes implement a capability · RESTCONF resource URI: list key in the path, URL-encoded · Validate modules and instance payloads (XML/JSON) against YANG schemas

<details>
<summary>Answer & explanation</summary>
**pyang → Validate YANG module syntax and print the node tree (pyang -f tree); yanglint → Validate modules and instance payloads (XML/JSON) against YANG schemas; YANG Catalog search → Find which modules/nodes implement a capability; /restconf/data/<module>:<container>/<list>=<key> → RESTCONF resource URI: list key in the path, URL-encoded.** pyang proves module syntax and shows the tree; yanglint validates instance data against models; the Catalog locates modules by capability; RESTCONF addresses list entries as <list>=<key> with the key URL-encoded (%2F for interface names containing /).
</details>

**D2-Q32.** *(Topic 2.6 · single-choice)* Merge a new description onto the EXISTING GigabitEthernet0/1 entry via RESTCONF (key contains a slash). Which request is correct?

- A. PATCH /restconf/data/ietf-interfaces:interfaces/interface/GigabitEthernet0/1 (slash-separated key)
- B. POST /restconf/data/ietf-interfaces:interfaces/interface=GigabitEthernet0/1 with application/json
- C. PATCH /restconf/data/ietf-interfaces:interfaces/interface=GigabitEthernet0%2F1 with application/yang-data+json
- D. PUT the same URL with only the description leaf (siblings are preserved)

<details>
<summary>Answer & explanation</summary>
**C.** PATCH merges into the existing entry (POST creates and would 409 on an existing entry; PUT replaces and deletes omitted siblings). The list key belongs in the path as interface=<key>, URL-encoded (%2F), and RESTCONF JSON uses application/yang-data+json.
</details>

> **Summary:** YANG defines the data trees; NETCONF (XML RPCs over SSH/TLS) and RESTCONF (HTTP methods over HTTPS) move them; pyang/yanglint/yang-search analyze them; and a source of truth like NetBox generates configuration so changes are reviewable and drift is detectable. RESTCONF URIs follow the fixed /restconf/data/<module>:<container>/<list>=<key>/<leaf> mapping — and the stack is never 'SSH only'.

---

## Topic 2.7 — Create and use a role/playbook using Ansible

Mental model: an Ansible playbook is a checklist executed over inventory groups, and a role is that checklist packaged for reuse. Loops iterate, when: gates, templates render, and connection plugins choose the transport — data (inventory, group_vars, Vault) stays separate from task logic.

Ansible automates infrastructure and device configuration through agentless YAML playbooks that run tasks against inventory groups over SSH, local connections, or API-based connection plugins. Roles package reusable automation into a directory structure (tasks, defaults, vars, meta, handlers, files, templates) that playbooks consume. The exam tests the mechanics that make playbooks data-driven: loops to iterate items, conditionals to skip work, variables and Jinja2 templating, and connection plugins — including httpapi for REST/JSON APIs.

*Why it matters:* The scenario's Ansible role is driven by NetBox-sourced variables, and the question bank pairs httpapi's purpose (question 16) with a keyword-to-behavior matrix (question 17): loop→iterate, when→skip, loop_control.label→label items, template/Jinja2→render. These are the highest-density memorization items of Domain 2.

### Key concepts

- **Playbook** — A YAML file of one or more plays: each play names a hosts group, optionally sets vars, and runs tasks (modules invoked by FQCN like ansible.builtin.template). Plays are the unit of execution; tasks are idempotent unit operations. *(tool: Ansible)*
- **Role structure** — A role is a directory: tasks/main.yml (ordered work), defaults/main.yml (lowest-precedence values), vars/main.yml (role-contract values), meta/main.yml (dependencies), handlers (notified actions), files/ (static copies), templates/ (Jinja2 renders). Roles make playbooks reusable across teams.
- **Inventory** — The inventory (INI or YAML) maps hosts to groups and carries connection variables — ansible_connection, ansible_network_os, httpapi settings. Groups drive who a play targets. *(tool: inventory)*
- **Loops** — loop: iterates a task over a list, exposing each element as the item variable (default name 'item' or a custom loop_var). loop_control adjusts iteration: label renames the display label per item, pause adds delay, index_var exposes the position. *(tool: loop / loop_control)*
- **Conditionals** — when: evaluates a Jinja2 expression; false conditions skip the task (or, inside a loop, skip individual items whose condition is false). Conditions compose with loops — the common 'render only enabled items' pattern. *(tool: when)*
- **Variables and Jinja2** — Variables resolve through a fixed precedence chain (extra vars win, role defaults lose); Jinja2 templates ({{ expr }}) and filters render configuration files from intent data. The template module renders templates/ files per host. *(tool: Jinja2)*
- **Connection plugins** — The connection plugin decides how tasks reach the target: local (control node), ssh (remote SSH), network_cli (legacy SSH CLI for network NOS), httpapi (REST/JSON APIs on NOS devices such as NX-API; note Cisco DNA Center modules do NOT use connection plugins — they use an embedded SDK manager with connection: local). Question 16's defining fact. *(tool: httpapi)*

### Installation & setup — ansible-core

1. **Install the core engine**

```bash
pip install ansible-core
```

*Or the full ansible bundle: pip install ansible.*

2. **Verify the install**

```bash
ansible --version
```


### Installation & setup — ansible.netcommon collection (httpapi/netconf plugins)

1. **Install the collection**

```bash
ansible-galaxy collection install ansible.netcommon
```

*Provides the httpapi and netconf connection plugins.*

2. **Install (required by the NX-OS examples) the NX-OS collection**

```bash
ansible-galaxy collection install cisco.nxos
```

3. **Verify installed collections**

```bash
ansible-galaxy collection list | grep -E 'netcommon|nxos'
```


### How playbooks and roles work

A playbook is a declaration: target group, variables, and the work to perform. A role is a reusable packaging of that work — the playbook says 'run switch_config on the NYC switches', the role says what configuring a switch means. Agentless execution means no daemons on targets: Ansible pushes modules over the chosen connection plugin and returns results as JSON:
*Role directory layout — the structure question items love to quiz* (text)

```text
roles/
└── switch_config/
    ├── tasks/
    │   └── main.yml        # ordered task list (the work)
    ├── defaults/
    │   └── main.yml        # lowest-precedence default values
    ├── vars/
    │   └── main.yml        # role-contract values (high precedence)
    ├── meta/
    │   └── main.yml        # role dependencies
    ├── handlers/
    │   └── main.yml        # notified actions (e.g., reload service)
    ├── files/              # static files copied to targets
    └── templates/
        └── interface.j2    # Jinja2 template rendered per host
```
*site.yml — a play that consumes the role with invocation-time parameters* (yaml)

```yaml
- name: Apply switch configuration from source-of-truth intent
  hosts: nyc_switches
  gather_facts: false
  roles:
    - role: switch_config
      vars:
        config_source: netbox   # role param — beats role defaults
```
- Tasks call modules by fully qualified collection name (ansible.builtin.template).
- Handlers run once per notification cycle at play end — also after pre_tasks/roles/post_tasks sections, and immediately on meta: flush_handlers.
- meta/main.yml declares dependencies (dependencies: [{role: common}]).

### Code and configuration in practice: loops, conditionals, templates

This is the pattern the scenario describes — intent data (from NetBox) rendered into per-interface configuration, skipping disabled interfaces. Every keyword maps to one behavior in question 17's matrix:
*roles/switch_config/tasks/main.yml — loop + when + loop_control together* (yaml)

```yaml
- name: Render interface configuration for enabled interfaces
  ansible.builtin.template:
    src: interface.j2
    dest: "configs/{{ inventory_hostname }}/{{ item.name }}.cfg"
  loop: "{{ interfaces }}"
  loop_control:
    label: "{{ item.name }}"
  when: item.enabled

- name: Show the intent this role consumed
  ansible.builtin.debug:
    msg: "interfaces={{ interfaces | length }} on {{ inventory_hostname }}"
```
*templates/interface.j2 — Jinja2 renders each item into Cisco-shaped config* (jinja2)

```jinja2
interface {{ item.name }}
 description {{ item.description }}
{% if item.enabled %}
 no shutdown
{% else %}
 shutdown
{% endif %}
```
**Keyword → behavior (question 17's matrix)**

| Keyword / module | What it does |
|---|---|
| loop | Iterates the task over each item of a list |
| when | Skips the task (or individual loop items) when the condition is false |
| loop_control.label | Labels each iteration with a custom name in output |
| template + Jinja2 | Renders a template file with variables/filters into a config |
| loop_control.pause | Adds a delay between iterations |
| loop_control.index_var | Exposes the iteration index under a named variable |
> **Tip:** Inside a loop, when: is evaluated per item — a false condition skips that item, not the whole task. That distinction is a classic distractor.

### Variables and precedence (2.7.c)

The same variable can be defined in many places; Ansible resolves conflicts with a fixed precedence chain. Learn the shape of the chain — extra vars always win, role defaults always lose:
**Variable precedence, highest → lowest (exam-relevant subset)**

| Rank | Source | Where it lives |
|---|---|---|
| 1 (highest) | Extra vars (-e / --extra-vars) | Command line — beats everything |
| 2 | Role/include_role params, include params | Passed when invoking the role/task |
| 3 | set_fact & registered vars | Runtime-computed values |
| 4 | include_vars | Loaded by a task at task time |
| 5 | Task vars, block vars | Scoped close to the task |
| 6 | Role vars | roles/<role>/vars/main.yml — role contract |
| 7 | Play vars, vars_files, host facts | Play-level declarations |
| 8 | Host vars, group vars | host_vars > group_vars; playbook dirs > inventory dirs |
| 9 (lowest) | Role defaults | roles/<role>/defaults/main.yml — meant to be overridden |
- Host beats group: host_vars/nyc-sw-01.yml overrides group_vars/nyc.yml.
- Playbook dirs beat inventory dirs at the same scope (playbook group_vars > inventory group_vars).
- Role defaults exist precisely so consumers can override them via inventory — that is their job.
- -e wins even over 'not overridable' role vars: operational override is the design intent.

### Connection plugins and httpapi (2.7.d)

The connection plugin decides how a task reaches its target. For REST/JSON APIs — the modern path for network automation — the httpapi connection plugin is the transport that network collection modules speak through:
- local — run the module on the control node (no remote target).
- ssh — the default: execute over SSH on remote hosts.
- network_cli — legacy SSH-based CLI transport for network NOS devices.
- httpapi — REST/JSON API transport; collection modules (e.g., Cisco DNA Center modules) drive devices through HTTP APIs via this plugin. Question 16's answer.
*inventory/hosts.yml — group-level httpapi connection settings* (yaml)

```yaml
all:
  children:
    nyc_switches:
      hosts:
        nyc-sw-01:
        nyc-sw-02:
      vars:
        ansible_connection: httpapi
        ansible_network_os: cisco.nxos.nxos
        ansible_httpapi_use_ssl: true
        ansible_httpapi_validate_certs: false
        ansible_httpapi_port: 443
```
> **Warning:** Match plugin to transport before answering: local = control node, ssh = remote SSH, network_cli = SSH CLI (legacy), httpapi = REST/JSON APIs. Options assigning httpapi to 'SSH CLI configuration' or ssh to 'REST APIs' are the planted distractors.

### Common pitfalls & troubleshooting

Where Ansible automation goes wrong:
- Item variable confusion: with loop:, the element is exposed as 'item' unless loop_var renames it — templates referencing the wrong name fail with undefined-variable errors.
- when inside loops: a false condition skips that item only; people expect the whole task to disappear and are surprised by partial output.
- Precedence surprises: a forgotten group_vars/all.yml silently overrides role defaults — search the inventory before blaming the role.
- Handlers mid-play: handlers run once at play end when notified; expecting immediate effect breaks ordering logic.
- Non-idempotent modules: command/shell always report changed unless creates/changed_when are set — template/copy/file are naturally idempotent.
- Undefined variables in templates: use default(true)/default('') filters or validate intent data first; Jinja2 raises on undefined names.
> **Warning:** 'loop_control.label changes the loop variable's name' is false — label only renames the display label in task output. Renaming the item variable requires loop_var.

### Exam tips

- Memorize the keyword matrix: loop→iterate items, when→skip false conditions, loop_control.label→label iterations, template/Jinja2→render config files.
- Memorize the plugin matrix: httpapi→REST/JSON, network_cli→SSH CLI (legacy), ssh→remote SSH, local→control node.
- Precedence shorthand: extra vars > task/block vars > role vars > host vars > group vars > role defaults.
- Host beats group; playbook directories beat inventory directories at equal scope.
- Inside loops, when: filters items — 'skips the task entirely' options are wrong.
<details>
<summary>Worked example (Q16): which connection plugin talks REST/JSON?</summary>

Scenario: Acme's collection modules configure DNA Center and REST-capable NOS devices through HTTP APIs. Which connection plugin is the transport?

1. ssh = remote SSH execution — not API transport.
2. network_cli = legacy SSH CLI transport — not REST/JSON.
3. httpapi = the connection plugin for REST/JSON APIs — collection modules use it to drive devices via HTTP.
4. Answer: httpapi.

</details>
<details>
<summary>Worked example (Q17): the keyword→behavior matrix</summary>

Scenario: match each Ansible keyword to what it does in a role task.

**Mapping exercise**

| Keyword | Correct behavior |
|---|---|
| loop | Iterates the task over each item |
| when | Skips work when the condition evaluates false |
| loop_control.label | Labels each iteration with a custom name |
| template / Jinja2 | Renders template files into configuration |

Reasoning: loop drives iteration, when gates execution, label is presentation only, and template + Jinja2 is the rendering path. Distractors swap label with loop_var or assign rendering to copy/files.

</details>

### Key takeaways

- Roles package tasks/, defaults/, vars/, handlers/, templates/, files/, meta/; playbooks apply roles to inventory groups with invocation-time parameters.
- loop iterates (loop_control.label only relabels display; loop_var renames the variable), when: gates per host and per item, until/retries/delay polls.
- Precedence runs extra vars (-e) highest down to role defaults lowest; template renders .j2 files from those variables.
- Connection plugins select transport (network_cli SSH CLI, httpapi REST/JSON, netconf XML RPC, local); ansible_network_os selects platform behavior — the two variables do different jobs.

### Subtopic breakdown

#### 2.7.a — Loop control

Ansible loops drive one task over a collection of items: loop over any iterable expression, with_items for a list, with_indexed_items when you need the counter, until/retries when the iteration must keep trying until a condition holds. Each iteration runs the task with one item, and the loop variable (item, or whatever you name it) is available inside the task. Loops over inventory groups — loop: "{{ groups['nyc'] }}" — are the standard way to apply the same configuration to every device in a group without duplicating tasks. The exam tests the keywords themselves: loop, until, retries, with_indexed_items.
Loop variables are exposed to templates too — {{ item.hostname }} inside a Jinja2 template rendered per iteration is the compositional trick that makes looped templates work. Registering a looped task's results (register:) captures per-item output for later tasks. until + retries turns a loop into a retry loop — poll a device until it answers — and the exam pairs it with connection plugins because the retry semantics live in the task, not the connection.
*Looped task — group iteration, indexed items, and a retry loop* (yaml)

```yaml
- name: Apply NTP config to every NYC device
  cisco.nxos.nxos_config:
    lines:
      - "ntp server {{ item }} priority"
    parents: ntp
  loop: "{{ groups['nyc'] }}"

- name: Show indexed iteration results
  ansible.builtin.debug:
    msg: "index={{ item.0 }} host={{ item.1 }}"
  with_indexed_items: "{{ groups['nyc'] }}"

- name: Retry until the device answers
  ansible.builtin.wait_for:
    timeout: 5
  until: device_reachable | default(false)
  retries: 3
  delay: 2
```

#### 2.7.b — Conditionals

when: gates a task on a boolean expression — when: ansible_network_os == 'cisco.nxos.nxos', when: inventory_hostname in groups['nyc'], when: result.rc == 0. The condition is evaluated in Jinja2 context per host, and a false condition skips the task entirely (reported as skipped). Combined with loops, when filters which items run. The exam tests recognition of the keyword and its placement: when is a task-level key, not a block-level magic; blocks group tasks, and when inside a block applies to every task in it.
Conditionals compose with registered results: register a probe task, then when: probe_result is succeeded gates the follow-up on outcome. The distractors are frameworks that use different condition syntax (Terraform's count/for_each conditional expressions, MCP's argument guards) — Ansible's answer is always when:, and the exam item names Ansible specifically.
*when: — host-group gating and outcome-gated follow-up* (yaml)

```yaml
- name: Probe reachability
  ansible.builtin.ping:
  register: probe_result

- name: Configure only devices that answered
  cisco.nxos.nxos_config:
    lines: ["logging 10.20.0.5"]
  when: probe_result is succeeded

- name: Skip non-NYC hosts
  ansible.builtin.debug:
    msg: "nyc-specific work"
  when: inventory_hostname in groups["nyc"]
```

#### 2.7.c — Use of variables and templating

Ansible variables come from inventory groups, host facts, playbook vars, extra vars (-e), and registered results — and Jinja2 templates resolve them inside task fields: '{{ ansible_hostname }}', '{{ groups["nyc"] }}', '{{ item.id }}'. The templating engine renders any string field through Jinja2 before execution, which is why connection parameters, module arguments, and debug messages all accept {{ }} expressions. Facts are gathered by setup and cached in ansible_facts; hostvars gives cross-host access. The exam tests the vocabulary: variables, facts, templates, register — and which source a given {{ }} expression reads from.
Composition is the point: a loop over groups with {{ item }} inside a template renders per item; registered results feed later templates as variables; extra vars override inventory at runtime. A question asking 'where does {{ hostvars[inventory_hostname].ntp }} come from' is testing fact/variable sourcing — read the registration chain, not the task that uses it.
*Variables & templating — facts, extra vars, registered results in templates* (yaml)

```yaml
- name: Configure from facts + extra vars
  cisco.nxos.nxos_config:
    lines:
      - "ntp server {{ ntp_primary }}"   # supplied via -e ntp_primary=10.20.0.1
      - "logging {{ ansible_default_ipv4.address }} severity 6"

- name: Compose host-specific config from group vars
  ansible.builtin.template:
    src: switch.j2
    dest: "/bootflash/{{ inventory_hostname }}-start.cfg"
  vars:
    site: "{{ hostvars[inventory_hostname].site }}"

- name: Read the registered result as a variable
  ansible.builtin.debug:
    msg: "{{ probe_result.changed }}"
```

#### 2.7.d — Use of connection plug-ins such as network CLI, HTTPAPI, and NETCONF

Connection plugins decide how a task reaches the device: network_cli drives platform CLIs over SSH (the classic network module transport), httpapi drives REST APIs over HTTP(S) with platform-specific providers (the modern JSON path), netconf drives NETCONF XML RPC over SSH/TLS (the datastore path), and local runs the task on the control node itself. The ansible.netcommon collection provides httpapi and netconf; platform collections like cisco.nxos provide modules that pair with those plugins. The exam tests plugin-to-protocol mapping: network_cli = CLI over SSH, httpapi = HTTP API, netconf = XML RPC.
Selection rules: network_cli needs the platform's CLI and an ansible_network_os-family fact; httpapi needs an httpapi connection definition (host, username, password) and modules that speak the platform's JSON API; netconf needs port 830 credentials and yang-aware modules. Mixing them is the distractor pattern — a question showing an httpapi task asking which connection plugin carries it is answered by httpapi, not network_cli.
*ansible.cfg — where Ansible searches for collections* (ini)

```ini
# ansible.cfg — collections are FOUND via collections_path (a search path);
# they are DECLARED/installed via requirements.yml + ansible-galaxy.
[defaults]
collections_path = ~/.ansible/collections:/usr/share/ansible/collections
```
*Connection plugins in play — network_cli, httpapi, netconf* (yaml)

```yaml
# Connection settings are TASK-LEVEL attributes (connection:) plus host vars
# (ansible_network_os lives in inventory/group_vars, NOT as a bare task key):
- name: CLI over SSH (network_cli)
  cisco.nxos.nxos_config:
    lines: ["no shutdown"]
  vars:
    ansible_connection: ansible.netcommon.network_cli
    ansible_network_os: cisco.nxos.nxos

- name: JSON API over HTTP (httpapi) — module matches the transport
  cisco.nxos.nxos_l2_interfaces:
    config:
      - name: Ethernet1/1
        mode: trunk
    state: merged
  vars:
    ansible_connection: ansible.netcommon.httpapi
    ansible_network_os: cisco.nxos.nxos

- name: XML RPC over SSH/TLS (netconf)
  cisco.nxos.nxos_config:
    lines: ["ntp server 10.20.0.1"]
  vars:
    ansible_connection: ansible.netcommon.netconf
    ansible_network_os: cisco.nxos.nxos
```
<details>
<summary>Exam tip: plugin → protocol mapping</summary>

**Connection plugin to transport**

| Plugin | Transport | Typical port |
|---|---|---|
| network_cli | Platform CLI over SSH | 22 |
| httpapi | REST/JSON API over HTTP(S) | 443/80 |
| netconf | XML RPC over SSH/TLS | 830 |
| local | Task on the control node | — |

</details>


### Hands-on lab task (Module 2 style)

> **Task — Role that renders per-interface config with loop/when/label:** Build a switch_config role (tasks + templates + defaults) that renders Cisco-shaped interface configuration for each item of an interfaces list using loop, loop_control.label, and when to skip disabled interfaces. Run it against a local inventory and verify that only enabled interfaces produce files.

```bash
mkdir -p roles/switch_config/{tasks,templates,defaults} inventory
printf '[lab_switches]\nsw-01 ansible_connection=local\n' > inventory/hosts.ini
cat > roles/switch_config/defaults/main.yml <<'EOF'
interfaces: []
EOF
cat > roles/switch_config/tasks/main.yml <<'EOF'
- name: Ensure per-host config directories exist (template will not create them)
  ansible.builtin.file:
    path: "configs/{{ inventory_hostname }}"
    state: directory

- name: Render interface configuration for enabled interfaces
  ansible.builtin.template:
    src: interface.j2
    dest: "configs/{{ inventory_hostname }}/{{ item.name }}.cfg"
  loop: "{{ interfaces }}"
  loop_control:
    label: "{{ item.name }}"
  when: item.enabled
EOF
cat > roles/switch_config/templates/interface.j2 <<'EOF'
interface {{ item.name }}
 description {{ item.description }}
{% if item.enabled %}
 no shutdown
{% else %}
 shutdown
{% endif %}
EOF
cat > site.yml <<'EOF'
- name: Render switch interface configs
  hosts: lab_switches
  gather_facts: false
  vars:
    interfaces:
      - { name: Ethernet1/1, description: uplink-to-core, enabled: true }
      - { name: Ethernet1/2, description: spare, enabled: false }
  roles:
    - switch_config
EOF
ansible-playbook -i inventory/hosts.ini site.yml
find configs -type f
cat configs/sw-01/Ethernet1/1.cfg
test ! -f configs/sw-01/Ethernet1/2.cfg && echo "disabled interface skipped"
```

*Verification:* The playbook runs cleanly against the local inventory; task output shows per-iteration labels ('Ethernet1/1') from loop_control.label. Only configs/sw-01/Ethernet1/1.cfg exists — the disabled Ethernet1/2 was skipped by when — and its content contains 'no shutdown', proving loop iteration, conditional skipping, labeling, and Jinja2 rendering all worked.

### Practice questions (scenario-driven)

**D2-Q16.** *(Topic 2.7 · single-choice)* Which Ansible connection plugin is appropriate for a REST/JSON network API?

- A. network_cli
- B. local
- C. netconf
- D. httpapi

<details>
<summary>Answer & explanation</summary>
**D.** httpapi is for REST/JSON APIs; network_cli is CLI over SSH; netconf is XML/YANG NETCONF; local runs on the control node. Match the plugin to the target's transport.
</details>

**D2-Q17.** *(Topic 2.7 · matrix)* Tick the correct Ansible construct for each need:

| Requirement | when | loop_control | loop | template (Jinja2) |
|---|---|---|---|---|
| Iterate over a list of interfaces |  |  |  |  |
| Skip disabled interfaces |  |  |  |  |
| Label each loop iteration |  |  |  |  |
| Render config from variables |  |  |  |  |

<details>
<summary>Answer & explanation</summary>
**Iterate over a list of interfaces → loop; Skip disabled interfaces → when; Label each loop iteration → loop_control; Render config from variables → template (Jinja2).** Iterate list → loop; skip disabled → when; label iteration → loop_control.label; render config from vars → template (Jinja2).
</details>

**D2-Q33.** *(Topic 2.7 · drag-and-drop)* Match each Ansible construct to what it controls:

Options: Per-host/per-item conditional gate (Jinja boolean) · Iterate a list per item; label only changes console display · Render a file from variables on the control node · Transport to the device: network_cli / httpapi / netconf / local

<details>
<summary>Answer & explanation</summary>
**loop + loop_control.label → Iterate a list per item; label only changes console display; when: → Per-host/per-item conditional gate (Jinja boolean); template (.j2) → Render a file from variables on the control node; connection plugin → Transport to the device: network_cli / httpapi / netconf / local.** loop iterates (loop_var renames the item; label does not), when: gates execution per host/item, template renders .j2 with variables, and the connection plugin selects the transport (CLI over SSH, HTTPAPI for REST/JSON APIs, NETCONF for XML RPC).
</details>

**D2-Q34.** *(Topic 2.7 · multiple-answer)* Which are correct Ansible variable/loop facts? (Select all that apply)

- A. with_items (the deprecated form) is required for loops in modern ansible-core
- B. when: is evaluated per host — and per item inside a loop
- C. loop_control.label renames the loop variable from item to your label
- D. Extra variables (-e) outrank role defaults; role defaults/main.yml is the lowest-precedence source

<details>
<summary>Answer & explanation</summary>
**B, D.** label only changes DISPLAY text (use loop_var to rename the variable); extra vars beat host/group vars and role defaults sit lowest; when: applies per host and per loop item. Modern loops use loop: — with_items is deprecated.
</details>

> **Summary:** Ansible playbooks declare work over inventory groups; roles package it into tasks/defaults/vars/meta/handlers/files/templates. Loops iterate, when skips false conditions (per item inside loops), loop_control.label labels iterations, and template + Jinja2 render configuration from intent — while httpapi is the connection plugin for REST/JSON APIs and extra vars always win precedence.

---

## Topic 2.8 — Use Terraform to manage infrastructure

Mental model: Terraform declares the end state and keeps a state file recording what it believes exists; plan diffs the two, apply closes the gap. count gives positional instances that shift when items move, for_each gives stable keyed instances that survive reordering.

Terraform (and its community fork OpenTofu) manages infrastructure declaratively: HCL config declares desired resources, providers implement the APIs, a resource graph orders dependencies, and plan/apply reconcile reality against the declaration while a state file maps configuration to real infrastructure. The exam tests the mechanics that make this work: count and for_each for multiple instances, data sources for reading existing state, variables, lifecycle/provisioners, and state management — plus the OpenTofu licensing history.

*Why it matters:* Domain 2's largest single tool topic (2.8.a–f, six lettered subtopics) with three question-bank items: the OpenTofu fork/license facts (Q18), a resource/data/count-for_each/state matrix (Q19), and a true/false statement set about instantiation, data reads, and state files versus manual SSH (Q24). The scenario's Terraform pipelines depend on all of it.

### Key concepts

- **Declarative configuration** — HCL declares what should exist (resource blocks with arguments) rather than how to build it. Providers (required_providers in the terraform block) implement the target platform's API — cloud, network, container — and Terraform computes the actions to reach the declaration. *(tool: Terraform / OpenTofu)*
- **Resource graph** — References between resources, data sources, and outputs form a dependency graph (DAG). Terraform orders apply by dependencies and parallelizes independent work; -target applies a subtree of the graph. *(tool: resource graph)*
- **count vs for_each** — count instantiates a resource N times addressed by index (resource[0]); for_each instantiates from a map/set addressed by stable keys (resource["nyc"]). Keyed instances survive reordering and membership changes without shifting siblings; positional ones do not. *(tool: count / for_each)*
- **Variables and outputs** — variable blocks declare inputs with type, default, and validation; tfvars files and TF_VAR_* environment variables supply values; outputs expose results. sensitive = true hides values in CLI plan/apply display (not in state/plan files or terraform output). *(tool: variable / output)*
- **Data sources** — data blocks read existing infrastructure at plan time without managing it — existing subnet, image digest, account ID. They are references, not ownership; changes elsewhere can change their values. *(tool: data source)*
- **State management** — The state file (terraform.tfstate by default) maps configuration addresses to real resource attributes and enables drift detection. Teams use remote backends (S3, Consul, cloud) with locking; state is inspected via state list/show/mv/rm and never hand-edited. *(tool: state file / remote backend)*
- **Lifecycle and provisioners** — lifecycle blocks adjust replacement behavior (create_before_destroy, prevent_destroy, ignore_changes); provisioners (local-exec, remote-exec) run commands at create/destroy and are a last resort when no API path exists. *(tool: lifecycle / provisioner)*
- **OpenTofu** — After HashiCorp moved Terraform from MPL 2.0 to the Business Source License (BSL) in 2023, the community forked it as OpenTofu — governed by the Linux Foundation under MPL 2.0. It is a drop-in replacement: same HCL semantics and state file format. *(tool: OpenTofu)*
- **HCL basics (60-second primer)** — Terraform/OpenTofu config is HCL: blocks like resource "type" "name" { ... } with attributes; references look like aws_instance.web.id; [0] indexes count instances, ["key"] indexes for_each instances; ${...} interpolates a value into a string.

### Installation & setup — Terraform

1. **macOS — add the official HashiCorp tap**

```bash
brew tap hashicorp/tap
```

2. **Install from the tap**

```bash
brew install hashicorp/tap/terraform
```

*Linux alternative: add the official apt repo per developer.hashicorp.com/terraform/tutorials/aws-get-started/install-cli.*

3. **Verify the install**

```bash
terraform -help | head -5
terraform version
```


### Installation & setup — OpenTofu

1. **macOS — install from Homebrew core**

```bash
brew install opentofu
```

*No tap needed; it lives in homebrew-core.*

2. **Linux — official installer script**

```bash
curl --silent --show-error --location https://get.opentofu.org/static/install-opentofu.sh | sudo sh
```

*Or add the deb repo per opentofu.org/docs/intro/install/.*

3. **Verify the install**

```bash
tofu version
```


### How Terraform works: config → graph → plan → apply

Terraform is a reconciliation engine. You declare desired resources; it builds a dependency graph, reads real infrastructure (via providers), diffs declaration against reality, and executes only the delta. The loop is mechanical:
1. Write config: terraform block (required_providers), provider blocks, resource/data/variable blocks in HCL.
2. terraform init — download providers and modules; create .terraform/ and the lock file.
3. terraform validate — check syntax and internal consistency (offline).
4. terraform plan — read remote state through providers, compute add/change/destroy actions; save with -out for consistent execution.
5. terraform apply — execute the plan, write results into the state file.
6. Iterate: edit config, plan again, apply the delta — or import/drift-check existing infra into the same declaration.
*The skeleton every config starts from* (hcl)

```hcl
terraform {
  required_version = ">= 1.6"
  required_providers {
    docker = {
      source  = "kreuzwerker/docker"
      version = "~> 3.0"
    }
  }
}

provider "docker" {
  host = "unix:///var/run/docker.sock"
}
```

### Code and configuration in practice: count, for_each, data, lifecycle

This config exercises every lettered subtopic in one file: variables, a data source reading existing state, count for a single resource, for_each for keyed instances, lifecycle, and a provisioner. Read it twice — Q19/Q24's matrix items are drawn from exactly these constructs:
*main.tf — variables, data source, count vs for_each, lifecycle, provisioner* (hcl)

```hcl
variable "sites" {
  type    = map(string)
  default = {
    nyc = "10.0.1.0/24"
    sfo = "10.0.2.0/24"
  }
}

data "docker_registry_image" "nginx" {
  name = "nginx:latest"
}

resource "docker_network" "fabric" {
  count = 1
  name  = "acme-fabric"
}

resource "docker_container" "monitor" {
  for_each = var.sites
  name     = "monitor-${each.key}"
  image    = data.docker_registry_image.nginx.sha256_digest

  networks_advanced {
    name = docker_network.fabric[0].id
  }

  lifecycle {
    create_before_destroy = true
  }

  provisioner "local-exec" {
    command = "echo provisioned ${each.key} > ${each.key}.log"
  }
}

output "monitor_names" {
  value = [for c in docker_container.monitor : c.name]
}
```
- for_each = var.sites keys instances by site name — monitor["nyc"], monitor["sfo"] — stable across reordering.
- count = 1 addresses fabric by index — fabric[0]; positional addressing shifts if count changes.
- data.docker_registry_image.nginx reads an existing image digest at plan time — it does not manage it.
- each.key/each.value expose the for_each key/value inside the resource.

### count vs for_each and variables (2.8.a, 2.8.c)

The instantiation choice changes how resources survive changes — the distinction Q24's true/false items rest on:
**count vs for_each**

| Aspect | count | for_each |
|---|---|---|
| Input | A number (N instances) | A map or set (keyed instances) |
| Addressing | Index: resource[0], resource[1] | Key: resource["nyc"], resource["sfo"] |
| Adding/removing members | Shifts indices — siblings get replaced | Keys stable — siblings untouched |
| Reordering the list | Replaces objects (positional identity) | No replacement (key identity) |
| Inside the resource | count.index | each.key / each.value |
| Use when | Fixed-size, unordered collections | Named maps/sets that change membership |
- variable blocks carry type/default/description/validation; supply values via *.tfvars, TF_VAR_* env vars, or CLI -var.
- sensitive = true redacts values in CLI plan/apply display (values still persist in plaintext state/plan files, and terraform output can print them).
- Outputs expose computed values for other configs and humans.

### State, lifecycle, and provisioners (2.8.e–f)

The state file is Terraform's memory: it maps each config address to real resource attributes, enabling drift detection and incremental updates. Teams move it to remote backends with locking; operators inspect it with state commands — never by hand:
*State and lifecycle operations* (bash)

```bash
terraform init
terraform validate
terraform plan -out plan.tfplan
terraform apply plan.tfplan

terraform state list
terraform state show 'docker_container.monitor["nyc"]'
terraform state mv 'docker_network.fabric[0]' 'docker_network.fabric_new[0]'
terraform state rm 'docker_network.fabric[0]'   # untrack, do not destroy
terraform import 'docker_network.fabric[0]' existing-id
```
- create_before_destroy: replace the old resource only after the new one exists.
- prevent_destroy: refuse plans that would destroy the resource.
- ignore_changes: skip drift on listed arguments (e.g., tags managed elsewhere).
- Provisioners (local-exec/remote-exec) run commands at create/destroy — prefer API/module paths; provisioners are brittle last resorts.
- Remote backends (S3, Consul, cloud-managed) add locking so two operators cannot corrupt state.

### OpenTofu and common pitfalls

The licensing story is a guaranteed question (Q18): HashiCorp moved Terraform from MPL 2.0 to BSL in 2023; the community forked it as OpenTofu under Linux Foundation governance with MPL 2.0 — drop-in compatible HCL and state format. Practical pitfalls:
- count reordering: dropping an element from a count-managed list shifts indices and replaces siblings — switch to for_each for named membership.
- State drift: hand-editing terraform.tfstate corrupts the mapping; use state commands.
- Local state in teams: unlocked local state loses concurrent writes; use remote backends.
- Provisioner surprises: local-exec runs on the machine running apply, not on the target resource — remote-exec needs connectivity assumptions.
- Data source staleness: data values are read at plan time; changes elsewhere (outside Terraform) can invalidate them — re-plan to refresh.
- Secrets in config: passwords inline in HCL leak into state and logs; use variables marked sensitive or environment-sourced credentials.
> **Warning:** 'Terraform configuration is applied by manually SSHing to devices' is false (Q24): providers drive platform APIs automatically — manual SSH steps are not part of the Terraform model. count+for_each instantiation, data-source reads, and state-file tracking are the true statements.

### Exam tips

- OpenTofu facts: community fork after HashiCorp's BSL move; Linux Foundation governance; MPL 2.0 license; drop-in HCL/state compatibility.
- Matrix items map to constructs: resource = managed object, data = read-only existing state, count/for_each = instantiation strategy, state = config↔reality mapping.
- True statements (Q24 family): count/for_each instantiate resources; data sources read existing infrastructure; the state file tracks managed resources.
- False statement to reject: manual SSH configuration as the application mechanism.
- Addressing tell: index addresses → count; name/key addresses → for_each.
<details>
<summary>Worked example (Q18): OpenTofu origins and license</summary>

Scenario: Acme wants to avoid vendor licensing uncertainty for its IaC tooling. Question: what is OpenTofu and why does it exist?

1. HashiCorp moved Terraform from MPL 2.0 to the Business Source License (BSL) in 2023.
2. The community forked the last MPL-licensed code as OpenTofu.
3. OpenTofu is governed by the Linux Foundation and licensed under MPL 2.0.
4. It is drop-in compatible: same HCL semantics and state file format.
5. Answer: Linux Foundation, MPL 2.0 fork created after the BSL move.

</details>
<details>
<summary>Worked example (Q19/Q24): construct matrix and true/false set</summary>

Scenario: match Terraform concepts to functions, then judge four statements.

**Matrix + statement evaluation**

| Item | Verdict / owner |
|---|---|
| resource block | Manages a real object via a provider API |
| data block | Reads existing infrastructure at plan time; manages nothing |
| count / for_each | Instantiation strategies: positional vs keyed |
| state file | Maps configuration addresses to real attributes |
| 'Applied by manually SSHing to devices' | False — providers automate via APIs |

Reasoning: the three true statements are instantiation (count+for_each), data-source reads, and state-file tracking; the manual-SSH claim contradicts Terraform's declarative provider model.

</details>

### Key takeaways

- Workflow is init, validate/fmt, plan (review the diff), apply — plan without init fails, and refresh is now plan -refresh-only.
- count indexes positionally (reordering shifts and recreates); for_each keys by stable string (survives reordering) — prefer for_each for named membership.
- Variable precedence low-to-high: default, TF_VAR_* env, terraform.tfvars, *.auto.tfvars, then -var/-var-file flags. sensitive=true redacts output but does not encrypt state.
- data blocks read existing infrastructure without owning it; import/moved blocks adopt or rename without recreation; OpenTofu is the MPL-2.0 fork with identical HCL addressing.

### Subtopic breakdown

#### 2.8.a — Loop control

Terraform and OpenTofu repeat resources with count or for_each: count = length(var.devices) builds that many instances indexed by number; for_each = toset(var.device_names) builds a map keyed by name. Each instance is a separate state entry — aws_instance.this[0], aws_instance.this["nyc-sw-01"]  (OpenTofu uses the same resource-type addressing as Terraform) — and expressions address them with count.index or each.key/each.value. The exam tests the count-vs-for_each distinction: count keys by index and is order-sensitive (inserting a device shifts every index and forces recreation); for_each keys by name and survives reordering.
Dynamic blocks extend the idea inside another block: dynamic "interface" { for_each = var.interfaces ... } expands content into repeated nested blocks. Count/for_each on resources, dynamic blocks inside modules — both are the loop control objective. Choosing keys matters for destroy behavior: a renamed for_each key destroys the old instance and creates the new one, while an index shift with count silently recreates everything after the insertion point.
*count and for_each — index-keyed vs name-keyed iteration* (hcl)

```hcl
variable "device_names" {
  type    = set(string)
  default = ["nyc-sw-01", "nyc-sw-02"]
}

# index-keyed iteration — order-sensitive
resource "local_file" "device" {
  count    = 2
  content  = "device ${count.index}"
  filename = "${path.module}/device-${count.index}.cfg"
}

# name-keyed iteration — stable across reordering
resource "local_file" "named_device" {
  for_each = var.device_names
  content  = "device ${each.key}"
  filename = "${path.module}/device-${each.key}.cfg"
}

# (a for expression — NOT a dynamic block; a real dynamic block looks like:)
resource "local_file" "interfaces" {
  filename = "${path.module}/interfaces.cfg"
  content = join("\n", [
    for iface, desc in { "eth0" = "uplink", "eth1" = "peer" } : "${iface} ${desc}"
  ])
}

# A REAL dynamic block: repeat a nested block per element of a list
resource "aws_security_group" "web" {
  dynamic "ingress" {
    for_each = var.allowed_ports
    content {
      from_port   = ingress.value
      to_port     = ingress.value
      protocol    = "tcp"
      cidr_blocks = ["0.0.0.0/0"]
    }
  }
}
```

#### 2.8.b — Resource graphs

The resource graph is the dependency DAG Terraform/OpenTofu builds from every reference: implicit dependencies arise when a resource reads another's output (device_id = aws_instance.demo.id), explicit dependencies via depends_on. The plan engine walks the graph in dependency order — creating providers, then instances, then attachments — and destroys in reverse. Cycles are errors: resource A referencing B's output while B references A's output cannot be ordered. The exam tests what creates edges: references and depends_on, not file ordering or block ordering — declaration order is irrelevant.
Graph knowledge explains two observable behaviors: parallelism (independent branches apply concurrently — max_parallel default 10) and failure isolation (a failed dependency stops everything downstream of it). For question sets on why a resource is created 'out of order', the answer is always a reference or depends_on edge — the engine never sorts by declaration order. depends_on forces an edge without a data reference, which is the tool for ordering when no output is consumed.
*Implicit and explicit dependency edges in a small graph* (hcl)

```hcl
# implicit edge: attachment references the instance's id
resource "aws_instance" "demo" {
  ami           = "ami-0abcdef1234567890"
  instance_type = "t3.micro"
}

resource "aws_eip_association" "demo" {
  instance_id   = aws_instance.demo.id   # graph edge: eip waits for instance
  allocation_id = aws_eip.demo.id
}

resource "aws_eip" "demo" {
  domain = "vpc"
}

# explicit edge: force ordering with no data reference
resource "aws_instance" "dependent" {
  ami           = "ami-0abcdef1234567890"
  instance_type = "t3.micro"
  depends_on    = [aws_eip_association.demo]
}
```

#### 2.8.c — Use of variables

Variables are declared input values with types: variable "device_count" { type = number, default = 2 }. Sources are layered, lowest to highest precedence: variable default < TF_VAR_* environment variables < terraform.tfvars < *.auto.tfvars < -var/-var-file flags (later CLI flags win among themselves). Outputs export computed values for other modules or humans: output "device_ids" { value = [for d in local_file.device: d.filename] }. The exam tests the layering question: which value wins when a CLI -var and an auto.tfvars both define the same variable (CLI wins).
Type constraints catch mistakes at plan time: a list(string) variable rejects a number, and sensitive = true redacts an output's value in plan output — the pattern for credentials. Module inputs/outputs form the composition contract: one module's output is another's variable, and the dependency edges that create them are the resource graph's edges (topic 2.8.b). The distractor is any claim that variables must be hardcoded — the whole objective is parameterized input.
*Typed variable, sensitive variable, and exported output* (hcl)

```hcl
variable "device_count" {
  description = "How many device records to render"
  type        = number
  default     = 2
}

variable "api_token" {
  type      = string
  sensitive = true          # redacted in plan/apply output
}

output "device_ids" {
  description = "Rendered device file paths"
  value       = [for d in local_file.device : d.filename]
}

output "token_echo" {
  value     = var.api_token   # displayed redacted: (sensitive value)
  sensitive = true
}
```

#### 2.8.d — Resource retrieval

Retrieval means reading current infrastructure state into configuration: data sources query existing resources (data "aws_ami" "latest", data "aws_vpc" "default"), and import brings a live resource under management (terraform import aws_instance.demo i-0abc...). The state file is the engine's record of what it manages — terraform.tfstate locally, or a remote backend (S3, Terraform Cloud, Vault-backed) shared by the team. Refreshing syncs state against reality before plan, so drift becomes visible as plan differences.
The exam tests retrieval vocabulary: data sources read without managing, imports adopt existing resources, state tracks what is managed, backends centralize state. A resource created by the engine is 'provisioned'; a resource queried through data is 'retrieved'; the distinction between the two verbs is exactly what the objective names.
*Retrieval — data source query plus import of an existing instance* (hcl)

```hcl
# data source: query existing infra without managing it
data "aws_ami" "latest" {
  most_recent = true
  owners      = ["amazon"]
  filter {
    name   = "name"
    values = ["amzn2-ami-hvm-*-x86_64-gp2"]
  }
}

data "aws_vpc" "default" {
  default = true
}

resource "aws_instance" "demo" {
  ami           = data.aws_ami.latest.id
  instance_type = "t3.micro"
  subnet_id     = data.aws_vpc.default.id
}

# adopt an existing live instance into state:
#   terraform import aws_instance.demo i-0abcdef1234567890
```

#### 2.8.e — Resource provision

Provision is the create path: plan computes the diff between configuration and state, apply executes it in graph order — create, update, destroy. Providers implement the API calls; the engine sequences them. Tofu and Terraform share this vocabulary (both use HCL, both plan-then-apply); the exam's objective covers provisioning with either engine. Lifecycle rules refine it: prevent_destroy refuses plans that would delete, create_before_destroy avoids downtime windows, ignore_changes excludes drift from plans.
Provision discipline for production: plan first and review the diff, apply with -auto-approve only in CI, and lock state so two engineers never apply concurrently. The distractor pattern is 'apply without planning' or 'provision by hand-writing API calls' — the objective names the engine's plan/apply cycle as the mechanism.
*Provisioned resource with lifecycle rules* (hcl)

```hcl
resource "aws_instance" "critical" {
  ami           = data.aws_ami.latest.id
  instance_type = "t3.micro"

  lifecycle {
    prevent_destroy       = true   # refuse any plan that would delete it
    create_before_destroy = true   # new exists before old is torn down
    ignore_changes        = [tags] # drift in tags never replans
  }
}

# cycle:
#   tofu plan    # diff against state, graph-ordered
#   tofu apply   # execute the diff
```

#### 2.8.f — Management of the state of provisioned resources

State management is the engine's bookkeeping: terraform.tfstate (or backend state) maps every managed resource to its real-world identity, and the engine diffs configuration against it to plan. State operations are explicit commands: state mv moves a resource's address (renaming without recreating), state rm stops tracking (leaving the real resource alive), state push/pull migrate between backends, and refresh syncs state against reality. Locking prevents concurrent writes — critical once a team shares a backend.
Drift is the state question the exam tests: someone changes infrastructure by hand, the next plan shows the difference, and either you revert or you accept by updating configuration — never by editing state by hand. State is also the reason credentials and secrets should be marked sensitive: the file stores attribute values, and a backend with access control keeps them out of casual reads.
*State operations — refresh, move, untrack, backend migration* (bash)

```bash
# surface drift without changing anything (terraform refresh is deprecated):
terraform plan -refresh-only

# rename a resource's address in CONFIG + state together (preferred over state mv,
# which strands the state entry on an address config no longer declares):
moved {
  from = aws_instance.demo
  to   = aws_instance.web
}

# stop managing a resource (the real resource stays alive)
terraform state rm aws_eip_association.demo

# move state between backends (local file -> remote)
terraform state push terraform.tfstate

# lock semantics: backend-enforced when using a locking backend;
# plain local files rely on filesystem locking — shared remote state needs
# a backend with locks (S3+DynamoDB lock, Terraform Cloud, Vault)
```


### Hands-on lab task (Module 2 style)

> **Task — Instantiate keyed resources with for_each and inspect state:** Write a Terraform/OpenTofu config using a map variable and for_each to create one local_file per site, plus an output listing the files. Initialize, validate, plan, apply, and inspect the state file to confirm keyed addressing.

```bash
mkdir -p tofu-lab && cd tofu-lab

cat > main.tf <<'EOF'
terraform {
  required_providers {
    local = {
      source  = "hashicorp/local"
      version = "~> 2.4"
    }
  }
}

variable "sites" {
  type    = map(string)
  default = {
    nyc = "10.0.1.0/24"
    sfo = "10.0.2.0/24"
  }
}

resource "local_file" "site_plan" {
  for_each = var.sites
  content  = "site=${each.key} subnet=${each.value}\n"
  filename = "${path.module}/plans/${each.key}.txt"
}

output "files" {
  value = [for f in local_file.site_plan : f.filename]
}
EOF

tofu init || terraform init     # OpenTofu or Terraform — drop-in compatible
tofu validate || terraform validate
tofu plan -out plan.tfplan || terraform plan -out plan.tfplan
tofu apply plan.tfplan || terraform apply plan.tfplan

tofu state list || terraform state list
cat plans/nyc.txt plans/sfo.txt
```

*Verification:* validate passes; the plan shows two adds addressed by key — local_file.site_plan["nyc"] and local_file.site_plan["sfo"] — not by index. After apply, state list shows both keyed addresses and the file contents match the variable's map values, proving for_each keyed instantiation and state tracking worked.

### Practice questions (scenario-driven)

**D2-Q18.** *(Topic 2.8 · single-choice)* What is OpenTofu?

- A. A Python testing framework
- B. A Cisco NSO replacement
- C. An open-source fork of Terraform (Linux Foundation, MPL 2.0) created after HashiCorp's BSL move
- D. A commercial fork of Terraform with a proprietary license

<details>
<summary>Answer & explanation</summary>
**C.** OpenTofu is the open-source fork (Linux Foundation, MPL 2.0), created in response to HashiCorp's 2023 license change (MPL → BSL). It keeps HCL syntax/state/provider compatibility — a drop-in alternative.
</details>

**D2-Q19.** *(Topic 2.8 · matrix)* Tick the correct Terraform construct for each task:

| Requirement | terraform state | data | resource | count/for_each |
|---|---|---|---|---|
| Inspect/drift-check what's provisioned |  |  |  |  |
| Provision multiple identical instances |  |  |  |  |
| Read existing infrastructure |  |  |  |  |
| Declare new infra to create/manage |  |  |  |  |

<details>
<summary>Answer & explanation</summary>
**Declare new infra to create/manage → resource; Read existing infrastructure → data; Provision multiple identical instances → count/for_each; Inspect/drift-check what's provisioned → terraform state.** Declare/create → resource; read existing → data; multiple instances → count/for_each; inspect/drift → terraform state CLI / state file.
</details>

**D2-Q24.** *(Topic 2.8 · multiple-answer)* Which are valid Terraform loop/state facts? (Select all that apply)

- A. Terraform requires manual per-resource SSH configuration
- B. Terraform tracks provisioned resources in a state file
- C. count and for_each provision multiple resources
- D. data sources read existing infrastructure

<details>
<summary>Answer & explanation</summary>
**B, C, D.** count/for_each provision multiple resources; data reads existing infra; Terraform tracks state in a state file. A is wrong — Terraform manages infra declaratively, not via manual per-resource SSH.
</details>

**D2-Q35.** *(Topic 2.8 · drag-and-drop)* Arrange the standard Terraform/OpenTofu workflow in logical order:

```
[ ] terraform init (providers + backend)
[ ] terraform apply (after review)
[ ] terraform plan (review the diff)
[ ] terraform validate / fmt
```

<details>
<summary>Answer & explanation</summary>
**terraform init (providers + backend) → terraform validate / fmt → terraform plan (review the diff) → terraform apply (after review).** init installs providers/backends first (plan fails without it), validate/fmt check config, plan shows the diff for review, and only then apply changes anything. State is locked/read through the configured backend throughout.
</details>

> **Summary:** Terraform/OpenTofu reconcile HCL declarations against reality through providers, a dependency graph, plan/apply, and a state file that maps config addresses to real resources. count gives positional instances while for_each gives stable keyed ones; data sources read existing state without managing it (reads may defer to apply when arguments depend on managed resources); and OpenTofu exists as the Linux Foundation MPL 2.0 fork created after HashiCorp's BSL move.

---

## Topic 2.9 — Create, modify & troubleshoot Cisco Network as Code (NaC) for ACI & SD-WAN (NEW)

Mental model: Network as Code is a pipeline with a strict order — write intent as YAML data models, validate them with nac-validate, let Terraform modules map them to the platform, then deploy. The data directory is the source of truth; the .tf files are just wiring.

Cisco Network as Code (NaC, the NetAsCode project) describes network intent as structured YAML data models plus Jinja2 templates, validates that data model with the nac-validate tool, and deploys it through Terraform modules/providers to platforms such as ACI (APIC) and Catalyst SD-WAN (vManage). The data model is the source of truth; Terraform maps it to platform objects and computes the deployment delta. v1.2 of the exam replaces NSO with NaC, and NaC ACI 1.2.0 / NaC Catalyst SD-WAN 1.4.0 are the exam's equipment versions.

*Why it matters:* 2.9 is NEW in v1.2 and carries three question-bank items: NaC replacing NSO (Q20), NaC facts (Q21), and the workflow order — define data → nac-validate → map to Terraform → deploy (Q22). The scenario's NaC ACI validation gate is exactly this pipeline.

### Key concepts

- **What NaC is** — NaC is the Cisco NetAsCode approach: declarative infrastructure-as-code for network platforms using structured YAML data models, Jinja2 templates, and Terraform modules published under github.com/netascode. It replaces earlier service-function approaches (NSO was removed from the v1.2 exam in favor of NaC). *(tool: NetAsCode / NaC)*
- **Project layout** — A NaC project has main.tf (provider + module wiring), optional variables.tf, and a data/ directory of *.nac.yaml files — one per concern (apic, defaults, node policies, tenants). The data model is the source of truth; main.tf controls Terraform wiring, not configuration.
- **Data model files** — Files are organized by platform section — apic: for ACI, sdwan: for SD-WAN — containing resource lists (tenants, vrfs, bridge_domains, endpoint_groups, contracts for ACI; feature templates, policies, sites for SD-WAN). Values may reference variables resolved from the defaults file.
- **defaults file** — defaults.nac.yaml (or defaults.yaml for SD-WAN) overrides default values applied to every model — commonly naming patterns like leaf_switch_profile_name: "leaf-\\g<id>". Missing or wrong defaults break template rendering and generated names.
- **nac-validate** — The validation gate: pip install nac-validate, then nac-validate ./data/ [--non-strict] checks the data model against the platform schemas before anything is deployed. Passing validation produces no errors; failures must be fixed before proceeding. *(tool: nac-validate)*
- **Terraform integration** — main.tf pins a provider (CiscoDevNet/aci for ACI; ciscodevnet/sdwan for SD-WAN) and a module (netascode/nac-aci/aci; netascode's SD-WAN module) with yaml_directories pointing at data/. terraform init downloads modules/providers; plan/apply deploy to the platform's API. *(tool: Terraform / OpenTofu)*
- **Platform coverage** — Exam scope: NaC for ACI (1.2.0) and Catalyst SD-WAN (1.4.0); the wider NetAsCode project also covers VXLAN, NX-OS, IOS-XE, Catalyst Center, Meraki, and more. Deployment targets: APIC for ACI, SD-WAN Manager (vManage) for SD-WAN.
- **Troubleshooting and testing** — Validation errors (bad keys, missing variables), plan review (unexpected adds/changes), and post-deploy testing tools (iac-test for SD-WAN generating configuration tests against the manager) close the loop: define → validate → deploy → verify. *(tool: iac-test)*

### Installation & setup — nac-validate

1. **Install from PyPI**

```bash
pip install nac-validate
```

*Requires Python 3.10+ (GitHub README says 3.11+).*

2. **Check the version**

```bash
nac-validate --version
```

3. **Run against code**

```bash
nac-validate --format json --fail-on MEDIUM ./infra/
```

*Exit codes: 0 pass | 1 semantic | 2 syntax | 3 config error.*


### Installation & setup — netascode Terraform modules

1. **Reference the modules from a registry or source**

```hcl
module "aci_fabric" {
  source  = "netascode/nac-aci/aci"
  version = "1.2.0"
}
```

*Org projects: nac-validate, nac-cli, nac-test, nac-artifacts, nac-yaml on PyPI/netascode.cisco.com.*

2. **Verify the toolchain runs the validation gate**

```bash
nac-validate --help
```


### How NaC works: data model → validate → Terraform → deploy

NaC separates intent from mechanism. You write what the network should contain as structured YAML; a validator checks it against platform schemas; Terraform modules map that intent to platform API objects and compute the delta. The project layout is fixed and worth reproducing:
*NaC ACI project layout (from netascode's comprehensive example)* (text)

```text
nac-aci/
├── main.tf                 # provider "aci" + module "aci" wiring
├── variables.tf            # APIC username/password/url variables
└── data/                   # structured data model — the source of truth
    ├── apic.nac.yaml           # APIC/fabric-level settings
    ├── defaults.nac.yaml       # default values applied to all models
    ├── node_policies.nac.yaml  # switch/pod policies (nodes: list)
    ├── tenant_PROD.nac.yaml    # tenant: vrfs, bridge domains, EPGs
    └── tenant_infra.nac.yaml
```
- Data files are named by concern (tenant_PROD.nac.yaml, node_policies.nac.yaml...).
- Every file opens with its platform section key — apic: for ACI, sdwan: for SD-WAN.
- main.tf wires Terraform to the data directory; it never contains configuration itself.
- Deployment targets: APIC (ACI) or SD-WAN Manager/vManage (SD-WAN), via provider APIs.

### Code and configuration in practice: the data model

This tenant model is the verified shape from netascode's comprehensive example — note the apic: top-level key, the nested vrfs/bridge_domains/application_profiles lists, and how EPGs reference bridge domains and static ports by node_id:
*data/tenant_PROD.nac.yaml — ACI tenant intent (verified structure)* (yaml)

```yaml
apic:
  tenants:
    - name: prod
      vrfs:
        - name: prod.prod-vrf
      bridge_domains:
        - name: 10.1.100.0_24
          vrf: prod.prod-vrf
          subnets:
            - ip: 10.1.100.1/24
      application_profiles:
        - name: vlans
          endpoint_groups:
            - name: vlan100
              bridge_domain: 10.1.100.0_24
              static_ports:
                - node_id: 101
                  port: 1
                  vlan: 100
              contracts:
                consumers:
                  - permit-to-vlan-101
```
*data/defaults.nac.yaml — default naming patterns applied to every model* (yaml)

```yaml
defaults:
  apic:
    fabric_policies:
      leaf_switch_profile_name: "leaf-\\g<id>"
      leaf_interface_profile_name: "leaf-\\g<id>"
      pod_profile_name: "pod-\\g<id>"
```
- ACI resources reference each other by name (bridge_domain, vrf, contract names).
- Static ports bind EPG membership to fabric nodes (node_id + port + vlan).
- The defaults file controls generated naming — templates consume these patterns.

### Step-by-step workflow (Q22's order)

The pipeline order is the exam's question 22 — validation gates deployment:
1. Create the project: main.tf, variables.tf, and data/ with *.nac.yaml files.
2. Define the data model: platform section (apic:/sdwan:), resource lists, and defaults.
3. Validate: pip install nac-validate; nac-validate ./data/ --non-strict — fix every error.
4. Wire Terraform: provider block (credentials from variables/env) + module with yaml_directories = ["data"].
5. terraform init downloads modules and providers; terraform validate checks syntax.
6. terraform plan previews adds/changes/destroys against the platform's current state.
7. terraform apply deploys; verify in APIC/SD-WAN Manager and re-run plan to confirm no drift.
*The commands, in order* (bash)

```bash
pip install nac-validate
nac-validate ./data/ --non-strict      # the gate — no output means pass

terraform init          # downloads netascode modules + CiscoDevNet/aci provider
terraform validate
terraform plan -out plan.tfplan
terraform apply plan.tfplan
```
*main.tf — provider + module wiring (verified structure)* (hcl)

```hcl
terraform {
  required_providers {
    aci = { source = "CiscoDevNet/aci" }
  }
}

provider "aci" {
  username = var.aci_username
  password = var.aci_password
  url      = var.aci_url
}

module "aci" {
  source  = "netascode/nac-aci/aci"
  version = "1.2.0"

  yaml_directories = ["data"]

  manage_tenants            = true
  manage_fabric_policies    = true
  manage_node_policies      = true
}
```

### Troubleshooting and testing

Failures cluster at three stages — validation, plan review, post-deploy verification. SD-WAN projects additionally ship the iac-test tool that generates configuration tests against the manager:
- Validation errors: unknown keys, missing variables, or wrong section key (apic: vs sdwan:) — nac-validate reports them; fix before touching Terraform.
- Missing defaults: templates referencing undefined variables fail during rendering; check defaults.nac.yaml/defaults.yaml coverage.
- Unexpected plan actions: edits outside data/ (main.tf flags) change what is managed; review plan carefully before apply.
- Credentials: APIC/vManage usernames and passwords come from variables or environment — never committed values.
- State scale: many resources in one state file slow plan computation — use multiple backends for large fabrics (NetAsCode scaling guidance).
- Post-deploy testing: iac-test --data ./data ... generates and runs configuration tests against SD-WAN Manager, producing an HTML report of pass/fail checks.
> **Warning:** Order trap (Q22): deployment is gated by validation — define data → nac-validate → map to Terraform → deploy. Options placing plan/apply before nac-validate, or editing main.tf instead of the data model, are wrong.

### Exam tips

- v1.2 replaced NSO with NaC — options citing NSO as the configured stack are stale.
- NaC = structured YAML data model + Jinja2 templates + Terraform modules; GitHub netascode project; data/ is the source of truth.
- nac-validate is the pre-deployment gate: pip install nac-validate; nac-validate ./data/.
- Exam equipment: NaC ACI 1.2.0, NaC Catalyst SD-WAN 1.4.0.
- Workflow order: define data → validate → Terraform mapping → deploy (plan → apply).
<details>
<summary>Worked example (Q20): NSO is gone — NaC is in</summary>

Scenario: v1.2 exam equipment lists Cisco Network as Code instead of Cisco NSO. Question: what changed?

1. NSO (Cisco service-function orchestration) was removed from the v1.2 blueprint.
2. NaC — the NetAsCode YAML/Terraform approach — replaces it as the configured stack for ACI and Catalyst SD-WAN.
3. Equipment versions: NaC ACI 1.2.0 and NaC Catalyst SD-WAN 1.4.0.
4. Answer: NaC is the v1.2 replacement for NSO.

</details>
<details>
<summary>Worked example (Q22): the pipeline order</summary>

Scenario: Acme's CI pipeline must gate NaC ACI deployments. Question: what is the correct order of operations?

1. Define the data model in data/*.nac.yaml (apic: section, resource lists, defaults).
2. Run nac-validate ./data/ — the validation gate before anything else.
3. Map to Terraform: provider + module with yaml_directories = ["data"].
4. terraform init → plan → apply deploys to APIC.
5. Answer: define data → nac-validate → Terraform mapping → deploy.

</details>

### Key takeaways

- Order is mandatory: define YAML data models (instances plus defaults.nac.yaml), run nac-validate, map via NetAsCode Terraform modules, then deploy.
- Module inputs are yaml_directories/yaml_files plus manage_* flags (exam versions: NaC ACI 1.2.0, NaC Catalyst SD-WAN 1.4.0) — there are no tenants/switches input variables.
- nac-validate validates YAML data files (positional paths), with -s for a schema FILE and -r for rule DIRECTORIES; exit 0 pass, 1 semantic, 2 syntactic, 3 config.
- The same data-model pattern covers apic: (ACI) and sdwan: (Catalyst SD-WAN) top-level keys; v1.2 replaced NSO with NaC.

### Subtopic breakdown

#### 2.9.a — Data model instances and default files

Terraform modules instantiate models with defaults: a module block declares a source and variables with defaults, so with no yaml_directories and every manage_* flag false (the defaults) the module instantiates nothing — data files plus manage flags are required. Defaults come from data/defaults.nac.yaml (root key defaults:), which overrides the module's embedded defaults — variables.tf only declares inputs for environment-specific overrides, and module-level defaults inside the module's variable declarations. The exam tests the file vocabulary: which file supplies which values, and what happens when no override exists (the module's declared default applies).
The netascode modules (nac-aci, nac-nxos, ...) instantiate models this way: a module call with no explicit tenants/switches variables gets module defaults only where manage_* flags enable that section (all default false; there are no tenants/switches inputs), and overrides reshape the instance. Default files are environment-scoped — a fabric built for Acme Lab's topology differs from production only through the tfvars/override layer, which is why the module itself stays unchanged. The distractor is 'defaults must be edited inside the module source' — overrides belong in the caller's files.
*Module instantiation — yaml_directories + manage flags (ACI and SD-WAN)* (hcl)

```hcl
# main.tf — instantiate the netascode ACI module (real inputs: yaml_directories + manage_* flags)
module "aci" {
  source  = "netascode/nac-aci/aci"
  version = "1.2.0"   # exam-equipment version: Cisco NaC ACI 1.2.0

  yaml_directories = ["data"]   # data/*.nac.yaml instances + data/defaults.nac.yaml

  manage_tenants            = true
  manage_fabric_policies    = false
  manage_node_policies      = false
  manage_access_policies    = false
  manage_interface_policies = false
  manage_pod_policies       = false
}
# Data lives in YAML files under data/ (2.9.a) — there are no tenants/switches
# module inputs and no tfvars-driven instance counts.

# data/sdwan_prod.nac.yaml — Catalyst SD-WAN intent (same data-model pattern as ACI)
sdwan:
  system:
    site_id: 100
    organization_name: acme-prod
  devices:
    - hostname: nyc-edge-1
      personality: vedge
      site_id: 100
      management_ip: 10.0.100.2

# main.tf (SD-WAN side) — NetAsCode SD-WAN module
module "sdwan" {
  source  = "netascode/nac-sdwan/sdwan"
  version = "1.4.0"   # exam-equipment version (NaC Catalyst SD-WAN 1.4.0)
  yaml_directories = ["data"]
  manage_system  = true
  manage_devices = true
}
```

#### 2.9.b — Syntactic and semantic validation rules using nac-validate

nac-validate validates YAML data-model files (and .tftpl templates): the syntactic stage parses YAML and checks it against a Yamale schema per file; the semantic stage runs Python rules over the merged model (cross-references, types, business rules) — it does not validate .tf/HCL code. It reports violations with severities (HIGH/MEDIUM/LOW) and exit codes: 0 pass, 1 semantic fail, 2 syntax fail, 3 config error. Rules come from schema files (-s) and rule files (-r); --non-strict relaxes severity thresholds; --format json emits machine-readable output for CI. The exam tests the two validation classes — syntactic (does it parse) vs semantic (does it make sense) — and which exit code maps to which failure.
Installation is pip install nac-validate (Python 3.10+/3.11+ per the official docs); the CLI is nac-validate with the flags above. Library use imports RuleBase, Violation, Validator from nac_validate for custom rule sets. Distractors to reject: claims that nac-validate runs inside terraform plan (it is a separate tool), or that it validates only syntax (it validates semantics too — that is the point of rules).
*nac-validate in CI — schema + rules, JSON output, severity gate* (bash)

```bash
# install (official method: PyPI)
pip install nac-validate

# validate the YAML DATA MODEL (not .tf code): positional paths, recursive search
nac-validate --format json --fail-on MEDIUM ./data/

# exit codes: 0 pass | 1 semantic fail | 2 syntax fail | 3 config/other fail
echo "exit=$?"

# custom schema FILE (-s) and rule DIRECTORIES (-r, repeatable); --non-strict
# relaxes schema strictness (unexpected keys accepted):
nac-validate --non-strict -s schema.yaml -r rules/ ./data/
```
<details>
<summary>Exam tip: exit codes map to failure classes</summary>

**nac-validate exit codes**

| Code | Meaning |
|---|---|
| 0 | All checks passed |
| 1 | Semantic violation found |
| 2 | Syntax error (code does not parse) |
| 3 | Configuration error (bad tool config) |

A question showing exit code 2 asks which class failed: syntax — the code could not be parsed at all. Exit 1 asks semantic: parsing succeeded but a rule was violated.

</details>


### Hands-on lab task (Module 2 style)

> **Task — Scaffold a NaC ACI project and run the validation gate:** Create a NaC ACI project: a tenant data model (verified apic: shape), a defaults file, variables.tf, and main.tf wiring the CiscoDevNet/aci provider to netascode's module. Install nac-validate, run it against data/, then initialize Terraform.

```bash
mkdir -p nac-aci/data && cd nac-aci
cat > data/tenant_prod.nac.yaml <<'EOF'
apic:
  tenants:
    - name: prod
      vrfs:
        - name: prod.prod-vrf
      bridge_domains:
        - name: 10.1.100.0_24
          vrf: prod.prod-vrf
          subnets:
            - ip: 10.1.100.1/24
EOF
printf 'variable "aci_username" { type = string }\nvariable "aci_password" { type = string, sensitive = true }\nvariable "aci_url" { type = string }\n' > variables.tf
cat > data/defaults.nac.yaml <<'EOF'
defaults:
  apic:
    fabric_policies:
      leaf_switch_profile_name: "leaf-\\g<id>"
EOF
cat > main.tf <<'EOF'
terraform {
  required_providers {
    aci = { source = "CiscoDevNet/aci" }
  }
}
provider "aci" {
  username = var.aci_username
  password = var.aci_password
  url      = var.aci_url
}
module "aci" {
  source  = "netascode/nac-aci/aci"
  version = "1.2.0"
  yaml_directories = ["data"]
  manage_tenants = true
}
EOF
pip install nac-validate && nac-validate ./data/ --non-strict
terraform init
```

*Verification:* nac-validate exits cleanly (no error output) — the data model passes the schema gate. terraform init downloads the netascode/nac-aci module and CiscoDevNet/aci provider and writes the lock file. With a reachable APIC (e.g., a DevNet sandbox reservation), terraform plan then enumerates the tenant/VRF/bridge-domain resources present in the data model (add EPGs/APPs to the YAML to plan them) — the full define → validate → map → deploy pipeline.

### Practice questions (scenario-driven)

**D2-Q20.** *(Topic 2.9 · single-choice)* In v1.2, which Cisco solution replaces NSO for ACI/SD-WAN IaC?

- A. Netmiko
- B. Cisco NSO service packages
- C. Cisco Network as Code (NaC)
- D. pyATS

<details>
<summary>Answer & explanation</summary>
**C.** NaC replaced Cisco NSO in v1.2 for ACI/SD-WAN environments. NSO (B) was the v1.1 approach; pyATS (D) tests; Netmiko (A) is a connection library. Classic plausible distractor if you studied v1.1.
</details>

**D2-Q21.** *(Topic 2.9 · multiple-answer)* Which are correct NaC facts? (Select all that apply)

- A. NaC defines desired state in data files mapped to Terraform modules/resources
- B. nac-validate performs syntactic/semantic validation of the data model
- C. NaC requires hand-editing each device's running-config
- D. NaC applies IaC principles to ACI and Catalyst SD-WAN

<details>
<summary>Answer & explanation</summary>
**A, B, D.** NaC defines desired state in data files (mapped to Terraform), nac-validate validates the model, and it covers ACI + SD-WAN. C is wrong — NaC is the opposite of hand-editing; it is driven by the source of truth.
</details>

**D2-Q22.** *(Topic 2.9 · drag-and-drop)* Arrange the NaC change workflow in correct order:

```
[ ] Deploy via the pipeline
[ ] Run nac-validate (syntactic/semantic checks)
[ ] Define desired state in data files (instances + defaults)
[ ] Framework maps data -> Terraform modules/resources
```

<details>
<summary>Answer & explanation</summary>
**Define desired state in data files (instances + defaults) → Run nac-validate (syntactic/semantic checks) → Framework maps data -> Terraform modules/resources → Deploy via the pipeline.** Correct order: Define desired state → nac-validate → map data to Terraform → deploy via pipeline. Validation gates the deploy; deploying before validating risks outages.
</details>

**D2-Q36.** *(Topic 2.9 · matrix)* For each artifact, tick what it is in a Cisco Network as Code project:

| Requirement | YAML data-model instance | defaults.nac.yaml (shared defaults) | nac-validate / schema concern |
|---|---|---|---|
| data/tenant_prod.nac.yaml: this fabric's tenants, VRFs, bridge domains |  |  |  |
| Malformed YAML that makes nac-validate exit 2 (syntax failure) |  |  |  |
| data/sdwan_prod.nac.yaml (sdwan: top-level key, SD-WAN intent) |  |  |  |
| Default naming patterns and values applied to every model instance |  |  |  |

<details>
<summary>Answer & explanation</summary>
**data/tenant_prod.nac.yaml: this fabric's tenants, VRFs, bridge domains → YAML data-model instance; Default naming patterns and values applied to every model instance → defaults.nac.yaml (shared defaults); Malformed YAML that makes nac-validate exit 2 (syntax failure) → nac-validate / schema concern; data/sdwan_prod.nac.yaml (sdwan: top-level key, SD-WAN intent) → YAML data-model instance.** Instances live in data/*.nac.yaml (apic: or sdwan: top-level keys); defaults.nac.yaml carries reusable naming/default values; nac-validate enforces syntactic (exit 2) and semantic (exit 1) rules against the schema before Terraform maps the model.
</details>

> **Summary:** NaC turns network intent into structured YAML data models that nac-validate checks before Terraform modules map them to ACI (APIC) or Catalyst SD-WAN (vManage) API objects — define data, validate, map, deploy, in that order. v1.2 replaced NSO with NaC (ACI 1.2.0 / SD-WAN 1.4.0), and the data/ directory is the source of truth that main.tf wires into Terraform.

---
