# Domain 3.0 — Network Programmability & Automation (25%)

Modify/troubleshoot Python scripts automating Cisco APIs, automate IOS XE configuration, build/troubleshoot pyATS tests, and design model-driven telemetry with YANG subscriptions. 25% of the exam.

> **Shared scenario:** Acme Corp's network team automates against Cisco APIs (ACI, Catalyst Center, Secure FMC, Splunk, Catalyst SD-WAN), configures an IOS XE fleet from a source of truth, verifies health with pyATS, and streams telemetry to a Telegraf+Grafana stack. A CTO email and chat transcripts evolve question-by-question. Several answer options will look plausible — resolve them by combining the scenario with the business and technical requirements, not by recall.

---

## Topic 3.1 — Modify & troubleshoot Python scripts automating Cisco APIs

Mental model: every Cisco platform is REST over HTTPS with a different wrapper and a different auth handshake — map platform to SDK first, then troubleshoot by status-code layer: 401 fix credentials, 403 fix the role, 429 honor Retry-After, certificate errors fix trust. Credentials always come from the environment.

This topic tests your ability to modify and troubleshoot Python scripts that automate against Cisco REST APIs using platform-specific SDKs and libraries: Cisco ACI (Cobra SDK / pyaci), Catalyst Center (catalystcentersdk), Cisco Secure Firewall Management Center (FMC), Splunk (splunk-sdk), and Catalyst SD-WAN. You must know each platform's authentication pattern, how to paginate and error-handle API calls, and how to diagnose the classic failure classes: 401/403 auth errors, TLS certificate-validation failures, timeouts, token expiry, and rate limiting (HTTP 429). Items are scenario-driven single-choice and multiple-answer questions plus matrix matching in Module 1, and hands-on script-repair tasks in Module 2.

*Why it matters:* Domain 3 is 25% of the exam and this topic is its entry point: v1.2 explicitly added Splunk and Catalyst SD-WAN to the API target list, so expect both new-platform matching items and Module 2 tasks that ask you to fix broken auth, rate-limit, or certificate logic in an existing script.

### Key concepts

- **Cisco ACI (Cobra SDK / pyaci)** — ACI is automated through the APIC REST API. Cobra is the low-level Python SDK whose objects mirror the ACI management information tree (MOs); pyaci wraps the same API with a simpler, config-driven interface. Both authenticate against the APIC and then issue config requests to tenants, bridge domains, VLANs, and contracts. *(tool: cobra / pyaci)*
- **APIC session authentication** — Cobra password login uses LoginSession (aaaLogin), and the APIC returns a session cookie; certificate auth instead uses CertSession with per-request signatures. Expired sessions or wrong credentials fail with 401 until you log in again.
- **catalystcentersdk** — A Python library wrapping all Catalyst Center REST APIs. It reads host/credential values from environment variables, refreshes the token automatically when invalid, and handles rate-limit responses for you. *(tool: catalystcentersdk)*
- **Cisco Secure Firewall Management Center (FMC)** — FMC exposes REST APIs for firewall policy and object management. Authentication posts to /api/fmc_platform/v1/auth/generatetoken, returning X-auth-access-token and X-auth-refresh-token headers (subsequent calls carry the access token) plus DOMAIN_UUID for the URL path, that every subsequent call must carry. There is no official Cisco Python SDK (Cisco examples use requests; third-party wrappers such as fmcapi exist) — scripts use Python requests directly. *(tool: requests)*
- **Splunk Enterprise SDK for Python** — splunk-sdk provides a client object you log into with username/password (or a token), then use to run searches, poll async jobs, and read results or events. Searches over large indexes are paginated — you page through results rather than assuming one response holds everything. *(tool: splunk-sdk)*
- **Catalyst SD-WAN APIs** — Catalyst SD-WAN (vSmart-orchestrated, managed by the SD-WAN Manager; the vManage-era tooling is its ancestor) exposes REST APIs under /dataservice for devices, policies, and templates. Since release 20.18 clients authenticate with a generated API key/JWT token: GET /dataservice/client/token returns the XSRF token (API-key/session flows; JWT login returns a csrf claim directly); XSRF is required on state-changing calls, GETs use Bearer/session alone headers. Network as Code (Domain 2 topic 2.9) drives the same infrastructure declaratively. *(tool: requests / NaC)*
- **HTTP status codes as a troubleshooting map** — 401 Unauthorized means missing/expired credentials or session; 403 Forbidden means authenticated but the role lacks permission; 429 Too Many Requests means the platform's rate limit was exceeded. Classifying the status before changing code is the core troubleshooting skill this topic tests.
- **Certificate validation & timeouts** — Python requests defaults to verify=True; controllers often present self-signed certificates, so scripts must point verify at a CA bundle instead of disabling TLS. Read timeouts occur when the API is slow or the poll interval is too aggressive — set explicit timeout values and bounded retries rather than letting calls hang.
- **Pagination & large result sets** — ACI class queries, Catalyst Center site/list APIs, and Splunk searches can return far more rows than a single response. Recognize pagination (query parameters, result cursors, offset/count) and loop until exhausted instead of processing only the first page.
- **REST authentication patterns (60-second primer)** — Bearer = send a token in the Authorization header. Basic = username:password base64 (only over TLS). Cookie/session = server sets a cookie at login; later calls present it. XSRF token = anti-CSRF value fetched from a token endpoint and echoed in a header on mutating calls. Status codes: 401 = not authenticated (fix credentials), 403 = authenticated but not authorized (fix the role), 429 = rate-limited (honor Retry-After).

### Installation & setup — Cisco ACI — Cobra SDK (acicobra + acimodel)

1. **Download the SDK wheels from the APIC**

```bash
wget https://apic.acme.example/cobra/_downloads/acicobra-4.2_3h-py2.py3-none-any.whl
wget https://apic.acme.example/cobra/_downloads/acimodel-4.2_3h-py2.py3-none-any.whl
```

*Cobra is not published on PyPI. Both wheels ship on the APIC at https://<apic>/cobra/_downloads/ (filenames encode the APIC and Python versions). The community pyaci binding IS on PyPI as cisco-pyaci (pip install cisco-pyaci), but Cobra remains Cisco's official SDK.*

2. **Install the SDK wheel first**

```bash
python3 -m pip install acicobra-4.2_3h-py2.py3-none-any.whl
```

*The model package depends on the SDK package — install acicobra before acimodel.*

3. **Install the model wheel**

```bash
python3 -m pip install acimodel-4.2_3h-py2.py3-none-any.whl
```

*Provides cobra.model namespaces mirroring the ACI management information tree.*

4. **Verify**

```bash
python3 -c "import cobra; print('cobra OK')"
```

*Import failure here means the SDK wheel was not installed into the active environment.*


### Installation & setup — Catalyst Center — catalystcentersdk

1. **Create and activate a virtual environment**

```bash
python3 -m venv ccenv && source ccenv/bin/activate
```

*catalystcentersdk requires Python >= 3.10.*

2. **Install from PyPI**

```bash
python3 -m pip install catalystcentersdk
```

*Official Cisco Catalyst Center Python SDK quickstart method; PyPI package name catalystcentersdk.*

3. **Export credentials as environment variables**

```bash
export CATALYST_CENTER_BASE_URL=https://dnac.acme.example
export CATALYST_CENTER_USERNAME=admin
export CATALYST_CENTER_PASSWORD=Secret123
export CATALYST_CENTER_VERSION=3.2.3.0
```

*The SDK reads these automatically, generates the access token, refreshes it when invalid, and handles rate-limit responses.*

4. **Verify**

```bash
python3 -c "import catalystcentersdk; print('catalystcentersdk OK')"
```


### Installation & setup — Splunk Enterprise SDK — splunk-sdk

1. **Install from PyPI**

```bash
python3 -m pip install splunk-sdk
```

*Official Splunk Enterprise SDK for Python install method; provides the splunklib package (client, results, binding modules).*

2. **Verify**

```bash
python3 -c "import splunklib.client; print('splunk-sdk OK')"
```

*splunklib.client is the Service entry point used by the scripts in this topic.*


### Installation & setup — Secure FMC & SD-WAN Manager REST calls — requests

1. **Install requests**

```bash
python3 -m pip install requests
```

*Secure FMC has no wrapper SDK — its generatetoken access+refresh token pair is automated directly with requests (no official Cisco SDK; third-party wrappers exist). The same library drives Catalyst SD-WAN Manager /dataservice calls in raw scripts.*

2. **Verify**

```bash
python3 -c "import requests; print(requests.__version__)"
```


### Installation & setup — Catalyst SD-WAN — catalystwan SDK

1. **Install from PyPI**

```bash
python3 -m pip install catalystwan
```

*Cisco's Catalyst WAN SDK (cisco-en-programmability/catalystwan-sdk) wraps the official SD-WAN Manager API with session auth and a request limiter.*

2. **Verify**

```bash
python3 -c "from catalystwan.session import create_manager_session; print('catalystwan OK')"
```

*create_manager_session is the documented session entry point.*


### Installation & setup — Environment variables — platform endpoints & credentials (3.1)

1. **Export every variable the 3.1 snippets read**

```bash
export APIC_USERNAME=admin APIC_PASSWORD='<from vault>'
export CATALYST_CENTER_BASE_URL=https://dnac.acme.example CATALYST_CENTER_USERNAME=apiuser CATALYST_CENTER_PASSWORD='<from vault>' CATALYST_CENTER_VERIFY=/path/to/ca-bundle.pem
export FMC_HOST=fmc.acme.example FMC_USER=apiuser FMC_PASSWORD='<from vault>' FMC_CA_BUNDLE=/path/to/ca-bundle.pem
export SPLUNK_HOST=splunk.acme.example SPLUNK_USER=apiuser SPLUNK_PASSWORD='<from vault>'
export SDWAN_MANAGER=https://sdwan-manager.acme.example SDWAN_APIKEY='<from profile>' SDWAN_USERNAME=apiuser SDWAN_PASSWORD='<from vault>'
```

*SDWAN_MANAGER includes https:// (raw requests snippets build URLs from it directly); FMC_HOST is a bare hostname (snippets prepend https://). Never commit real passwords - inject from a secret store at runtime.*


### How it works: one REST surface per platform, one auth pattern per SDK

Every platform in this topic speaks REST over HTTPS; the difference is who wraps it. Cobra/pyaci wrap ACI's APIC API, catalystcentersdk wraps Catalyst Center, splunk-sdk wraps Splunk, and FMC and Catalyst SD-WAN are automated directly with Python requests against their documented endpoints. The exam expects you to map platform → library and then modify the auth, pagination, and error-handling logic inside scripts.
**Platform → SDK mapping (the matrix item type in D3-Q3)**

| Platform | Auth pattern | SDK / library | Typical calls | Operational behaviors / traps |
|---|---|---|---|---|
| Cisco ACI (APIC) | LoginSession password auth (session cookie); CertSession for certificate auth | Cobra SDK / pyaci | MO config requests (tenants, BDs, VLANs) | Builds MIT managed objects (e.g. fvTenant, fvBD); expired APIC cookie → 401 until re-login |
| Catalyst Center | Token from env-var creds; auto refresh | catalystcentersdk | site.get_site(), device/template APIs | Auto-refreshes expired tokens and retries 429 rate-limit responses (built into the SDK) |
| Secure Firewall FMC | generatetoken → access + refresh token pair | requests (no SDK) | /api/fmc_platform, /api/fmc_config | Access token on every call; both tokens only at the refreshtoken call; DOMAIN_UUID goes in the URL path |
| Splunk Enterprise | username/password or token login | splunk-sdk | search jobs, events, indexes | Async search jobs (exec_mode="normal" (async)): poll job.is_done() with a sleep between checks, then paginate results with count/offset |
| Catalyst SD-WAN | API key (20.18+) → Bearer + XSRF token | requests / NaC | /dataservice devices, policies, templates | Mutating POST/PUT/DELETE calls require Bearer/API-key auth plus the X-XSRF-TOKEN header |
- ACI: LoginSession password login (CertSession for certificate auth); the APIC returns a session cookie every later request carries.
- Catalyst Center: catalystcentersdk reads env-var credentials, refreshes tokens, retries rate limits automatically.
- FMC: generatetoken returns access + refresh token headers; the access token rides on every call, the refresh token only at the refreshtoken endpoint.
- Splunk: client.connect(...) then jobs.create(exec_mode="normal"); poll is_done(); results paginate via JSONResultsReader.
- Catalyst SD-WAN (20.18+): API key from My profile → Bearer header; POST /dataservice/client/token returns the XSRF token.

### Step-by-step workflow: modifying & troubleshooting an API script

1. Reproduce the failure and capture the exact status code / exception text (401, 403, 429, SSL error, timeout).
2. Classify the layer: authentication, authorization, rate limit, certificate trust, or timeout — the fix differs per layer.
3. Fix that layer: re-login or env-var credentials for 401; role/RBAC for 403; SDK auto-handling or exponential backoff honoring Retry-After for 429; a CA bundle for certificate errors; explicit timeout + bounded retries for hangs.
4. Re-run and verify the expected state was actually created (GET the object back) — not just that the script exited cleanly.
5. Guard against regression: credentials stay in environment variables, TLS verification stays on, and retries stay bounded.
Acme Corp's scenario mirrors this workflow: after a credential rotation the nightly script fails, and a chat transcript shows someone 'fixing' it with hardcoded secrets and verify=False. The exam wants the layer-correct fix — env-var credentials and a trusted CA bundle.

### Code & configuration in practice

Real, runnable-shaped code for each platform. Note the auth pattern each script must carry:
*Catalyst Center — env-var credentials, SDK auto-handles token refresh and rate limits* (python)

```python
import os
from catalystcentersdk import CatalystCenterAPI

cc = CatalystCenterAPI()  # reads CATALYST_CENTER_* env vars; auto-refreshes tokens, retries 429s
offset, limit = 1, 500
while True:  # list APIs paginate with limit/offset until a short page returns
    sites = cc.site.get_site(limit=limit, offset=offset).response
    for site in sites:
        print(site.name, site.id)
    if len(sites) < limit:
        break
    offset += limit
```
*ACI with Cobra — LoginSession password auth, then a config request* (python)

```python
import os
import cobra.mit.session
import cobra.mit.access
from cobra.mit.request import ConfigRequest
from cobra.model.fv import BD

# Password login: LoginSession performs aaaLogin and the APIC returns a session
# cookie (APIC-cookie) carried on later requests. Certificate auth instead uses
# CertSession(certDn, privateKey) with per-request signatures.
session = cobra.mit.session.LoginSession(
    'https://apic.acme.example', os.environ['APIC_USERNAME'], os.environ['APIC_PASSWORD'])
directory = cobra.mit.access.MoDirectory(session)
directory.login()

tenant = directory.lookupByDn('uni/tn-AcmeProd')
bd = BD(tenant, name='BD-VoIP', vlanScope='static')  # parent MO goes in the constructor
cr = ConfigRequest()
cr.addMo(bd)
directory.commit(cr)  # expired cookie (401) -> session.refresh()/re-login, then retry
```
*Secure FMC — generatetoken returns access+refresh tokens in response headers* (python)

```python
import os
import requests

FMC = os.environ['FMC_HOST']
CA = os.environ.get('FMC_CA_BUNDLE', True)  # CA bundle path; never verify=False
auth = requests.post(
    f'https://{FMC}/api/fmc_platform/v1/auth/generatetoken',
    auth=(os.environ['FMC_USER'], os.environ['FMC_PASSWORD']),
    verify=CA, timeout=15,
)  # 204 No Content: the tokens arrive in RESPONSE headers, not a body
auth.raise_for_status()
hdrs = {'X-auth-access-token': auth.headers['X-auth-access-token']}
domain_uuid = auth.headers['DOMAIN_UUID']  # goes in the URL path, not a request header
# The companion header is X-auth-refresh-token: send BOTH tokens to
# POST /api/fmc_platform/v1/auth/refreshtoken (30-min access TTL, max 3 refreshes)
# to mint a new pair instead of re-posting credentials.
objects = requests.get(
    f'https://{FMC}/api/fmc_config/v1/domain/{domain_uuid}/object/hosts',
    headers=hdrs, verify=CA, timeout=15,
)
objects.raise_for_status()
```
*Splunk — connect, async search job (exec_mode=normal), paginated JSON results* (python)

```python
import os
import time
import splunklib.client as client
import splunklib.results as results

service = client.connect(
    host=os.environ['SPLUNK_HOST'], port=8089,
    username=os.environ['SPLUNK_USER'], password=os.environ['SPLUNK_PASSWORD'],
    autologin=True,
)
job = service.jobs.create('search index=netops sourcetype=cisco:ios BGP', exec_mode='normal')
while not job.is_done():
    time.sleep(0.5)  # exec_mode='normal' runs async; 'async' is not a valid value
offset, count = 0, 500
while True:  # results() paginates; dicts come from JSONResultsReader, not the raw stream
    reader = results.JSONResultsReader(job.results(output_mode='json', count=count, offset=offset))
    batch = [row for row in reader if isinstance(row, dict)]
    if not batch:
        break
    for event in batch:
        print(event.get('_time'), event.get('_raw'))
    offset += count
```
*Catalyst SD-WAN Manager — API key (20.18+) + XSRF token against /dataservice endpoints* (python)

```python
import os
import requests

MGR = os.environ['SDWAN_MANAGER']    # cloud or on-prem SD-WAN Manager (vSmart orchestration)
APIKEY = os.environ['SDWAN_APIKEY']  # generated under My profile -> API token
hdrs = {
    'Authorization': f'Bearer {APIKEY}',
    'Content-Type': 'application/json',
}
xsrf = requests.post(f'{MGR}/dataservice/client/token', headers=hdrs, timeout=10)
xsrf.raise_for_status()
hdrs['X-XSRF-TOKEN'] = xsrf.text     # plain-string body, no JSON wrapper

devices = requests.get(f'{MGR}/dataservice/device', headers=hdrs, timeout=10)
devices.raise_for_status()  # 401/403 -> key revoked or role lacks permission
```

### Common pitfalls & troubleshooting

**Symptom → cause → fix**

| Symptom / status | Likely cause | Correct fix |
|---|---|---|
| 401 Unauthorized | Wrong/expired credentials, stale session cookie | Re-authenticate; keep credentials in environment variables |
| 403 Forbidden | Authenticated, but role lacks permission (RBAC) | Fix the role/permissions — retrying won't help |
| 429 Too Many Requests | Platform rate limit exceeded | Rely on SDK auto-handling (catalystcentersdk) or exponential backoff honoring Retry-After |
| SSL: CERTIFICATE_VERIFY_FAILED | Self-signed controller certificate | Point verify= at a CA bundle; never ship verify=False |
| requests.ConnectTimeout / ReadTimeout | Slow API or over-aggressive polling | Set explicit timeout values, add bounded retries |
| Token expires mid-run | Token TTL elapsed during a long batch | Use SDK auto-refresh (Catalyst Center) or re-login between batches |
> **Warning:** The exam-trap 'fixes' are always wrong: hardcoding credentials, disabling TLS verification (verify=False), or hand-editing device config to bypass a failing API (which creates drift). The valid answers: env-var credentials, layer classification (auth vs rate-limit vs token expiry), and SDK auto-handling where available.
- Read the error first: the status code tells you which layer to fix.
- Distinguish 401 (who are you?) from 403 (you're known but not allowed) — the second is an RBAC problem, not a credential problem.
- Prefer the SDK's built-in rate-limit/token handling over hand-written sleeps when one exists.
- After any fix, re-run and GET the created object back to prove the change landed.

### Exam tips

- Memorize the platform→SDK matrix: ACI→Cobra/pyaci, Catalyst Center→catalystcentersdk, Splunk→splunk-sdk, Secure FMC→requests against its REST API, Catalyst SD-WAN→Manager REST API (NaC for declarative SD-WAN).
- catalystcentersdk is the only listed SDK described as handling rate-limit responses AND token refresh automatically — that phrasing is the giveaway in single-choice items.
- In multiple-answer troubleshooting items, accept env-var credentials, failure-layer classification, and SDK auto-handling; reject hand-editing, verify=False, and hardcoded secrets.
- v1.2 added Splunk and Catalyst SD-WAN to the target list — expect at least one item naming them.
<details>
<summary>Worked example 1 — Catalyst Center script failing with 429 + token expiry</summary>

Scenario → Reasoning → Answer. Acme's nightly script automating Catalyst Center fails intermittently: some runs raise 429 rate-limit errors and others die with 'token invalid' mid-batch. A junior engineer proposes adding manual sleeps and pasting the credentials into the script.

Reasoning: both symptoms are handled natively by catalystcentersdk — it retries on rate limits and refreshes the token when invalid, and it reads credentials from environment variables. Manual sleeps don't address root causes, and hardcoded secrets are an exam-trap answer.

Answer: keep the script on catalystcentersdk with env-var credentials and rely on the SDK's automatic rate-limit/token handling — the D3-Q1-style correct choice.

</details>
<details>
<summary>Worked example 2 — matrix: which SDK for which platform</summary>

Scenario → Reasoning → Answer. The exam asks you to tick the SDK for ACI, Catalyst Center, Splunk, and Secure FMC. Reason each row by auth mechanics: ACI's signature session lives in Cobra/pyaci; Catalyst Center's env-var creds + auto refresh live in catalystcentersdk; Splunk's job/event model lives in splunk-sdk; FMC has no wrapper SDK, so its generatetoken access+refresh token pair is automated directly with requests (no official Cisco SDK; third-party wrappers exist).

Answer: r1 ACI → Cobra/pyaci; r2 Catalyst Center → catalystcentersdk; r3 Splunk → splunk-sdk; r4 Secure FMC → FMC REST API via requests (matches D3-Q3 exactly).

</details>

### Key takeaways

- Platform-to-SDK map: ACI Cobra/pyaci, Catalyst Center catalystcentersdk, Splunk splunk-sdk, Secure FMC and Catalyst SD-WAN Manager via requests (or catalystwan).
- Auth handshakes differ per platform: APIC session cookie (LoginSession/CertSession), Catalyst Center env-var token with auto-refresh and 429 handling, FMC access+refresh tokens in response headers with DOMAIN_UUID in the URL, SD-WAN XSRF token on mutating calls.
- Troubleshoot by layer: 401 credentials, 403 role/RBAC, 429 rate limit (honor Retry-After), TLS errors fix the CA bundle (never verify=False), timeouts get explicit budgets.
- Paginate with the real parameters (limit/offset, count/offset) and read responses as the SDK structures them (.response envelope, typed objects, JSONResultsReader) — never assume dict shapes.

### Subtopic breakdown

#### Cisco ACI (APIC) — Cobra SDK & pyaci

ACI is automated through the APIC's REST API, and the exam's two Python surfaces are Cobra (Cisco's official low-level SDK) and pyaci (a lighter alternative binding, published on PyPI as cisco-pyaci). Cobra's objects mirror the ACI management information tree: tenants, bridge domains, VLAN pools, and contracts are modeled as MO classes such as fvTenant, fvBD, and fvVLAN, so a script builds an MO, sets its properties, and commits it with a ConfigRequest. Authentication is LoginSession password login (aaaLogin); the APIC replies with a session cookie (certificate deployments use CertSession instead), and every later request carries that cookie — an expired cookie fails with 401 until you log in again.
Troubleshooting follows the status-code layer map: 401 means missing or expired credentials/session (re-login), 403 means authenticated but the role lacks permission (fix the RBAC role — retrying won't help), and overload calls need explicit timeouts with bounded retries rather than letting requests hang. Large class queries can return more rows than a single response, so recognize pagination parameters and loop until exhausted instead of processing only the first page. Certificates are usually self-signed on the APIC, so point verify at a CA bundle rather than disabling TLS validation, and after any fix GET the created MO back to prove the change landed.
*Cobra — LoginSession password auth, config commit, stale-session recovery* (python)

```python
import os
import cobra.mit.session
import cobra.mit.access
import cobra.mit.request
from cobra.mit.request import ConfigRequest
from cobra.model.fv import BD

session = cobra.mit.session.LoginSession(
    'https://apic.acme.example', os.environ['APIC_USERNAME'], os.environ['APIC_PASSWORD'])
directory = cobra.mit.access.MoDirectory(session)
directory.login()  # password login -> APIC-cookie session (cert auth uses CertSession)

tenant = directory.lookupByDn('uni/tn-AcmeProd')
bd = BD(tenant, name='BD-Branch', vlanScope='static')
cr = ConfigRequest()
cr.addMo(bd)
directory.commit(cr)

# Troubleshooting stale sessions: an expired cookie fails with RestError httpCode 401.
try:
    bridge_domains = directory.lookupByClass('fvBD')
except cobra.mit.request.RestError as err:
    if err.httpCode != 401:
        raise
    session.refresh()  # re-validate the session, then retry the query
    bridge_domains = directory.lookupByClass('fvBD')
for mo in bridge_domains:
    print(mo.name)
```
<details>
<summary>Exam tip — the ACI row of the platform→SDK matrix</summary>

Scenario → Reasoning → Answer. A matrix item lists ACI alongside Catalyst Center, Splunk, and Secure FMC and asks which library automates each. Reasoning by auth mechanics: ACI's LoginSession/CertSession auth lives in Cobra (official SDK) or pyaci (PyPI package cisco-pyaci); Catalyst Center's env-var credentials plus auto token refresh live in catalystcentersdk; Splunk's job/event model lives in splunk-sdk; Secure FMC has no wrapper SDK and is automated with requests against its REST API.

Answer: ACI → Cobra SDK / pyaci — the single-choice answer whenever the item asks which library wraps the APIC API.

</details>

#### Catalyst Center — catalystcentersdk

catalystcentersdk is the community-developed Python library wrapping every Catalyst Center REST API as a hierarchical tree of native Python methods. It reads host and credential values from environment variables (CATALYST_CENTER_BASE_URL, CATALYST_CENTER_USERNAME, CATALYST_CENTER_PASSWORD, CATALYST_CENTER_VERSION), generates the access token from them, refreshes the token automatically when it becomes invalid, and handles rate-limit responses for you (wait-on-rate-limit is enabled by default). The verify parameter controls TLS certificate validation, and list-style APIs such as site.get_site() return pages — keep calling with the page parameters until the SDK reports no further pages before processing results.
Troubleshooting maps cleanly: missing environment variables raise an AccessTokenError when the connection object is created, SSL: CERTIFICATE_VERIFY_FAILED means the self-signed controller certificate needs a trusted CA bundle via CATALYST_CENTER_VERIFY, and intermittent 429s are retried by the SDK itself rather than by hand-written sleeps. The exam's correct fixes are always env-var credentials and SDK auto-handling — never hardcoded secrets, never manual sleeps, never verify=False — and after a fix you GET the created object back to prove the change actually landed instead of trusting a clean exit.
*catalystcentersdk — env-var credentials, auto token refresh, auto rate-limit handling* (python)

```python
import os
from catalystcentersdk import CatalystCenterAPI

# The SDK pulls host/credentials from environment variables automatically:
#   CATALYST_CENTER_BASE_URL, CATALYST_CENTER_USERNAME, CATALYST_CENTER_PASSWORD,
#   CATALYST_CENTER_VERSION, CATALYST_CENTER_VERIFY, CATALYST_CENTER_WAIT_ON_RATE_LIMIT
cc = CatalystCenterAPI()  # token generated from env creds; refreshed when invalid

# Responses are envelopes: .response holds the list, items are objects (not dicts).
offset, limit = 1, 500
while True:
    sites = cc.site.get_site(limit=limit, offset=offset).response
    for site in sites:
        print(site.name, site.id)
    if len(sites) < limit:
        break
    offset += limit

# Rate-limit (429) responses are handled by the SDK itself; missing env
# credentials raise an AccessTokenError -- both are documented behavior.
# With a self-signed controller cert, construct explicitly with
# CatalystCenterAPI(verify='/path/to/ca-bundle.pem') instead of verify=False.
```

#### Secure Firewall FMC — REST API driven with requests

Cisco Secure Firewall Management Center exposes REST APIs for firewall policy and object management under /api/fmc_platform (authentication, domains) and /api/fmc_config (objects, policies). There is no official Cisco Python SDK (Cisco examples use requests; third-party wrappers such as fmcapi exist) — scripts automate FMC with Python requests directly. Authentication posts to /api/fmc_platform/v1/auth/generatetoken with HTTP basic auth and returns two response headers: X-auth-access-token and X-auth-refresh-token. Every subsequent call must carry both headers, and the domain UUID from the auth response identifies the FMC domain you operate in. Because FMC commonly presents a self-signed certificate, scripts point verify at a CA bundle instead of disabling TLS, set explicit timeouts, and use bounded retries rather than letting calls hang.
*FMC — generatetoken access+refresh token pair, CA-bundle trust, timeouts* (python)

```python
import os
import requests

FMC = os.environ['FMC_HOST']
CA = os.environ['FMC_CA_BUNDLE']          # trust bundle; never verify=False
auth = requests.post(
    f'https://{FMC}/api/fmc_platform/v1/auth/generatetoken',
    auth=(os.environ['FMC_USER'], os.environ['FMC_PASSWORD']),
    verify=CA, timeout=15,
)  # 204: X-auth-access-token + X-auth-refresh-token + DOMAIN_UUID in response headers
auth.raise_for_status()
hdrs = {'X-auth-access-token': auth.headers['X-auth-access-token']}
domain_uuid = auth.headers['DOMAIN_UUID']
# Access rules live under a policy container, not directly under the domain:
#   /api/fmc_config/v1/domain/{uuid}/policy/accesspolicies/{container}/accessrules
# (look up the policy's container UUID first). Host objects are simpler:
hosts = requests.get(
    f'https://{FMC}/api/fmc_config/v1/domain/{domain_uuid}/object/hosts',
    headers=hdrs, verify=CA, timeout=15,
)
hosts.raise_for_status()   # 401 -> refresh/re-generate token; 403 -> role lacks permission
```
> **Warning:** A script that sends the wrong token header (or forgets the domain UUID in the URL path) fails even with valid credentials — the access token on every call, the refresh token only at the refreshtoken endpoint, and DOMAIN_UUID in the path are the FMC auth pattern the exam tests. And classify before fixing: 401 is credentials/session, 403 is RBAC, 429 is rate limiting.

#### Splunk — splunk-sdk (search jobs & paginated results)

splunk-sdk is Splunk's official Python SDK wrapping the Splunk platform REST API: splunklib.client exposes the Service object that logs in with username/password or a bearer token (client.connect with autologin=True), then submits searches, polls async jobs, and reads results or events. The session token is valid for roughly an hour and is refreshed on every call. Searches over large indexes run as jobs — submit with exec_mode='normal' (asynchronous), poll job.is_done() with a sleep between checks, then read events with job.results(count, offset): results are paginated, so loop through count/offset windows until exhausted instead of assuming one response holds everything.
Troubleshooting: 401 means bad credentials or an expired session key (re-login), timeouts come from over-aggressive polling or slow searches (set explicit timeouts and bounded retry), and pagination bugs show up as scripts that only process the first chunk — recognize the count/offset pattern and keep requesting windows until the SDK returns nothing. Logging in with a bearer token instead of username/password is the documented best practice because it avoids re-login when the session token expires mid-batch. Large result sets are the norm here — paging is part of the SDK's contract, not an optional optimization.
*splunk-sdk — login, async search job, paginated results loop* (python)

```python
import os
import time
import splunklib.client as client
import splunklib.results as results

service = client.connect(
    host=os.environ['SPLUNK_HOST'], port=8089,
    username=os.environ['SPLUNK_USER'], password=os.environ['SPLUNK_PASSWORD'],
    autologin=True,
)
job = service.jobs.create('search index=netops sourcetype=cisco:ios "BGP"', exec_mode='normal')
while not job.is_done():
    time.sleep(0.5)  # poll until the async ('normal' mode) job finishes
offset, count = 0, 500
while True:  # wrap results in JSONResultsReader and page with count/offset
    reader = results.JSONResultsReader(job.results(output_mode='json', count=count, offset=offset))
    batch = [row for row in reader if isinstance(row, dict)]
    if not batch:
        break
    for event in batch:
        print(event.get('_time'), event.get('_raw'))
    offset += count
```

#### Catalyst SD-WAN — SD-WAN Manager REST API

Catalyst SD-WAN (vSmart-orchestrated, managed by the SD-WAN Manager; the the vManage-era tooling is its ancestor) exposes REST APIs under /dataservice for devices, policies, and templates. Since release 20.18 clients authenticate with a generated API key/JWT token: create it under My profile → API token, then every call carries Authorization: Bearer <key>. POST /dataservice/client/token returns an XSRF token whose plain-string body rides on later calls as the X-XSRF-TOKEN header. Cisco's Catalyst WAN SDK (catalystwan on PyPI) wraps this pattern: ManagerSession extends requests.Session with authentication and a built-in request limiter that keeps concurrent requests down, avoiding HTTP 503/429 overload.
Troubleshooting: 401 means the API key was revoked or expired, 403 means the role lacks permission, and rejected POSTs usually mean the XSRF token header is missing or the key predates the 20.18 token flow. Verify the inventory read returns the full device list before declaring the script healthy. Network as Code (Domain 2 topic 2.9) drives the same infrastructure declaratively, and v1.2 added Catalyst SD-WAN (and Splunk) to this topic's target list — so expect at least one matrix or single-choice item naming them alongside ACI, Catalyst Center, Splunk, and Secure FMC.
*Catalyst WAN SDK — ManagerSession against /dataservice endpoints* (python)

```python
import os
from catalystwan.session import create_manager_session

# pip install catalystwan -- Cisco's Catalyst WAN SDK wraps the SD-WAN Manager
# REST API (/dataservice) with auth and a built-in request limiter.
# create_manager_session(username/password) performs form-based session login
# (j_security_check -> JSESSIONID cookie -> GET /dataservice/client/token ->
# X-XSRF-TOKEN) under the hood; raw scripts may instead use an API key or JWT.
with create_manager_session(
    url=os.environ['SDWAN_MANAGER'],       # Manager URL incl. https:// (cloud or on-prem)
    username=os.environ['SDWAN_USERNAME'],
    password=os.environ['SDWAN_PASSWORD'],
) as session:
    devices = session.api.devices.get()    # /dataservice/device inventory (typed objects)
    for device in devices:
        print(device.hostName, device.state)
```
> **Warning:** The broken-script scenario: a legacy script still uses username/password form-based session login against a 20.18+ Manager. The correct fix is the API key (Bearer) + XSRF token pair — not disabling TLS or hardcoding credentials.


### Hands-on lab task (Module 2 style)

> **Task — Harden a Cisco API script: env creds, token refresh, cert & rate-limit handling:** Acme's nightly script automates Catalyst Center and Secure FMC but hardcodes credentials and 'fixed' failures by disabling TLS verification. Modify it: credentials from environment variables, Catalyst Center SDK auto token-refresh/rate-limit handling, FMC calls carrying the full token pair with explicit timeouts and bounded Retry-After retries, and certificate trust via a CA bundle instead of verify=False.

```python
import os
import time
import requests
from catalystcentersdk import CatalystCenterAPI

FMC = os.environ['FMC_HOST']
CA = os.environ.get('FMC_CA_BUNDLE', True)  # trust bundle, never verify=False

def catalyst_center_sites():
    cc = CatalystCenterAPI()  # creds from env vars; SDK refreshes tokens + handles 429s
    return cc.site.get_site(limit=500, offset=1).response

def fmc_session():
    auth = requests.post(
        f'https://{FMC}/api/fmc_platform/v1/auth/generatetoken',
        auth=(os.environ['FMC_USER'], os.environ['FMC_PASSWORD']),
        verify=CA, timeout=15,
    )  # 204: access+refresh tokens and DOMAIN_UUID arrive as response headers
    auth.raise_for_status()
    hdrs = {'X-auth-access-token': auth.headers['X-auth-access-token']}
    return hdrs, auth.headers['DOMAIN_UUID']

def fmc_hosts(hdrs, domain_uuid):
    for attempt in range(3):
        resp = requests.get(
            f'https://{FMC}/api/fmc_config/v1/domain/{domain_uuid}/object/hosts',
            headers=hdrs, verify=CA, timeout=15,
        )
        if resp.status_code == 429:
            time.sleep(int(resp.headers.get('Retry-After', 5)) * (attempt + 1))
            continue
        resp.raise_for_status()
        return resp.json()
    raise RuntimeError('rate-limited after 3 attempts')

if __name__ == '__main__':
    sites = catalyst_center_sites()
    hdrs, domain_uuid = fmc_session()
    hosts = fmc_hosts(hdrs, domain_uuid)
    print(f'{len(sites)} sites, {len(hosts["items"])} host objects')
```

*Verification:* Export the credentials and CA bundle as environment variables, then run: python api_script.py — it completes with site + host counts, contains no hardcoded secrets (grep -n 'Secret' api_script.py returns nothing), never passes verify=False, and a second run after the token TTL expires still succeeds because the Catalyst Center SDK refreshed the token automatically.

### Practice questions (scenario-driven)

**D3-Q1.** *(Topic 3.1 · single-choice)* Which library wraps the Catalyst Center REST APIs and handles rate-limit/token refresh automatically?

- A. splunk-sdk
- B. catalystcentersdk
- C. Cobra SDK
- D. pyaci

<details>
<summary>Answer & explanation</summary>
**B.** catalystcentersdk wraps all Catalyst Center REST APIs, reads credentials from env vars, handles rate-limit responses automatically, and refreshes tokens when invalid. Cobra/pyaci are ACI; splunk-sdk is Splunk.
</details>

**D3-Q2.** *(Topic 3.1 · multiple-answer)* Which are valid troubleshooting steps for a failing Cisco API script? (Select all that apply)

- A. Hand-edit the device config to bypass the API
- B. Check whether the failure is auth vs rate-limit vs token expiry
- C. Verify credentials are read from env vars (not hardcoded)
- D. Rely on the SDK's automatic rate-limit/token handling where available

<details>
<summary>Answer & explanation</summary>
**B, C, D.** Troubleshoot by isolating the layer (auth/rate-limit/token), using env-var credentials, and leveraging SDK auto-handling. A is wrong — hand-editing bypasses the API and increases drift.
</details>

**D3-Q3.** *(Topic 3.1 · matrix)* Tick the correct SDK/library for each Cisco platform:

| Requirement | FMC REST API | splunk-sdk | Cobra/pyaci | catalystcentersdk |
|---|---|---|---|---|
| Splunk Enterprise |  |  |  |  |
| Cisco ACI (APIC) |  |  |  |  |
| Cisco Catalyst Center |  |  |  |  |
| Cisco Secure Firewall Management Center |  |  |  |  |

<details>
<summary>Answer & explanation</summary>
**Cisco ACI (APIC) → Cobra/pyaci; Cisco Catalyst Center → catalystcentersdk; Splunk Enterprise → splunk-sdk; Cisco Secure Firewall Management Center → FMC REST API.** ACI → Cobra/pyaci; Catalyst Center → catalystcentersdk; Splunk → splunk-sdk; Secure FMC → FMC REST API via requests.
</details>

**D3-Q17.** *(Topic 3.1 · single-choice)* Which SDK is used for Cisco ACI (APIC) automation?

- A. catalystcentersdk
- B. Cobra SDK / pyaci
- C. NAPALM
- D. splunk-sdk

<details>
<summary>Answer & explanation</summary>
**B.** Cobra SDK / pyaci are the Python tools for Cisco ACI (APIC) automation. catalystcentersdk is Catalyst Center; splunk-sdk is Splunk; NAPALM is an abstraction library.
</details>

> **Summary:** Map each platform to its SDK — Cobra/pyaci (ACI), catalystcentersdk (Catalyst Center), splunk-sdk (Splunk), requests (Secure FMC, Catalyst SD-WAN Manager) — and troubleshoot by status-code layer: 401 credentials, 403 RBAC, 429 rate limits, certificate trust, timeouts. Env-var credentials, SDK auto-handling, and CA-bundle trust are always correct; hand-editing and verify=False are trap answers.

---

## Topic 3.2 — Automate Cisco IOS XE configuration

Mental model: render the whole desired IOS XE configuration from the source of truth, create named foundations (VLANs, ACL entries) before referencing them, push through a connection layer, and verify every component with show commands. Netmiko/Scrapli only push; NAPALM adds diff, commit, and rollback.

This topic tests automating the configuration of a Cisco IOS XE device based on a provided architecture and configuration, driven by a source of truth rather than hand edits. The v1.2 syllabus enumerates seven components: 3.2.a interfaces, 3.2.b static routes, 3.2.c VLANs, 3.2.d access control lists, 3.2.e BGP peering, 3.2.f BGP and OSPF routing tables, and 3.2.g BGP and OSPF neighbors. You must be able to generate the right IOS XE CLI for each component, push it with a connection library (Netmiko/Scrapli) or commit it with diff/rollback semantics (NAPALM/Ansible), and verify the result with show commands.

*Why it matters:* It is the most hands-on Module 2 task family in Domain 3 — write the automation, fix it when it fails — and it also supplies Module 1 matrix items (requirement → component), single-choice items (which tool provides diff/commit/rollback), and drag-and-drop items (automation workflow order).

### Key concepts

- **3.2.a Interfaces** — Interface automation sets L2/L3 parameters per port: switchport mode trunk or access with allowed VLANs, ip address for routed ports, and no shutdown. Configured under 'interface GigabitEthernet0/N'; verified with 'show interfaces' and 'show running-config interface'. *(tool: IOS XE CLI)*
- **3.2.b Static routes** — 'ip route <prefix> <mask> <next-hop>' installs a manually administered route; automation renders these lines from the source of truth's topology data. Verified with 'show ip route static' and by confirming the prefix appears in the routing table. *(tool: IOS XE CLI)*
- **3.2.c VLANs** — 'vlan <id>' plus 'name <label>' creates the VLAN database entry. Ordering matters: the VLAN should be created and named before 'switchport access vlan <id>' or 'switchport trunk allowed vlan' can reference it — a classic automation failure and exam detail. *(tool: IOS XE CLI)*
- **3.2.d Access control lists** — 'ip access-list extended <name>' defines permit/deny entries; applying it requires 'ip access-group <name> {in|out}' under the interface. Automation generates the ACL body from a block-list requirement (e.g. deny ip 10.1.1.0/24 any) and binds it to the port. *(tool: IOS XE CLI)*
- **3.2.e BGP peering** — 'router bgp <local-ASN>' with 'neighbor <peer> remote-as <peer-ASN>' establishes the peering; optional update-source/ebgp-multihop tune it. The session reaches 'Established' state only when IP reachability, AS numbers, and authentication all match. *(tool: IOS XE CLI)*
- **3.2.f BGP and OSPF routing tables** — 'show ip bgp' prints the BGP table (prefixes, next hop, paths); 'show ip route' prints the actual forwarding table including static routes; 'show ip ospf database' prints the OSPF link-state database. Automation reads these to assert routes were installed and reachable.
- **3.2.g BGP and OSPF neighbors** — 'show ip bgp summary' shows each BGP peer with its ASN, state, and counted prefixes — a numeric State/PfxRcd value is the healthy (Established) state on IOS XE 17.x — the word 'Established' is legacy IOS output; 'show ip ospf neighbor' shows OSPF adjacencies with state 'Full'. These commands are the standard verification targets after pushing peering config.
- **NAPALM (diff / commit / rollback)** — NAPALM gives IOS devices a consistent API: load_merge_candidate() stages changes, compare_config() prints the diff, commit_config() applies them, and rollback() reverts. It is the tool that provides diff/commit/rollback — Netmiko merely opens the SSH session and has no commit semantics. *(tool: napalm)*
- **Netmiko / Scrapli connection libraries** — Netmiko and Scrapli are SSH connection libraries for network devices: they handle prompts, enable/config-terminal paging, and config push via send_config_set() or config_list(). They transport CLI commands but do not model desired-state or diffs themselves. *(tool: netmiko / scrapli)*

### Installation & setup — Netmiko

1. **Install Netmiko (pip)**

```bash
python3 -m pip install netmiko
```

*Official install method; installs paramiko, textfsm, and ntc-templates so use_textfsm=True works with no extra setup.*

2. **Verify**

```bash
python3 -c "import netmiko; print(netmiko.__version__)"
```

*Prints the installed version; ConnectHandler is the session entry point used by the scripts in this topic.*


### Installation & setup — NAPALM

1. **Install NAPALM (pip)**

```bash
python3 -m pip install napalm
```

*Official install method; provides the unified multi-vendor API with load_merge_candidate()/compare_config()/commit_config()/rollback() — the diff/commit/rollback answer for this domain.*

2. **Verify**

```bash
python3 -c "from napalm import get_network_driver; print('napalm OK')"
```

*get_network_driver('ios') is the driver factory used to open an IOS XE session.*


### Installation & setup — Scrapli

1. **Install Scrapli (pip)**

```bash
python3 -m pip install scrapli
```

*Official install method; a typed SSH library for network devices (drivers for IOS, IOS-XE, NX-OS, JunOS, IOS-XR, EOS out of the box).*

2. **Verify**

```bash
python3 -c "from scrapli.driver.core import IOSXEDriver; print('scrapli OK')"
```

*IOSXEDriver is the core driver for this topic's IOS XE fleet.*


### How it works: source of truth → candidate config → push → verify

The exam gives you an architecture (topology, addressing, VLAN plan, policy intent) and asks you to automate device configuration from it. The automation pipeline is: read desired state from a source of truth (NetBox/YANG model), render candidate config, validate/diff it, push or commit it, then verify with show commands. The seven lettered subtopics are the components your rendered config must contain.
**Lettering map — requirement → component → IOS XE CLI**

| Subtopic | Requirement example | IOS XE configuration | Verification & healthy state |
|---|---|---|---|
| 3.2.a Interfaces | Trunk a port to VLANs 10,20 | interface Gi0/2 → switchport trunk allowed vlan 10,20 / switchport mode trunk | show interfaces; show running-config interface Gi0/1 |
| 3.2.b Static routes | Reach a remote prefix | ip route 10.99.0.0 255.255.0.0 10.1.1.2 | show ip route static (prefix installed via the next-hop); show ip route <prefix> |
| 3.2.c VLANs | Create access VLAN for users | vlan 10 → name USERS | show vlan brief — expected name/status (VLAN must exist before port assignment) |
| 3.2.d ACLs | Block a specific subnet | ip access-list extended BLOCK_SUBNET → deny ip 10.1.1.0 0.0.0.255 any | show ip access-lists BLOCK_SUBNET (define before binding) + ACL bound on the interface |
| 3.2.e BGP peering | Peer with AS 65010 | router bgp 65000 → neighbor 10.1.1.2 remote-as 65010 | show ip bgp summary (neighbor present) |
| 3.2.f Routing tables | Assert routes installed | show ip bgp / show ip route / show ip ospf database | show ip bgp; show ip route; show ip ospf database (prefix/LSA installed in RIB/LSDB) |
| 3.2.g Neighbors | Assert adjacencies | show ip bgp summary (numeric State/PfxRcd = Established) / show ip ospf neighbor (Full) | show ip bgp summary → Established; show ip ospf neighbor → FULL adjacency |
- Netmiko/Scrapli: connection libraries — open SSH, enter config mode, push command lists.
- NAPALM: candidate config + diff + commit + rollback across vendors (the diff/commit/rollback answer).
- Ansible: network_cli/httpapi/netconf connections with modules that render and validate config.
- Device APIs: NETCONF/RESTCONF with YANG models drive the same config declaratively (Domain 2).

### Step-by-step workflow

1. Read the desired config/requirements from the source of truth (NetBox devices, VLAN plan, route table, ACL intent).
2. Render the candidate IOS XE config for every component (interfaces, static routes, VLANs, ACLs, BGP peering) respecting ordering dependencies.
3. Validate/dry-run: NAPALM compare_config() shows the diff — inspect it before committing.
4. Commit: NAPALM commit_config() (rollback available) or Netmiko send_config_set() in config mode.
5. Verify: show running-config sections, show ip bgp summary for Established peers, show ip route for installed prefixes.
Acme Corp stores the campus design in NetBox: VLAN plan, prefix assignments, and the edge-router peering list. The Module 2 task hands you that architecture and a failing script — your job is to fix rendering/ordering and prove the change landed.

### Code & configuration in practice

Netmiko config push covering every 3.2 component, then the matching IOS XE config and verification commands:
*Netmiko — push the full desired config (interfaces, VLANs, ACL, static route, BGP peering)* (python)

```python
import os
from netmiko import ConnectHandler

desired_config = [
    'vlan 10', ' name USERS',                      # 3.2.c VLANs first (named, active)
    'ip access-list extended BLOCK_SUBNET',        # 3.2.d ACL defined...
    ' deny ip 10.1.1.0 0.0.0.255 any',
    'interface GigabitEthernet0/1',                # 3.2.a interfaces
    ' switchport mode access',
    ' switchport access vlan 10',
    ' ip access-group BLOCK_SUBNET in',            # ...then bound (undefined ACL = permit-all)
    'interface GigabitEthernet0/2',
    ' switchport mode trunk',
    ' switchport trunk allowed vlan 10,20',
    'ip route 10.99.0.0 255.255.0.0 10.1.1.2',     # 3.2.b static route
    'router bgp 65000',                            # 3.2.e BGP peering
    ' neighbor 10.1.1.2 remote-as 65010',
]
device = {
    'device_type': 'cisco_ios', 'host': 'sw1.acme.example',
    'username': os.environ['LAB_USER'], 'password': os.environ['LAB_PASS'],
}
with ConnectHandler(**device) as net_connect:
    net_connect.enable()
    out = net_connect.send_config_set(desired_config)
    print(out)
    # 3.2.f / 3.2.g verification: IOS XE 17.x shows a prefix count (State/PfxRcd),
    # not the word 'Established', once the peer is up.
    bgp_summary = net_connect.send_command('show ip bgp summary')
    routing = net_connect.send_command('show ip route 10.99.0.0')
    print('10.1.1.2' in bgp_summary, '10.99.0.0/16' in routing)
```
*NAPALM — diff/commit/rollback semantics for the same change* (python)

```python
import os
from napalm import get_network_driver

# NOTE: for IOS XE the driver name is 'ios' (there is no 'iosxe' NAPALM driver).
drv = get_network_driver('ios')
dev = drv('sw1.acme.example', os.environ['LAB_USER'], os.environ['LAB_PASS'])
dev.open()
dev.load_merge_candidate(config=(
    'vlan 10\n name USERS\n'
    'ip access-list extended BLOCK_SUBNET\n deny ip 10.1.1.0 0.0.0.255 any\n'
))
print(dev.compare_config())   # diff — inspect before committing
dev.commit_config()
# Verify AFTER committing, and only then decide on rollback (never roll back blind):
facts = dev.get_facts()
print(facts['hostname'], facts['os_version'])
dev.close()
```
*IOS XE verification commands for 3.2.f (routing tables) and 3.2.g (neighbors)* (text)

```text
SW1#show ip bgp
BGP table version is 3, local router ID is 10.1.1.1
Status codes: s suppressed, d damped, h history, * valid, > best
   Network          Next Hop        Metric LocPrf Weight Path
*  10.1.1.0/24      0.0.0.0         0      32768     i
>  10.99.0.0/16     10.1.1.2        0              65010 i

SW1#show ip bgp summary
BGP router identifier 10.1.1.1, local AS number 65000
Neighbor  V   AS  MsgRcvd  MsgSent    TblVer  InQ OutQ Up/Down State/PfxRcd
10.1.1.2   4 65010     14       15         3    0    0 00:12:31            1
# IOS XE 17.x: an Established peer shows a prefix count in State/PfxRcd, not a word.

SW1#show ip ospf neighbor   # OSPF adjacency check (3.2.g)
Neighbor ID   Pri State      Dead Time   Address       Interface
10.2.2.2       0  FULL/      00:00:36    10.1.1.2      Gi0/2

SW1#show ip route static    # static route check (3.2.b)
S*  0.0.0.0/0 [254/0] via 10.1.1.1
S   10.99.0.0/16 [0/0] via 10.1.1.2
```

### Common pitfalls & troubleshooting

- Ordering: create the VLAN (with its name) before assigning ports to it, and define the ACL before applying ip access-group — reversed order fails silently: the VLAN is auto-created unnamed/inactive, and an undefined ACL permits all traffic.
- Config mode: send_config_set()/enable() must put the session into configuration mode; raw send_command() lines don't configure anything.
- Peering stuck in Idle: check IP reachability to the peer, matching remote-as, and (if configured) password/update-source before blaming the script.
- Missing routes: a static route absent from 'show ip route' usually means the next-hop isn't reachable or the prefix/mask was mis-rendered.
- Verification drift: re-run the show commands and diff against expected output — hand edits on the device will show up here.
> **Warning:** Never skip the diff step: committing without compare_config() (NAPALM) or without a dry-run review removes the safety net, and a mis-rendered ACL can lock you out. Also avoid 'Kubernetes deployment tasks' — they were removed from the exam in v1.2 and are not IOS XE automation components (see D3-Q18).

### Exam tips

- NAPALM is the answer for 'which tool provides diff/commit/rollback'; Netmiko/Scrapli only connect and push; argparse and splunk-sdk are distractors.
- Matrix items map requirements to components: new access VLAN → VLANs (3.2.c); block a subnet → ACLs (3.2.d); establish a BGP session → BGP peering (3.2.e); add a route to a remote prefix → static routes (3.2.b).
- Drag-and-drop order: source of truth → candidate config (diff) → validate → commit with rollback. Validation gates the commit.
- Multiple-answer items about components accept interfaces/static routes, VLANs/ACLs, and BGP peering/routing tables; reject Kubernetes tasks.
<details>
<summary>Worked example — matching requirements to lettered components</summary>

Scenario → Reasoning → Answer. Acme's requirement list says: create VLAN 10 for users, block subnet 10.1.1.0/24, peer with AS 65010, and reach prefix 10.99.0.0/16. Reasoning: each requirement names a config primitive — VLAN database entry → VLANs; permit/deny entries → ACLs; neighbor + remote-as → BGP peering; ip route line → static routes.

Answer: r1 → VLANs (3.2.c); r2 → ACLs (3.2.d); r3 → BGP peering (3.2.e); r4 → static routes (3.2.b) — exactly the D3-Q5 matrix.

</details>

### Key takeaways

- All seven components render from the source of truth in dependency order: VLANs and ACL entries exist (named) before ports reference or bind them.
- Ordering failures are silent, not rejections: access ports auto-create unnamed VLANs, trunk allowed-lists accept inactive ids, and an undefined ACL permits ALL traffic until defined.
- Netmiko/Scrapli push CLI in order with no rollback; NAPALM (driver name 'ios' for IOS XE) provides load/compare/commit — verify after committing before any rollback.
- On IOS XE 17.x an Established BGP peer shows a numeric State/PfxRcd (not the word Established); healthy means numeric BGP state plus OSPF FULL, and the RIB holds only the best route.

### Subtopic breakdown

#### 3.2.a — Interfaces

Interface automation sets the L2/L3 parameters of each port from the source of truth: switchport mode access with a single access VLAN for user ports, switchport mode trunk with allowed VLAN lists for uplinks, ip address plus no shutdown for routed ports. Everything is configured under interface <name> (for example GigabitEthernet0/N) and verified with show interfaces and show running-config interface. Ordering matters: switchport access vlan and trunk allowed vlan reference the VLAN database, so the VLAN entries (3.2.c) must exist first — a reversed order fails silently: access ports auto-create the VLAN unnamed and trunk allowed-lists accept inactive ids, so ports end up in the wrong VLAN state unless you verify with show vlan brief.
*IOS XE interface configuration + verification (3.2.a)* (text)

```text
# 3.2.a -- interface configuration rendered from the source of truth
SW1(config)#interface GigabitEthernet0/1
SW1(config-if)#switchport mode access
SW1(config-if)#switchport access vlan 10
SW1(config-if)#no shutdown
SW1(config)#interface GigabitEthernet0/2
SW1(config-if)#switchport trunk allowed vlan 10,20
SW1(config-if)#switchport mode trunk
SW1(config)#interface GigabitEthernet0/3
SW1(config-if)#ip address 10.1.1.1 255.255.255.0
SW1(config-if)#no shutdown
SW1#show interfaces GigabitEthernet0/2
SW1#show running-config interface GigabitEthernet0/2
```
> **Warning:** If the trunk references a VLAN that was never created, the trunk allowed-list accepts the id (it is only a filter) and access ports auto-create the VLAN unnamed — the port silently ends up with the wrong VLAN name/status, so always create VLANs (3.2.c) first and verify with show vlan brief — always create VLANs (3.2.c) before assigning ports, and verify with show vlan brief plus show interfaces.

#### 3.2.b — Static routes

'ip route <prefix> <mask> <next-hop>' installs a manually administered route; automation renders these lines from the topology data in the source of truth rather than hand-editing each device. Verification is two-sided: show ip route static lists the administered entries, and show ip route <prefix> proves the specific route actually landed in the forwarding table. A static route missing from the routing table usually means the next-hop isn't reachable or the prefix/mask was mis-rendered — both classic automation failures the Module 2 tasks ask you to diagnose.
*IOS XE static routes + verification (3.2.b)* (text)

```text
# 3.2.b -- static routes rendered from the topology source of truth
SW1(config)#ip route 10.99.0.0 255.255.0.0 10.1.1.2
SW1(config)#ip route 172.16.0.0 255.240.0.0 10.1.1.2
SW1#show ip route static
S   10.99.0.0/16 [0/0] via 10.1.1.2
S   172.16.0.0/12 [0/0] via 10.1.1.2
SW1#show ip route 10.99.0.0
Routing entry for 10.99.0.0/16
  Known via "static", distance 0, metric 0
  Routing Descriptor Blocks:
  * 10.1.1.2, from 10.1.1.2
```

#### 3.2.c — VLANs

'vlan <id>' plus 'name <label>' creates the VLAN database entry that ports later reference. The ordering dependency is the exam detail: the VLAN should be created and named before 'switchport access vlan <id>' or 'switchport trunk allowed vlan' can reference it, so automation renders VLAN database lines ahead of interface lines. Verification is show vlan brief — the entry must show the expected name and status before port assignment runs; a script that assigns ports first auto-creates the VLAN unnamed (access) or references an inactive VLAN (trunk), silently leaving ports wrongly assigned.
*IOS XE VLAN database entries — created BEFORE ports reference them (3.2.c)* (text)

```text
# 3.2.c -- VLAN database entries (create BEFORE ports reference them)
SW1(config)#vlan 10
SW1(config-vlan)#name USERS
SW1(config-vlan)#exit
SW1(config)#vlan 20
SW1(config-vlan)#name VOICE
SW1(config-vlan)#exit
SW1#show vlan brief
VLAN Name                             Status    Ports
---- -------------------------------- --------- -------------------------------
10  USERS                             active    Gi0/1
20  VOICE                             active
```
> **Warning:** Assigning a port to a nonexistent VLAN is the classic ordering failure: switchport access vlan auto-creates the VLAN (unnamed) instead of rejecting it, and the script continues — name/status are wrong until you create and verify the VLAN first. Verify with 'show vlan brief' first, then assign ports — and remember this ordering appears in the exam's drag-and-drop workflow items.

#### 3.2.d — Access control lists

'ip access-list extended <name>' defines the permit/deny entries of an extended ACL; applying it requires 'ip access-group <name> {in|out}' under the interface. Automation generates the ACL body from the policy requirement (for example deny ip 10.1.1.0/24 any for a block-list requirement) and binds it to the port. As with VLANs, definition precedes binding — binding an undefined ACL permits ALL traffic until the entries exist. Verification is show ip access-lists (which shows the sequence-numbered entries) and show running-config. Remember the implicit deny at the end of every ACL: without an explicit permit entry, everything else is dropped.
*IOS XE extended ACL definition, then binding to the interface (3.2.d)* (text)

```text
# 3.2.d -- extended ACL definition, then binding to the interface
SW1(config)#ip access-list extended BLOCK_SUBNET
SW1(config-ext-acl)#deny ip 10.1.1.0 0.0.0.255 any
SW1(config-ext-acl)#permit ip any any
SW1(config-ext-acl)#exit
SW1(config)#interface GigabitEthernet0/1
SW1(config-if)#ip access-group BLOCK_SUBNET in
SW1#show ip access-lists BLOCK_SUBNET
Extended IP access list BLOCK_SUBNET
    10 deny ip 10.1.1.0 0.0.0.255 any
    20 permit ip any any
```
> **Warning:** Never skip the diff step when committing ACLs: a mis-rendered ACL bound 'in' can lock you out of the device. Define before applying, review the rendered entries, and verify with show ip access-lists.

#### 3.2.e — BGP peering

'router bgp <local-ASN>' with 'neighbor <peer> remote-as <peer-ASN>' establishes the peering; optional lines tune it — bgp router-id pins the identifier, update-source Loopback0 peers over a stable source, and ebgp-multihop allows sessions across intermediate hops. The session reaches Established state only when IP reachability to the peer, the AS numbers on both sides, and (if configured) authentication all match. Automation renders these lines from the peering list in the source of truth; verification is show ip bgp summary, where the neighbor's State/PfxRcd column must show a numeric prefix count.
*IOS XE BGP peering configuration + state verification (3.2.e)* (text)

```text
# 3.2.e -- BGP peering configuration
R1(config)#router bgp 65000
R1(config-router)#bgp router-id 10.1.1.1
R1(config-router)#neighbor 10.1.1.2 remote-as 65010
R1(config-router)#neighbor 10.1.1.2 update-source Loopback0
R1(config-router)#neighbor 10.1.1.2 ebgp-multihop 2
R1(config-router)#exit
R1#show ip bgp summary
BGP router identifier 10.1.1.1, local AS number 65000
Neighbor  V   AS  MsgRcvd  MsgSent    TblVer  InQ OutQ Up/Down State/PfxRcd
10.1.1.2   4 65010     14       15         3    0    0 00:12:31            1
```

#### 3.2.f — BGP and OSPF routing tables

Verification reads three table views: 'show ip bgp' prints the BGP table with prefixes, next hops, paths, and status codes (* valid, > best); 'show ip route' prints the actual forwarding table including static routes and BGP-learned routes with their administrative distances; 'show ip ospf database' prints the OSPF link-state database (router and network LSAs per area). Automation asserts routes were installed and reachable by parsing these outputs — a prefix absent from show ip route means the route never landed, and the static-vs-BGP entries here show how the same prefix can appear under both protocols with different AD values.
*IOS XE routing-table verification commands (3.2.f)* (text)

```text
# 3.2.f -- routing-table verification commands
R1#show ip bgp
BGP table version is 3, local router ID is 10.1.1.1
Status codes: s suppressed, d damped, h history, * valid, > best
   Network          Next Hop        Metric LocPrf Weight Path
*  10.1.1.0/24      0.0.0.0         0      32768     i
>  10.99.0.0/16     10.1.1.2        0              65010 i

R1#show ip route
Gateway of last resort is not set
S    10.99.0.0/16 [0/0] via 10.1.1.2   # static (AD 0) wins the RIB; the BGP path is in the BGP table, not a second forwarding entry

R1#show ip ospf database
 OSPF Router with ID (10.1.1.1)
                Router Link States (Area 0)
Link ID         ADV Router      Age  Seq#       Checksum Link count
10.1.1.1        10.1.1.1        34   0x80000002 0x002b11 2
```

#### 3.2.g — BGP and OSPF neighbors

'show ip bgp summary' shows each BGP peer with its ASN, message counts, and state — a numeric State/PfxRcd value is the healthy (Established) state on IOS XE 17.x — the word 'Established' is legacy IOS output and the standard assertion target after pushing peering config. 'show ip ospf neighbor' shows OSPF adjacencies with their state — 'FULL' on a point-to-point link means the adjacency completed (on broadcast media a neighbor DROTHER-to-DROTHER pairs stay 2-WAY permanently on broadcast media (healthy — only DR/BDR adjacencies go FULL)). These two commands are the neighbor-verification half of the automation workflow: push peering config, then assert Established/Full rather than trusting that the commands were accepted.
*IOS XE neighbor/adjacency verification (3.2.g)* (text)

```text
# 3.2.g -- neighbor/adjacency verification
R1#show ip bgp summary
BGP router identifier 10.1.1.1, local AS number 65000
Neighbor  V   AS  MsgRcvd  MsgSent    TblVer  InQ OutQ Up/Down State/PfxRcd
10.1.1.2   4 65010     14       15         3    0    0 00:12:31            1

R1#show ip ospf neighbor
Neighbor ID   Pri State      Dead Time   Address       Interface
10.2.2.2      0  FULL/      00:00:36    10.1.1.2      Gi0/2
R2#show ip ospf neighbor
Neighbor ID   Pri State      Dead Time   Address       Interface
10.1.1.1      0  FULL/      00:00:34    10.1.1.1      Gi0/2
```
<details>
<summary>Exam tip — healthy-state assertions</summary>

Scenario → Reasoning → Answer. A Module 2 task asks which verification confirms the peering config worked. Reasoning: the state column of show ip bgp summary must read Established (not Idle/Active) and show ip ospf neighbor must read FULL — those are the documented healthy states the syllabus names in 3.2.g.

Answer: assert a numeric State/PfxRcd in show ip bgp summary and 'FULL' in show ip ospf neighbor; table output (show ip bgp / show ip route) is 3.2.f, not neighbor health.

</details>


### Hands-on lab task (Module 2 style)

> **Task — Push VLAN + ACL + static route + BGP peering to an IOS XE switch and verify:** Acme's NetBox-driven script failed because it assigned ports to VLAN 10 before creating the VLAN and never defined the ACL it referenced. Modify the script so the candidate config creates VLAN 10 (name USERS), defines extended ACL BLOCK_SUBNET denying 10.1.1.0/24, configures Gi0/1 as an access port in VLAN 10 and Gi0/2 as a trunk allowed for VLANs 10,20, installs static route 10.99.0.0/16 via 10.1.1.2, and peers with AS 65010 at 10.1.1.2 — then verify each component.

```python
import os
from netmiko import ConnectHandler

config = [
    'vlan 10', ' name USERS',                       # create VLAN first (3.2.c)
    'ip access-list extended BLOCK_SUBNET',         # define ACL before applying (3.2.d)
    ' deny ip 10.1.1.0 0.0.0.255 any',
    'interface GigabitEthernet0/1',                 # 3.2.a interfaces
    ' switchport mode access', ' switchport access vlan 10',
    'interface GigabitEthernet0/2',
    ' switchport mode trunk',
    ' switchport trunk allowed vlan 10,20',
    'ip route 10.99.0.0 255.255.0.0 10.1.1.2',      # 3.2.b static route
    'router bgp 65000',                             # 3.2.e peering
    ' neighbor 10.1.1.2 remote-as 65010',
]
with ConnectHandler(device_type='cisco_ios', host='sw1.acme.example',
                    username=os.environ['LAB_USER'], password=os.environ['LAB_PASS']) as nc:
    nc.enable()
    nc.send_config_set(config)
    run = nc.send_command('show running-config')
    bgp = nc.send_command('show ip bgp summary')
    route = nc.send_command('show ip route 10.99.0.0')
assert 'vlan 10' in run and 'name USERS' in run
assert 'BLOCK_SUBNET' in run and 'deny ip 10.1.1.0' in run
assert 'switchport access vlan 10' in run and 'switchport mode trunk' in run
assert 'S   10.99.0.0/16' in route
assert '10.1.1.2' in bgp
```

*Verification:* Run the script, then on the device confirm: 'show running-config | section vlan' shows VLAN 10 named USERS; 'show ip access-lists BLOCK_SUBNET' shows the deny entry; 'show ip route static' lists 10.99.0.0/16 via 10.1.1.2; 'show ip bgp summary' shows neighbor 10.1.1.2 (AS 65010) with a numeric State/PfxRcd (Established); 'show interfaces Gi0/2' reports trunk/allowed VLANs 10,20.

### Practice questions (scenario-driven)

**D3-Q4.** *(Topic 3.2 · single-choice)* Which tool provides diff/commit/rollback for IOS XE config changes?

- A. splunk-sdk
- B. NAPALM
- C. Netmiko
- D. argparse

<details>
<summary>Answer & explanation</summary>
**B.** NAPALM provides a common API with diff/commit/rollback across vendors (including IOS). Netmiko is a connection library (no commit semantics); argparse is CLI parsing; splunk-sdk is Splunk.
</details>

**D3-Q5.** *(Topic 3.2 · matrix)* Tick the correct IOS XE component for each requirement:

| Requirement | Interfaces | ACLs | VLANs | Static routes | BGP peering |
|---|---|---|---|---|---|
| Establish a BGP session with a peer |  |  |  |  |  |
| Block a specific subnet |  |  |  |  |  |
| Add a route to a remote prefix |  |  |  |  |  |
| Create a new access VLAN |  |  |  |  |  |

<details>
<summary>Answer & explanation</summary>
**Create a new access VLAN → VLANs; Block a specific subnet → ACLs; Establish a BGP session with a peer → BGP peering; Add a route to a remote prefix → Static routes.** New access VLAN → VLANs (3.2.c); block subnet → ACLs (3.2.d); BGP session → BGP peering (3.2.e); route to prefix → static routes (3.2.b).
</details>

**D3-Q6.** *(Topic 3.2 · drag-and-drop)* Arrange the IOS XE automation workflow in correct order:

```
[ ] Read desired config from source of truth (NetBox/YANG)
[ ] Generate candidate config (diff)
[ ] Validate (lint/dry-run)
[ ] Commit with rollback available
```

<details>
<summary>Answer & explanation</summary>
**Read desired config from source of truth (NetBox/YANG) → Generate candidate config (diff) → Validate (lint/dry-run) → Commit with rollback available.** Correct order: read config from source of truth → generate candidate config (diff) → validate → commit with rollback. Validation gates the commit.
</details>

**D3-Q18.** *(Topic 3.2 · multiple-answer)* Which are valid IOS XE automation components (3.2.a–g)? (Select all that apply)

- A. BGP peering and routing tables
- B. Kubernetes deployment tasks
- C. VLANs and access control lists
- D. Interfaces and static routes

<details>
<summary>Answer & explanation</summary>
**A, C, D.** IOS XE components (3.2.a–g): interfaces/static routes, VLANs/ACLs, BGP peering/routing tables. B is wrong — Kubernetes deployment tasks were removed in v1.2.
</details>

**D3-Q23.** *(Topic 3.2 · single-choice)* On IOS XE 17.x, show ip bgp summary shows peer 10.1.1.2 with State/PfxRcd = 3, and show ip ospf neighbor shows FULL. What is true?

- A. BGP is up but OSPF cannot be Full without a DR election first
- B. Both protocols are down; the numeric column is an error counter
- C. BGP is Established (a prefix count is shown instead of the legacy word) and the OSPF adjacency is Full
- D. BGP is still Idle because the word "Established" does not appear

<details>
<summary>Answer & explanation</summary>
**C.** IOS XE 17.x prints no "Established" word in show ip bgp summary — an Established peer shows a numeric State/PfxRcd (prefixes received, here 3). FULL is the healthy OSPF adjacency state. Assertions must check the numeric field, not the legacy word.
</details>

> **Summary:** Automate IOS XE from a source of truth across all seven components — interfaces, static routes, VLANs, ACLs, BGP peering, routing tables, neighbors — respecting ordering dependencies (VLAN/ACL before references). Netmiko/Scrapli push CLI; NAPALM adds diff/commit/rollback; verify with show ip bgp summary (numeric State/PfxRcd = Established), show ip ospf neighbor (Full), show ip route, and show ip bgp.

---

## Topic 3.3 — Modify & troubleshoot an automated test using pyATS

Mental model: pyATS verifies a network in three stages — the testbed file describes devices and credentials, Genie turns CLI output into structured dictionaries and models, and AEtest asserts health from that structured state. When a job fails, isolate which stage broke before changing code.

pyATS is Cisco's test-automation framework and this topic tests modifying and troubleshooting an automated test built with it. Three lettered subtopics: 3.3.a create a testbed file for connecting to Cisco IOS, IOS XE, or NX-OS devices; 3.3.b gather current configuration and operational state using the Genie parser and models included with pyATS; 3.3.c develop and execute test jobs and scripts using AEtest to verify network health. The workflow is testbed file → connect → parse/learn → AEtest job → execute.

*Why it matters:* pyATS supplies the 'verify network health' half of Acme's scenario and is referenced by Domain 1 topic 1.1 (pyATS as a solution candidate). Module 1 asks component-identification and fact items; Module 2 hands you a broken testbed or job to repair.

### Key concepts

- **Testbed file (3.3.a)** — A YAML file describing devices, credentials, OS, and connections: a top-level testbed name, a credentials block (defaults with %ENV{...} credential markup reads credentials from environment variables), and a devices block where each device declares its os (ios, iosxe, or nxos) plus connection details. It is the single description pyATS needs to connect to the topology. *(tool: YAML)*
- **Genie parsers (3.3.b)** — Genie is the library that converts unstructured CLI output into structured data. device.parse('show version') runs the command and returns a dictionary keyed by the parsed fields — this is the component that answers 'which pyATS piece converts CLI output into structured data'. *(tool: genie)*
- **Genie models & learn** — Beyond single-command parsing, Genie models (ops libraries) learn operational state — ARP, interfaces, BGP — by issuing the underlying show commands and assembling structured objects. Use them to gather current configuration and operational state rather than hand-parsing raw text. *(tool: genie)*
- **AEtest (3.3.c)** — AEtest is pyATS's test framework: you define a Testcase with setup/test methods, register steps, and run jobs. It is the component used to develop and execute test jobs and scripts that verify network health. *(tool: pyats.aetest)*
- **pyats.topology loader & Device API** — loader.load('testbed.yml') builds the topology object; testbed.devices['sw1'] yields a Device whose connect(), execute(), parse(), configure(), and learn() methods wrap CLI access. Job scripts reference devices by the same names used in the testbed. *(tool: pyats)*
- **Supported OS types** — The testbed os field accepts Cisco IOS (ios), IOS XE (iosxe), and NX-OS (nxos) among others; Genie then selects the right parser set for that platform. A wrong os value breaks parsing before any command even runs.
- **Testbed → job → execution workflow** — Development runs in three stages: describe the topology in the testbed file (3.3.a), gather state with Genie parse/learn (3.3.b), then package assertions into AEtest jobs and execute them with the pyats run command (3.3.c). Troubleshooting means finding which stage broke.
- **Parser schema (how to discover Genie keys)** — Genie parsers return nested dicts whose keys are the parser schema. Before writing assertions, print one parsed dict (print(device.parse(...))) and read the actual keys - e.g. show version nests as version['version']['version'], and show ip bgp summary nests under vrf.default.neighbor.<ip>.address_family. Never guess a key path.

### Installation & setup — pyATS + Genie

1. **Create and activate a virtual environment**

```bash
python3 -m venv pyatsenv && source pyatsenv/bin/activate
```

*Cisco's pyATS docs recommend developing and running pyATS inside a virtual environment; check python3 --version against the supported Python versions first.*

2. **Install pyATS with the Genie library**

```bash
python3 -m pip install pyats[library]
```

*Official install options: 'pip install pyats' is the core framework only; 'pyats[library]' adds the Genie parsers/models this topic needs (recommended); pyats[robot] adds Robot Framework support; pyats[full] installs everything.*

3. **Export credentials for %ENV{...} credential markup**

```bash
export PYATS_USERNAME=admin
export PYATS_PASSWORD=Secret123
```

*Testbed credentials blocks with %ENV{...} credential markup read these environment variables at connect().*

4. **Verify**

```bash
pyats version check
```

*The official verification command from Cisco's pyATS documentation.*


### How it works: the pyATS stack

Three components compose into one pipeline: the testbed file describes devices in YAML; the loader connects to them over CLI/SSH; Genie turns CLI output into structured data; AEtest packages checks into jobs you execute. pyATS connects via CLI/SSH (or APIs) — it is not SNMP-only.
**Component → task (the matrix item type in D3-Q9)**

| Task | Component | Subtopic |
|---|---|---|
| Describe devices/credentials/OS in YAML | Testbed file | 3.3.a |
| Convert CLI output into structured data | Genie (parser & models) | 3.3.b |
| Develop/execute test jobs to verify health | AEtest | 3.3.c |
| Load the testbed and connect to devices | pyats.topology loader | — |
| Package assertions into runnable tests | AEtest Testcase | 3.3.c |
- parse(): run a show command and return its parsed dictionary — the workhorse for operational state.
- execute(): run a command and return raw text — use when no Genie parser exists.
- configure()/learn(): push config and learn model state respectively.
- Jobs are plain Python files run with 'pyats run job' against a testbed.

### Step-by-step workflow: testbed → job → execution

1. Create the testbed file (3.3.a): name the testbed, set credentials (%ENV{...} markup pulls env vars), declare each device's os and connection.
2. Load and connect: loader.load() the YAML, grab devices by name, connect each over SSH.
3. Gather state (3.3.b): parse show commands (show version, show ip bgp summary, show interfaces) into dictionaries with Genie.
4. Develop the job (3.3.c): define an AEtest Testcase with setup/test methods asserting health criteria.
5. Execute: 'pyats run job <jobfile> --testbed <testbed.yml>' and read pass/fail results per step.
Acme Corp uses pyATS as the pre-deploy gate: every config change must pass a health job before promotion. When the job fails, the exam scenario asks which stage — testbed, connection, parsing, or assertion — is at fault.

### Code & configuration in practice

*3.3.a — testbed.yml anatomy for IOS / IOS XE / NX-OS devices* (yaml)

```yaml
# testbed.yml -- 3.3.a: describe the topology pyATS connects to
testbed:
  name: acme-campus
  credentials:               # %ENV{...} markup substitutes env vars at load time
    default:
      username: "%ENV{PYATS_USERNAME}"
      password: "%ENV{PYATS_PASSWORD}"
    enable:
      password: "%ENV{PYATS_ENABLE_PASSWORD}"

devices:
  sw1:
    os: iosxe          # ios | iosxe | nxos -- selects the Genie parser set
    type: switch
    connections:
      cli:
        protocol: ssh
        ip: 10.0.1.1   # REQUIRED: UniCon has nowhere to connect without it
        port: 22
  rtr1:
    os: nxos
    type: router
    connections:
      cli:
        protocol: ssh
        ip: 10.0.2.1
        port: 22
```
*3.3.b — connect, parse show commands with Genie into structured data* (python)

```python
from pyats.topology import loader

testbed = loader.load('testbed.yml')
device = testbed.devices['sw1']
device.connect(via='cli')

version = device.parse('show version')       # Genie: CLI -> structured dict
print(version['version']['version'])          # nested: {'version': {'version': '17.12.3', ...}}

bgp = device.parse('show ip bgp summary')
# Genie schema: vrf -> default -> neighbor -> address_family -> ipv4 unicast ->
# state_pfxrcd (a NUMBER once Established; there is no 'peers'/'state' key)
for ip, info in bgp['vrf']['default']['neighbor'].items():
    state_pfxrcd = info['address_family']['ipv4 unicast']['state_pfxrcd']
    assert state_pfxrcd.isdigit(), f'{ip} not Established (state_pfxrcd={state_pfxrcd})'

model = device.learn('bgp')  # 3.3.b: vendor-normalized model built from parsers
raw = device.execute('show running-config')  # raw text when no parser fits
device.disconnect()
```
*3.3.c — AEtest job verifying network health* (python)

```python
from pyats import aetest

class NetworkHealth(aetest.Testcase):
    """Verify IOS XE health: reachable, version parsed, BGP established."""

    @aetest.setup
    def setup(self, testbed):
        self.sw1 = testbed.devices['sw1']
        self.sw1.connect(via='cli')

    @aetest.test
    def version_parsed(self):
        parsed = self.sw1.parse('show version')
        assert parsed['version']['version'], 'Genie could not parse show version'

    @aetest.test
    def bgp_established(self):
        peers = self.sw1.parse('show ip bgp summary')['vrf']['default']['neighbor']
        for ip, info in peers.items():
            state = info['address_family']['ipv4 unicast']['state_pfxrcd']
            assert state.isdigit(), f'{ip} not Established (state_pfxrcd={state})'

    @aetest.cleanup
    def cleanup(self):
        self.sw1.disconnect()
```
*Execute the job against the testbed* (bash)

```bash
export PYATS_USERNAME=admin PYATS_PASSWORD='<from vault>' PYATS_ENABLE_PASSWORD='<from vault>'
# the %ENV{...} markup in testbed.yml substitutes these at load time
pyats run job health_job.py --testbed testbed.yml
```

### Common pitfalls & troubleshooting

- Wrong os value (e.g. 'cisco_ios_xe' instead of 'iosxe') breaks Genie parser selection before connection.
- Device-name mismatch: jobs reference testbed.devices['sw1'] — a typo in either file raises a KeyError at load time.
- Credentials not exported: with %ENV{...} credential markup, missing environment variables cause auth failures at connect().
- 'Command not supported' / parse failure: the show command has no Genie parser for that platform — fall back to device.execute() and assert on raw text.
- Stale connections: re-connect after topology changes instead of reusing a dead session.
> **Warning:** Do not hand-parse CLI output with regexes when Genie already has a parser — that is the wrong layer and brittle across releases. And never claim pyATS is SNMP-only: it connects via CLI/SSH (or APIs). The correct facts are: testbed = YAML device description, Genie = CLI→structured data, AEtest = test jobs/scripts (D3-Q8).

### Exam tips

- Genie is the single answer for 'converts unstructured CLI output into structured data' — AEtest structures tests, the testbed describes devices, NAPALM is not pyATS.
- Matrix reasoning: describe devices in YAML → testbed file; convert CLI → Genie; develop/execute jobs → AEtest.
- Remember the workflow order testbed → job → execution when troubleshooting items ask which stage failed.
- os values are ios / iosxe / nxos — expect a detail item on which platforms the testbed supports.
<details>
<summary>Worked example — Acme's health job fails after a software upgrade</summary>

Scenario → Reasoning → Answer. Acme's AEtest job passed yesterday but now fails at the version step with 'Genie could not parse show version'. Reasoning: the testbed, connection, and job structure are unchanged — only the device OS was upgraded. Genie parser support follows the platform's os field and the parser set for that release; a parse failure at one step isolates the problem to the Genie layer (3.3.b), not the testbed (3.3.a) or job wiring (3.3.c).

Answer: fix the Genie layer — confirm the device's os in the testbed matches the upgraded platform and that Genie supports the new release's parsers, or fall back to device.execute() with raw-text assertions.

</details>

### Key takeaways

- Three stages, isolated in order: testbed file (devices with os + connections.cli.ip, %ENV{} credentials) → connect → Genie parse/learn → AEtest assertions.
- Genie schemas are nested and must be read, not guessed: show version is version['version']['version']; BGP summary is vrf.default.neighbor.<ip>.address_family values (the AF key is '' for plain show ip bgp summary and 'ipv4 unicast' only when the output carries an AF header — iterate .values()); numeric state_pfxrcd = Established.
- parse() runs one command's parser, learn() builds vendor-normalized models, execute() returns raw text when no parser fits; the device os value selects the parser set.
- AEtest structure is @aetest.setup/test/cleanup on a Testcase with testbed injected, run as pyats run job <file> --testbed <yml>.

### Subtopic breakdown

#### 3.3.a — Create a testbed file for connecting to Cisco IOS, IOS XE, or NX-OS devices

The testbed file is the single YAML description pyATS needs to connect to the topology: a top-level testbed name, a credentials block whose defaults use %ENV{...} credential markup to pull credentials from environment variables, and a devices block where each device declares its os — ios, iosxe, or nxos — plus connection details (cli protocol ssh and port). Jobs and scripts reference devices by the same names used in the testbed; a typo in either file raises a KeyError at load time. The os value matters beyond connection: Genie selects its parser set from it, so a wrong os (for example 'cisco_ios_xe' instead of 'iosxe') breaks parsing before any command even runs.
*testbed.yml — devices for all three supported Cisco OS types (3.3.a)* (yaml)

```yaml
# testbed.yml -- 3.3.a: describe the topology pyATS connects to
testbed:
  name: acme-campus
  credentials:               # %ENV{...} markup substitutes env vars at load time
    default:
      username: "%ENV{PYATS_USERNAME}"
      password: "%ENV{PYATS_PASSWORD}"
    enable:
      password: "%ENV{PYATS_ENABLE_PASSWORD}"

devices:
  sw1:
    os: iosxe          # ios | iosxe | nxos -- selects the Genie parser set
    type: switch
    connections:
      cli:
        protocol: ssh
        ip: 10.0.1.1   # REQUIRED: UniCon has nowhere to connect without it
        port: 22
  rtr1:
    os: nxos
    type: router
    connections:
      cli:
        protocol: ssh
        ip: 10.0.2.1
        port: 22
  n9k1:
    os: nxos           # Cisco NX-OS (same shape as rtr1 above)
    type: switch
    connections:
      cli:
        protocol: ssh
        ip: 10.0.3.1
        port: 22
```
> **Warning:** With %ENV{...} credential markup, missing exported credentials (PYATS_USERNAME/PYATS_PASSWORD) cause auth failures at connect() — export them before running any job. And keep device names in testbed.yml and jobs identical: KeyError at load time is the symptom of a mismatch.

#### 3.3.b — Gather current configuration and operational state from devices using the Genie parser and models included with pyATS

Genie is the library that converts unstructured CLI output into structured data — the single answer for 'which pyATS piece converts CLI output into structured data'. device.parse('show version') runs the command and returns a dictionary keyed by the parsed fields; parse() works the same way for interfaces and BGP summaries. Beyond single-command parsing, Genie models (ops libraries) learn operational state — ARP, interfaces, BGP — by issuing the underlying show commands and assembling structured objects. Use parse/learn to gather current configuration and operational state instead of hand-parsing raw text with regexes; execute() returns raw text for commands that have no parser.
*Genie parse — CLI output into structured dictionaries (3.3.b)* (python)

```python
from pyats.topology import loader

testbed = loader.load('testbed.yml')
sw1 = testbed.devices['sw1']           # name must match testbed.yml
sw1.connect(via='cli')                 # os: iosxe selects the Genie parser set

version = sw1.parse('show version')    # CLI text -> structured dictionary
print(version['version']['version'])    # e.g. '17.12.03' (inner leaf, not the dict)

interfaces = sw1.parse('show interfaces')
assert interfaces['interfaces']['GigabitEthernet1']['oper_status'] == 'up'

bgp = sw1.parse('show ip bgp summary')
for ip, info in bgp['vrf']['default']['neighbor'].items():
    state = info['address_family']['ipv4 unicast']['state_pfxrcd']
    print(ip, state)  # numeric State/PfxRcd = Established on IOS XE

model = sw1.learn('bgp')           # 3.3.b: normalized BGP model (learn == parse+model)
raw = sw1.execute('show running-config')   # raw text when no parser fits
sw1.disconnect()
```

#### 3.3.c — Develop and execute test jobs and scripts using AEtest to verify network health

AEtest is pyATS's test framework: you define a Testcase subclass with setup/test/cleanup methods decorated by aetest.setup/aetest.test/aetest.cleanup, register assertions as steps, and run the job. Jobs are plain Python files executed with 'pyats run job <jobfile> --testbed <testbed.yml>' against the testbed from 3.3.a. Troubleshooting means finding which stage broke: the testbed file (3.3.a), the connection, the parsing layer (3.3.b), or the assertions themselves — a parse failure at one step isolates the problem to the Genie layer, while assertion failures isolate to health criteria.
*AEtest job — interface health assertions run against the testbed (3.3.c)* (python)

```python
# health_job.py -- run with: pyats run job health_job.py --testbed testbed.yml
from pyats import aetest

class InterfaceHealth(aetest.Testcase):
    """Verify device reachability and interface health."""

    @aetest.setup
    def setup(self, testbed):
        self.sw1 = testbed.devices['sw1']   # name must match testbed.yml
        self.sw1.connect(via='cli')

    @aetest.test
    def version_parsed(self):
        parsed = self.sw1.parse('show version')     # Genie: CLI text -> dict
        assert parsed['version']['version'], 'Genie could not parse show version'

    @aetest.test
    def interfaces_up(self):
        interfaces = self.sw1.parse('show interfaces')['interfaces']
        down = [n for n, s in interfaces.items() if s['oper_status'] != 'up']
        assert not down, f'interfaces down: {down}'

    @aetest.cleanup
    def cleanup(self):
        self.sw1.disconnect()
```
<details>
<summary>Exam tip — isolate the failing stage</summary>

Scenario → Reasoning → Answer. Acme's job passed yesterday but now fails at the version step with 'Genie could not parse show version'. Reasoning: the testbed, connection, and job structure are unchanged — only the device OS was upgraded. Genie parser support follows the platform's os field and the parser set for that release, so a parse failure at one step isolates the problem to the Genie layer (3.3.b), not the testbed (3.3.a) or job wiring (3.3.c).

Answer: fix the Genie layer — confirm the device's os in the testbed matches the upgraded platform and that Genie supports the new release's parsers, or fall back to device.execute() with raw-text assertions.

</details>


### Hands-on lab task (Module 2 style)

> **Task — Create a testbed and run an AEtest health job against IOS XE:** Acme needs a pyATS gate for its campus: write testbed.yml for switch sw1 (IOS XE) with credentials from environment variables, then an AEtest job that connects to sw1, parses 'show version' with Genie, and asserts a BGP peer is Established — then execute the job.

```python
# health_job.py — run with: pyats run job health_job.py --testbed testbed.yml
from pyats import aetest

class CampusHealth(aetest.Testcase):
    @aetest.setup
    def setup(self, testbed):
        self.sw1 = testbed.devices['sw1']   # name must match testbed.yml
        self.sw1.connect(via='cli')

    @aetest.test
    def version_parsed(self):
        parsed = self.sw1.parse('show version')     # Genie: CLI -> dict
        assert parsed['version']['version'], 'show version not parsed'

    @aetest.test
    def bgp_established(self):
        peers = self.sw1.parse('show ip bgp summary')['vrf']['default']['neighbor']
        for ip, info in peers.items():
            state = info['address_family']['ipv4 unicast']['state_pfxrcd']
            assert state.isdigit(), f'{ip} not Established (state_pfxrcd={state})'

    @aetest.cleanup
    def cleanup(self):
        self.sw1.disconnect()
```

*Verification:* Export PYATS_USERNAME/PYATS_PASSWORD/PYATS_ENABLE_PASSWORD (the %ENV{...} markup in testbed.yml substitutes them at load), then run 'pyats run job health_job.py --testbed testbed.yml'. Expected: both test steps PASS and cleanup runs; 'show ip bgp summary' on sw1 confirms the Established peer (numeric State/PfxRcd) the job asserted.

### Practice questions (scenario-driven)

**D3-Q7.** *(Topic 3.3 · single-choice)* Which pyATS component converts unstructured CLI output into structured data?

- A. AEtest
- B. NAPALM
- C. Genie
- D. Testbed file

<details>
<summary>Answer & explanation</summary>
**C.** Genie is the parser/models library that converts CLI output to structured data (parse(), learn(), api()). AEtest is the test structure; the testbed file describes devices; NAPALM is an abstraction library (not pyATS).
</details>

**D3-Q8.** *(Topic 3.3 · multiple-answer)* Which are correct pyATS facts? (Select all that apply)

- A. AEtest is used to develop/execute test jobs and scripts
- B. pyATS requires the device to run SNMP only
- C. Genie parses CLI output into structured data
- D. A testbed file is YAML describing devices/credentials/OS

<details>
<summary>Answer & explanation</summary>
**A, C, D.** Testbed = YAML device description; AEtest = test jobs/scripts; Genie = CLI→structured-data. B is wrong — pyATS connects via CLI/SSH (or APIs), not SNMP-only.
</details>

**D3-Q9.** *(Topic 3.3 · matrix)* Tick the correct pyATS component for each task:

| Requirement | AEtest | Genie | Testbed file |
|---|---|---|---|
| Develop/execute test jobs to verify health |  |  |  |
| Convert CLI output to structured data |  |  |  |
| Describe devices/credentials/OS in YAML |  |  |  |

<details>
<summary>Answer & explanation</summary>
**Describe devices/credentials/OS in YAML → Testbed file; Convert CLI output to structured data → Genie; Develop/execute test jobs to verify health → AEtest.** Testbed file describes devices/credentials/OS; Genie parses CLI output; AEtest develops/executes test jobs.
</details>

**D3-Q21.** *(Topic 3.3 · drag-and-drop)* Arrange one pyATS health-check run in stage order (the order you isolate when it fails):

```
[ ] Execute the AEtest job and assert health conditions
[ ] Load the testbed (devices, credentials, connections)
[ ] Gather state with Genie parse()/learn()
[ ] Connect to the device (via=)
```

<details>
<summary>Answer & explanation</summary>
**Load the testbed (devices, credentials, connections) → Connect to the device (via=) → Gather state with Genie parse()/learn() → Execute the AEtest job and assert health conditions.** Testbed describes devices → connect → Genie converts CLI to structured state (parse) or normalized models (learn) → AEtest asserts. When a job fails, isolate WHICH stage broke (testbed/credentials vs parser vs assertions) before changing code.
</details>

> **Summary:** Build pyATS tests in three stages: the testbed file describes devices/credentials/OS for IOS, IOS XE, and NX-OS (3.3.a); Genie parsers and models convert CLI output into structured data via parse/learn (3.3.b); AEtest jobs package health assertions and run via 'pyats run job' against the testbed (3.3.c). Troubleshoot by isolating which stage broke.

---

## Topic 3.4 — Design a model-driven telemetry solution

Mental model: model-driven telemetry is a subscription, not polling — the for gNMI dial-in: negotiate models/encodings in Capabilities, then Subscribe streams (Cisco gRPC dial-out instead uses statically configured subscriptions with encode-kvgpb — no Capabilities exchange) YANG data. The design question is connection direction: dial-in needs inbound reachability, gRPC dial-out is the only shape that works behind NAT and firewalls.

This topic tests designing a model-driven telemetry (MDT) solution based on business and technical requirements, choosing among gNMI dial-in, gRPC dial-out, and NETCONF dial-in. You must understand the gNMI RPC surface (Capabilities, Get, Set, Subscribe) and capability negotiation, subscription streaming modes (ONCE, STREAM, SAMPLE), wire encodings (Protobuf/JSON-IETF/gRPC variants such as kvGPB), and — critically — who opens the connection: dial-in means the collector connects to the device, dial-out means the device connects to the collector.

*Why it matters:* Telemetry design items appear in both modules: Module 1 matrix/single-choice items on interface roles and dial direction (Acme's edge routers sit behind a firewall with no inbound ports), and Module 2 tasks that wire a real subscription end-to-end. The facts tested are MDT-replaces-SNMP-polling, dial-in = collector→device, dial-out = device→collector, and telemetry = the Subscribe RPC.

### Key concepts

- **Model-driven telemetry vs SNMP polling** — MDT replaces SNMP polling: instead of the collector repeatedly asking for values, the device pushes structured, model-driven updates over a streaming protocol. Updates are described by YANG models, so the data is self-describing and near-real-time.
- **gNMI RPC surface** — gNMI (gRPC Network Management Interface) exposes four RPCs: Capabilities, Get, Set, and Subscribe. Telemetry is the Subscribe RPC — a client subscribes to paths and receives a continuous stream of updates. That is the single answer for 'which gNMI RPC is telemetry'. *(tool: gNMI)*
- **Capability negotiation** — Before Get/Set/Subscribe, client and device exchange Capabilities: supported models, encoding list, and protocols. A subscription must use encodings/paths both sides support — a mismatch is a common 'subscription never delivers' failure.
- **Dial-in vs dial-out** — Dial-in: the collector opens the session to the device (requires inbound reachability to the device). Dial-out: the device opens the session to the collector, so devices behind NAT/firewalls need no inbound ports. The distinction is purely who initiates the connection.
- **NETCONF dial-in** — NETCONF-based telemetry subscriptions ride NETCONF (SSH, port 830 conventionally) with yang-push extensions: the collector subscribes over NETCONF and the device streams updates. On Cisco IOS XE this requires enabling netconf (netconf ssh / netconf-yang).
- **Streaming modes ONCE / STREAM / SAMPLE** — A gNMI subscription declares its mode: ONCE delivers a single sample, STREAM pushes updates continuously as data changes, and SAMPLE pushes at a configured sample interval. Cisco CLI equivalents include update-policy periodic <interval> and on-change/event-driven policies.
- **Encodings: Protobuf / JSON-IETF / gRPC variants** — The wire format is negotiated in Capabilities: Protobuf variants (Cisco's kvGPB — CLI keyword encode-kvgpb), JSON, and JSON-IETF. The gRPC transport for Cisco MDT uses kvGPB encoding; JSON-IETF is the YANG-modeled JSON form.
- **YANG models & XPath paths** — Every streamed metric lives in a YANG model (module → grouping → leaf), addressed by an XPath filter such as /process-cpu-ios-xe-oper:cpu-usage/cpu-utilization/five-seconds. Design starts by locating the model elements for the required metrics.
- **Secure streams (TLS)** — gRPC telemetry streams can be secured with TLS (and mutual TLS with client certificates); TLS is only available on the grpc transport. Design requirements for confidentiality and authenticated collectors are satisfied here, not on plaintext TCP.
- **Protobuf, YANG and XPath (60-second primer)** — YANG models data as trees (module/container/list-with-key/leaf). XPath addresses one leaf in that tree. Protobuf (GPB) is the binary wire encoding of those values; kvGPB is Cisco MDT's key-value flavour. Capabilities negotiation = both sides list supported models/encodings before subscribing.

### Installation & setup — pygnmi (Python gNMI client)

1. **Install the gNMI client library**

```bash
python3 -m pip install pygnmi
```

*pygnmi is the maintained pure-Python gNMI client (Capabilities/Get/Set/Subscribe over insecure or TLS gRPC channels; pulls grpcio and protobuf). The PyPI package named 'gnmi' is a placeholder stub at 0.0.0a0 — do not install it.*

2. **Enable the device side (IOS XE)**

```cli
configure terminal
netconf ssh
netconf-yang
```

*gRPC/gNMI sessions ride NETCONF infrastructure: without these the yang-management processes are down and no session comes up.*

3. **Verify (client side)**

```bash
python3 -c "from pygnmi.client import gNMIclient; print('pygnmi OK')"
```

*On the device side also confirm 'show platform software yang-management process' shows ncsshd Running (gnmib is the gNMI dial-in server process — dial-out needs ncsshd/netconf-yang).*


### How it works: architecture and the three interfaces

An MDT solution has three parts: devices streaming telemetry (IOS/IOS XE/NX-OS/XR), a transport session (gRPC or NETCONF over SSH), and a collector that stores/visualizes the data. The exam's three interfaces differ only in transport surface and who opens the session. Choose by the business requirement: reachability direction, firewall policy, and scale.
**Interface comparison — the matrix item type in D3-Q11**

| Aspect | gNMI dial-in | gRPC dial-out | NETCONF dial-in |
|---|---|---|---|
| Who opens the session | Collector → device | Device → collector | Collector → device |
| Inbound firewall/NAT | Requires inbound access to device | None needed — works behind NAT | Requires inbound access to device |
| Protocol surface | gNMI RPCs over gRPC | gRPC stream (kvGPB) | NETCONF RPCs + yang-push |
| Telemetry operation | Subscribe RPC | Subscription stream | Subscription via NETCONF |
| Typical use | Managed lab, collector-reachable fleet | Branch/edge devices behind firewalls | NETCONF-centric environments |
- gNMI RPCs: Capabilities (negotiation), Get (one-shot), Set (config), Subscribe (telemetry).
- Subscription modes exist at TWO levels: list-level ONCE/STREAM/POLL (POLL = collector polls on an interval) and per-subscription SAMPLE (periodic) vs ON_CHANGE (event-driven). gNMI sample_interval is in nanoseconds; Cisco CLI update-policy periodic is in centiseconds (100 = 1 s).
- Encodings negotiated: Protobuf/kvGPB, JSON, JSON-IETF; gRPC transport uses kvGPB.
- IOS XE prerequisites for gRPC dial-out: netconf ssh and netconf-yang enabled (ncsshd/gnmib processes running).

### Step-by-step workflow: design from requirements

1. Read the business/technical requirements: which devices, what metrics, reachability direction, security posture, and cadence.
2. Pick the interface by connection direction: collector-reachable fleet → gNMI dial-in (or NETCONF dial-in); devices behind NAT/firewall → gRPC dial-out.
3. Identify YANG model elements and build the XPath filters for each required metric.
4. Choose streaming mode and cadence: ONCE for audits, SAMPLE/periodic for dashboards, on-change/event-driven for alerts.
5. Choose encoding (kvGPB for gRPC transport), then secure the stream (TLS/mTLS) and verify the subscription state.
Acme Corp's requirement email is explicit: 'our edge routers sit behind a firewall with no inbound ports; the NOC must see CPU and interface counters in near-real-time.' The direction clause forces gRPC dial-out — the device opens the session to the collector.

### Code & configuration in practice

*gNMI SubscribeRequest shape — modes and sample interval (gNMI spec fields)* (text)

```text
SubscribeRequest {
  prefix: <device path prefix>
  encoding: PROTO            # LIST level: negotiated encoding (kvGPB is Cisco MDT's PROTO form)
  mode: STREAM               # LIST level: ONCE | STREAM | POLL
  subscribe: SubscriptionList {
    subscription: [{
      path: {origin: 'openconfig-interfaces'  element: 'interface'  name: 'Gi0/2'}
      mode: SAMPLE           # PER-SUBSCRIPTION: SAMPLE (periodic) | ON_CHANGE (event-driven)
      sample_interval: 10000000000   # NANOSECONDS: 10 s here (Cisco CLI periodic is centiseconds!)
    }]
  }
}
# Capability negotiation happens first: both sides exchange supported
# models + encodings; Subscribe must use a mutually supported encoding.
# Cisco CLI maps: update-policy periodic 1000 == sample_interval 10 s; on-change == ON_CHANGE.
```
*IOS XE gRPC dial-out subscription — real CLI (Cisco doc 222054)* (text)

```text
WLC(config)#netconf ssh
WLC(config)#netconf-yang
WLC(config)#telemetry ietf subscription 101
WLC(config-mdt-subs)#encoding encode-kvgpb
WLC(config-mdt-subs)#filter xpath /process-cpu-ios-xe-oper:cpu-usage/cpu-utilization/five-seconds
WLC(config-mdt-subs)#source-address 10.48.39.130
WLC(config-mdt-subs)#stream yang-push
WLC(config-mdt-subs)#update-policy periodic 100    # every 1 s (100ths of a second)
WLC(config-mdt-subs)#receiver ip address 10.48.39.98 57000 protocol grpc-tcp
```
*Verification — processes, connection state, subscription validity* (text)

```text
WLC#show platform software yang-management process
ncsshd : Running    <-- NETCONF / gRPC dial-out
gnmib  : Running    <-- gNMI

WLC#show telemetry connection all
Index Peer Address        Port  Source Address      State   Description
28851 10.48.39.98         57000 10.48.39.130       Active  Connection up

WLC#show telemetry ietf subscription all brief
ID   Type        State   Description
101  Configured  Valid   Subscription validated
```

### Common pitfalls & troubleshooting

- Dial-in to NAT'd devices: the collector can never reach the device inbound — switch to gRPC dial-out (no inbound rule needed).
- gRPC dial-out with NETCONF disabled: without netconf ssh/netconf-yang the yang-management processes are down and the stream never comes up.
- Encoding/transport mismatch: kvGPB is required for the gRPC transport; a JSON encoding on gRPC (or vice versa) fails capability negotiation.
- XPath typo or unsupported model element: the subscription shows invalid/no data — re-check the YANG module path.
- Connection down: verify reachability to receiver IP/port (telnet/nmap from the device) and that the collector is listening.
> **Warning:** Don't answer telemetry questions with CLI scraping or SNMP-only reasoning — MDT is model-driven push, not polling or scraping (D3-Q19D is the trap). And remember the direction mnemonic: INward = collector initiates (dial-in); OUTward = device initiates (dial-out).

### Exam tips

- Dial-in = collector connects to device; dial-out = device connects to collector — answer by who initiates, not by protocol flavor.
- Telemetry = the Subscribe RPC; Capabilities/Get/Set are the other gNMI RPCs.
- Behind NAT/firewall with no inbound ports → gRPC dial-out; NETCONF-based subscription → NETCONF dial-in.
- Modes: ONCE = single sample, STREAM = continuous, SAMPLE = periodic interval.
<details>
<summary>Worked example — edge routers behind a firewall</summary>

Scenario → Reasoning → Answer. Acme's edge routers sit behind a firewall that permits no inbound connections, and the NOC needs CPU/interface metrics streamed to a central collector. Reasoning: dial-in requires the collector to reach the device inbound — impossible here; SNMP polling/CLI scraping are not model-driven push. Only the device-initiated option works.

Answer: gRPC dial-out — the device opens the session to the collector, so no inbound ports are needed (D3-Q10).

</details>
<details>
<summary>Worked example — matrix: requirement → interface</summary>

Scenario → Reasoning → Answer. Matrix rows: 'collector connects to device', 'device connects to collector (behind NAT)', 'NETCONF-based subscription'. Reasoning: first row is collector-initiated over gRPC → gNMI dial-in; second is device-initiated → gRPC dial-out; third names NETCONF explicitly → NETCONF dial-in.

Answer: r1 → gNMI dial-in; r2 → gRPC dial-out; r3 → NETCONF dial-in (D3-Q11).

</details>

### Key takeaways

- Telemetry is the Subscribe RPC after Capabilities negotiation of models and encodings; modes exist at two levels (list ONCE/STREAM/POLL, per-subscription SAMPLE/ON_CHANGE) and gNMI sample_interval is nanoseconds.
- Dial-in (gNMI or NETCONF) means the collector initiates and needs inbound reachability; gRPC dial-out means the device initiates and is mandatory behind NAT/firewalls.
- Cisco MDT dial-out uses encode-kvgpb with receiver ... protocol grpc-tcp (plaintext) or grpc-tls profile (secured); update-policy periodic is centiseconds (100 = 1 s).
- Generic gNMI negotiates PROTO/JSON_IETF/BYTES encodings — kvGPB is the Cisco MDT requirement, not a gRPC universal.

### Subtopic breakdown

#### 3.4.gnmi-dial-in — gNMI dial-in — collector opens the session to the device

Dial-in means the collector initiates: it opens a gRPC session to the device's gRPC endpoint and issues gNMI RPCs. The gNMI surface has four RPCs — Capabilities (negotiate supported models and encodings), Get (one-shot state), Set (configuration), and Subscribe (telemetry: the client subscribes to paths and receives a continuous stream of updates). Telemetry is the Subscribe RPC — the single answer for 'which gNMI RPC is telemetry'. A subscription must use encodings and paths both sides support, so a mismatch is the common 'subscription never delivers' failure. gNMI dial-in requires inbound reachability to the device, which suits a managed lab or a fleet the collector can reach directly.
pygnmi is the maintained pure-Python gNMI client (the PyPI package named 'gnmi' is a placeholder stub at 0.0.0a0 — don't install it by name). It implements all four RPCs over either an insecure or a TLS-secured gRPC channel, so production scripts pass real credentials over TLS. On the device side the gRPC/NETCONF infrastructure must be running (netconf ssh and netconf-yang on IOS XE), otherwise the yang-management processes are down and the session never comes up — verify with show platform software yang-management process before blaming the collector.
*pygnmi — capabilities negotiation and a Get over a TLS channel (gNMI dial-in)* (python)

```python
import os
from pygnmi.client import gNMIclient

# pip install pygnmi -- pure-Python gNMI client (all four RPCs)
target = (os.environ['SW1_HOST'], int(os.environ['GRPC_PORT']))
with gNMIclient(target=target,
                username=os.environ['SW1_USER'],
                password=os.environ['SW1_PASS'],
                insecure=False, cacert='/path/to/ca.pem') as gc:  # TLS channel; cacert required when insecure=False
    caps = gc.capabilities()                    # RPC 1: negotiate models/encodings
    print([m['name'] for m in caps['supported_models']])
    state = gc.get(path=['openconfig-interfaces:interfaces'])   # RPC 2: one-shot
    print(state['update'])
    # RPC 3 is telemetry: gc.subscribe() streams SubscribeRequest updates
```

#### 3.4.grpc-dial-out — gRPC dial-out — device opens the session to the collector

Dial-out means the device initiates: it opens a gRPC session to the collector's listening socket — conventionally the Telegraf MDT listener on port 57000 — and streams the configured subscription. This is the only option for devices behind NAT or firewalls that permit no inbound connections, because no inbound ports are needed on the device side. On Cisco IOS XE the gRPC infrastructure depends on NETCONF: netconf ssh and netconf-yang must be enabled so the yang-management processes (ncsshd/gnmib) run. The encoding required for the gRPC transport is kvGPB (CLI keyword encode-kvgpb); JSON encodings on gRPC fail capability negotiation.
*IOS XE gRPC dial-out — device-initiated subscription with an event-driven policy* (text)

```text
# gRPC dial-out: the device opens the session to the collector
R1(config)#netconf ssh
R1(config)#netconf-yang
R1(config)#telemetry ietf subscription 200
R1(config-mdt-subs)#encoding encode-kvgpb           # kvGPB for the gRPC transport
R1(config-mdt-subs)#filter xpath /ietf-interfaces:interfaces-state/interface/statistics
R1(config-mdt-subs)#source-address 10.1.1.1
R1(config-mdt-subs)#stream yang-push
R1(config-mdt-subs)#update-policy on-change         # event-driven policy
R1(config-mdt-subs)#receiver ip address 10.48.39.98 57000 protocol grpc-tcp
R1#show telemetry connection all
```
> **Warning:** Direction mnemonic: INward = collector initiates (dial-in); OUTward = device initiates (dial-out). Acme's edge routers sit behind a firewall with no inbound ports — the direction clause forces gRPC dial-out.

#### 3.4.netconf-dial-in — NETCONF dial-in — NETCONF-based subscription (yang-push over SSH)

NETCONF dial-in rides the NETCONF protocol surface: the collector connects over SSH (port 830 by convention) to the device and issues RPCs, including the yang-push establish-subscription RPC, after which the device streams updates inside the NETCONF session. Choose it when the environment is NETCONF-centric or when policy mandates the NETCONF surface. Prerequisites on IOS XE are the same as for gRPC — netconf ssh and netconf-yang enabled — and the collector must have inbound reachability to the device, so this option does not work for NAT'd or firewalled edge devices.
*NETCONF establish-subscription RPC (ietf-yang-push) sent over SSH* (xml)

```xml
# Schematic (ietf-yang-push over SSH): on IOS XE, named subscriptions are normally
# configured (CLI/NETCONF edit-config), then established; see 3.5 for working CLI.
<?xml version="1.0" encoding="UTF-8"?>
<rpc message-id="101" xmlns="urn:ietf:params:xml:ns:netconf:base:1.0">
  <!-- create-subscription from the ietf-yang-push module -->
  <create-subscription xmlns="urn:ietf:params:xml:ns:yang:ietf-yang-push">
    <stream>telemetry-sub-1</stream>
    <filter>
      <xpath>/process-cpu-ios-xe-oper:cpu-usage/cpu-utilization/five-seconds</xpath>
    </filter>
  </create-subscription>
</rpc>
```
<details>
<summary>Exam tip — choosing among the three interfaces</summary>

Scenario → Reasoning → Answer. Matrix rows: 'collector connects to device' over gRPC → gNMI dial-in; 'device connects to collector (behind NAT)' → gRPC dial-out; 'NETCONF-based subscription' → NETCONF dial-in. Reasoning purely by who initiates and which protocol surface is named.

Answer: r1 → gNMI dial-in; r2 → gRPC dial-out; r3 → NETCONF dial-in — the D3-Q11 matrix exactly.

</details>


### Hands-on lab task (Module 2 style)

> **Task — Design and configure a dial-out telemetry stream for a NAT'd IOS XE device:** Acme's edge switch sw1 sits behind a firewall permitting no inbound connections. The NOC must receive interface statistics streamed to the collector at 10.48.39.98:57000 every 10 seconds, using the gRPC transport. Configure the device so the stream comes up, then verify connection and subscription state.

```text
# Direction analysis: no inbound ports -> gRPC dial-out (device opens the session).
sw1(config)#netconf ssh
sw1(config)#netconf-yang
sw1(config)#telemetry ietf subscription 100
sw1(config-mdt-subs)#encoding encode-kvgpb          # kvGPB for gRPC transport
sw1(config-mdt-subs)#filter xpath /ietf-interfaces:interfaces-state/interface/statistics
sw1(config-mdt-subs)#source-address 10.1.1.1
sw1(config-mdt-subs)#stream yang-push
sw1(config-mdt-subs)#update-policy periodic 1000    # 10 s in 100ths of a second
sw1(config-mdt-subs)#receiver ip address 10.48.39.98 57000 protocol grpc-tcp
sw1(config-mdt-subs)#exit
# Verification: processes up, connection Active, subscription Valid
sw1#show platform software yang-management process
sw1#show telemetry connection all
sw1#show telemetry ietf subscription all brief
sw1#telnet 10.48.39.98 57000   # receiver port reachable from the device
```

*Verification:* 'show platform software yang-management process' shows ncsshd Running; 'show telemetry connection all' shows the peer 10.48.39.98:57000 in State Active ('Connection up'); 'show telemetry ietf subscription all brief' shows subscription 100 State Valid; the collector (Telegraf) receives measurement points tagged subscription=100.

### Practice questions (scenario-driven)

**D3-Q10.** *(Topic 3.4 · single-choice)* Which telemetry interface works when the device is behind NAT/firewall with no inbound ports?

- A. gNMI dial-in
- B. CLI scraping
- C. SNMP polling
- D. gRPC dial-out

<details>
<summary>Answer & explanation</summary>
**D.** gRPC dial-out lets the device open the session to the collector (device → collector), so devices behind NAT/firewall need no inbound ports. gNMI dial-in requires the collector to reach the device inbound.
</details>

**D3-Q11.** *(Topic 3.4 · matrix)* Tick the correct telemetry interface for each requirement:

| Requirement | gRPC dial-out | NETCONF dial-in | gNMI dial-in |
|---|---|---|---|
| Device connects to collector (behind NAT) |  |  |  |
| NETCONF-based subscription |  |  |  |
| Collector connects to the device's gNMI service (named protocol: gNMI dial-in) |  |  |  |

<details>
<summary>Answer & explanation</summary>
**Collector connects to the device's gNMI service (named protocol: gNMI dial-in) → gNMI dial-in; Device connects to collector (behind NAT) → gRPC dial-out; NETCONF-based subscription → NETCONF dial-in.** gNMI dial-in to the device's gNMI service → gNMI dial-in; device→collector behind NAT → gRPC dial-out; NETCONF-based subscription → NETCONF dial-in. (Direction alone is ambiguous — the named protocol decides.)
</details>

**D3-Q12.** *(Topic 3.4 · single-choice)* A collector needs a CONTINUOUS STREAM of interface counters. Which gNMI RPC provides streaming telemetry (as opposed to capability discovery or one-shot reads)?

- A. Subscribe
- B. Capabilities
- C. Get
- D. Set

<details>
<summary>Answer & explanation</summary>
**A.** The Subscribe RPC streams telemetry updates; Capabilities negotiates models/encodings, Get is a one-shot read, and Set writes configuration.
</details>

**D3-Q19.** *(Topic 3.4 · multiple-answer)* Which are correct model-driven telemetry facts? (Select all that apply)

- A. gNMI dial-in means the collector connects to the device
- B. MDT replaces SNMP polling by pushing structured updates
- C. Telemetry requires the device to run CLI scraping only
- D. gRPC dial-out means the device connects to the collector

<details>
<summary>Answer & explanation</summary>
**A, B, D.** MDT replaces SNMP polling by pushing updates; dial-in = collector→device; dial-out = device→collector. C is wrong — telemetry is model-driven push, not CLI scraping.
</details>

> **Summary:** Design MDT by reading the requirements: telemetry is the gNMI Subscribe RPC over negotiated capabilities and encodings (kvGPB on gRPC), with modes ONCE/STREAM/SAMPLE setting cadence. Dial-in means collector→device (gNMI or NETCONF); dial-out means device→collector and is the only option for devices behind NAT/firewalls. Verify with show telemetry connection/subscription state.

---

## Topic 3.5 — Create YANG model-driven telemetry subscriptions (Telegraf + Grafana)

Mental model: a telemetry subscription is four choices — which YANG leaf (XPath), which cadence (periodic centiseconds or on-change), which stream and encoding (kvGPB for Cisco MDT), and which receiver (dial-out, grpc-tls profile when TLS is required). Telegraf receives, InfluxDB stores, Grafana draws.

This topic tests creating YANG model-driven telemetry subscriptions for a provided visualization tool — the TIG stack (Telegraf → InfluxDB → Grafana). Five lettered subtopics: 3.5.a identify model elements and cadence, 3.5.b on-change or event-driven subscription modes, 3.5.c optimize frequency, 3.5.d dial-out subscription, and 3.5.e secure telemetry streams (TLS/mTLS, auth). You must turn a business requirement ('show me CPU/interface health') into a working subscription: YANG model path, encoding, cadence, receiver, and transport security.

*Why it matters:* v1.2 clarifies this topic around a given visualization tool, so items combine design reasoning (Module 1: matching subscription elements to needs, ordering the configuration) with Module 2 tasks that wire device subscription + Telegraf + Grafana end-to-end.

### Key concepts

- **3.5.a — Model elements & XPath** — Metrics live in YANG models organized as module → grouping/container → leaf. Inspecting the release's YANG models locates the CPU metric in Cisco-IOS-XE-process-cpu-oper under cpu-usage/cpu-utilization/five-seconds; interface counters live in ietf-interfaces under interfaces-state/interface/statistics. The leaf path becomes the subscription's XPath filter.
- **3.5.a — Cadence** — Cadence is the update period configured on the device. Cisco telemetry CLI expresses it in hundredths of a second: update-policy periodic 100 = every 1 second, periodic 1000 = every 10 seconds. Cadence must match what the dashboard actually needs.
- **3.5.b — On-change / event-driven modes** — Instead of periodic sampling, an on-change (event-driven) policy streams updates only when the subscribed data changes. This cuts wasted traffic for sparse metrics (interface state flaps, neighbor changes) while periodic mode suits continuous gauges like CPU.
- **3.5.c — Optimize frequency** — Frequency optimization balances dashboard resolution against device control-plane load and collector storage: pick the slowest cadence that still answers the business question, and avoid hyper-aggressive intervals that flood InfluxDB and tax the router.
- **3.5.d — Dial-out subscription** — The device opens the session to the receiver: 'receiver ip address <collector> <port> protocol grpc-tcp' with stream yang-push. Port 57000 is the conventional Telegraf MDT listener. Dial-out works behind NAT/firewalls because no inbound ports are required.
- **3.5.e — Secure telemetry streams** — TLS secures the gRPC stream (TLS is only supported on the grpc transport). Telegraf configures it with tls_cert/tls_key (server) and tls_allowed_cacerts (client authentication = mutual TLS); the device side uses trustpoints/certificates. Plaintext TCP is not secure.
- **Telegraf cisco_telemetry_mdt input** — A service input plugin that receives Cisco MDT streams over grpc or tcp, decodes the GPB-KV (kvGPB) encoding, and writes measurements/fields/tags to InfluxDB. It receives and stores the stream — it does not send CLI, parse YANG into Python objects, or replace SNMP. *(tool: telegraf)*
- **TIG stack roles** — Telegraf receives the stream, InfluxDB stores time-series points (measurements named by the encoding path, e.g. Cisco-IOS-XE-process-cpu-oper:cpu-usage/cpu-utilization), and Grafana renders dashboards against InfluxDB via a data source. Aliases in Telegraf map long paths to short measurement names.
- **kvGPB encoding** — kvGPB (self-describing Google Protocol Buffers, key-value form) is the encoding required for Cisco IOS XE MDT gRPC dial-out (encode-kvgpb); generic gNMI negotiates PROTO/JSON_IETF/BYTES via Capabilities — the CLI keyword is encode-kvgpb. JSON/JSON-IETF encodings exist for other transports, but the exam's gRPC subscriptions use kvGPB.
- **PKI and mTLS (60-second primer)** — A CA signs certificates binding a name to a public key. TLS server authentication: client verifies the server cert chains to a trusted CA and matches the name (SAN). mTLS adds client authentication: the client also presents a CA-signed cert. tls_allowed_cacerts lists the CA that signed the CLIENT cert.

### Installation & setup — Telegraf

1. **Add the official InfluxData repository**

```bash
sudo apt-get update && sudo apt-get install -y gnupg curl
curl https://repos.influxdata.com/influxdata-archive_compat.key | gpg --dearmor | sudo tee /etc/apt/keyrings/influxdata-archive_compat.gpg > /dev/null
echo 'deb [signed-by=/etc/apt/keyrings/influxdata-archive_compat.gpg] https://repos.influxdata.com/debian stable main' | sudo tee /etc/apt/sources.list.d/influxdata.list
```

*Official InfluxData package repo for Debian/Ubuntu; the same repo serves both Telegraf and InfluxDB.*

2. **Install and enable Telegraf**

```bash
sudo apt-get update && sudo apt-get install -y telegraf
sudo systemctl enable --now telegraf
```

*Telegraf carries the cisco_telemetry_mdt input plugin used to receive the MDT stream.*

3. **Verify**

```bash
telegraf --version
```

*systemctl status telegraf confirms the service; its logs show the MDT listener binding.*


### Installation & setup — Grafana

1. **Add the official Grafana repository**

```bash
sudo apt-get install -y apt-transport-https curl wget
sudo mkdir -p /etc/apt/keyrings
sudo curl -fL https://apt.grafana.com/gpg.key | gpg --dearmor | sudo tee /etc/apt/keyrings/grafana.gpg > /dev/null
echo "deb [signed-by=/etc/apt/keyrings/grafana.gpg] https://apt.grafana.com stable main" | sudo tee /etc/apt/sources.list.d/grafana.list
```

*Official apt.grafana.com repository — Grafana's documented install method for Debian/Ubuntu.*

2. **Install and start Grafana**

```bash
sudo apt-get update && sudo apt-get install -y grafana
sudo systemctl daemon-reload && sudo systemctl start grafana-server
```

*Add the InfluxDB data source (URL http://127.0.0.1:8086, database TELEGRAF) in the UI before wiring dashboard panels.*

3. **Verify**

```bash
systemctl status grafana-server
```

*The web UI answers on http://<host>:3000 once the service is active.*


### Installation & setup — InfluxDB

1. **Add the official InfluxData repository**

```bash
sudo apt-get update && sudo apt-get install -y gnupg curl
curl https://repos.influxdata.com/influxdata-archive_compat.key | gpg --dearmor | sudo tee /etc/apt/keyrings/influxdata-archive_compat.gpg > /dev/null
echo 'deb [signed-by=/etc/apt/keyrings/influxdata-archive_compat.gpg] https://repos.influxdata.com/debian stable main' | sudo tee /etc/apt/sources.list.d/influxdata.list
```

*InfluxDB is the storage stage of the TIG stack: Telegraf receives the stream, InfluxDB stores measurements/fields/tags, Grafana renders them.*

2. **Install and start InfluxDB**

```bash
sudo apt-get update && sudo apt-get install -y influxdb
sudo systemctl enable --now influxdb
# PIN InfluxDB 1.x: the Telegraf/Grafana config in this topic uses the 1.x
# database/InfluxQL model. Current InfluxData apt serves 2.x (buckets/Flux) -\n# install the 1.x package explicitly and verify with: influx -execute 'SHOW DATABASES'
# EXAM ENVIRONMENT NOTE: Cisco's official v1.2 equipment list ships InfluxDB 3.4
# (with Telegraf 1.36 / Grafana 12.2). This topic teaches the 1.x InfluxQL model
# from Cisco doc 222054 - if your lab image runs 3.x, check its bucket/database
# and query-language settings instead of assuming 1.x semantics.
```

*InfluxDB listens on 127.0.0.1:8086 — the URL Telegraf's outputs.influxdb points at.*

3. **Create the database Telegraf writes to**

```bash
influx -execute 'CREATE DATABASE TELEGRAF'
```

*Matches Telegraf's outputs.influxdb database = "TELEGRAF" setting in the TIG stack.*

4. **Verify**

```bash
influx -execute 'SHOW DATABASES'
```

*The TELEGRAF database must be listed before the device subscription's points appear.*


### How it works: the TIG pipeline

The provided visualization tool is the TIG stack. The device pushes a dial-out subscription over gRPC; Telegraf's cisco_telemetry_mdt input receives and decodes it; InfluxDB stores the points; Grafana dashboards query them. Each stage has one job — the exam tests whether you can place each element correctly.
**Pipeline stages — the roles behind D3-Q13/D3-Q16**

| Stage | Component | Role |
|---|---|---|
| Source | IOS/IOS XE device | Streams telemetry via dial-out subscription (kvGPB over gRPC) |
| Receiver | Telegraf (cisco_telemetry_mdt) | Listens on :57000, decodes GPB-KV stream |
| Storage | InfluxDB | Stores measurements/fields/tags (database e.g. TELEGRAF) |
| Visualization | Grafana | Data source → InfluxDB; dashboards render the metrics |
- Measurement names come from the encoding path (e.g. Cisco-IOS-XE-process-cpu-oper:cpu-usage/cpu-utilization).
- Field keys mirror YANG leaves (five_seconds, five_minutes, one_minute for CPU).
- Every metric carries tags: source, path, subscription (plus per-platform tags like interface name).
- Aliases in Telegraf map long encoding paths to short measurement names (ifstats → ietf-interfaces path).

### Step-by-step workflow: building the subscription (3.5.a–e)

1. 3.5.a Identify model elements and cadence: inspect the YANG models to find module → grouping → leaf, and decide how often the dashboard needs updates.
2. 3.5.b Choose the mode: on-change/event-driven for sparse metrics, periodic sampling for continuous gauges.
3. 3.5.c Optimize frequency: set the period in hundredths of a second — slowest cadence that answers the requirement.
4. 3.5.d Configure the dial-out subscription: encoding encode-kvgpb, XPath filter, stream yang-push, receiver IP/port/protocol.
5. 3.5.e Secure the stream: TLS certificates on Telegraf (tls_cert/tls_key/tls_allowed_cacerts) and device-side trustpoints.
6. Wire the stack: Telegraf input + InfluxDB output, then Grafana data source and dashboard panels.
Acme Corp's chat transcript: 'the NOC wants CPU utilization per device in Grafana, updated every second, streamed from our IOS XE fleet — and the streams must be encrypted.' Each clause maps to a subtopic: metric + cadence (3.5.a), mode/frequency (3.5.b/c), dial-out receiver (3.5.d), TLS (3.5.e).

### Code & configuration in practice

*Device side — dial-out subscription (real IOS XE CLI, doc 222054)* (text)

```text
WLC(config)#netconf ssh
WLC(config)#netconf-yang
WLC(config)#telemetry ietf subscription 101
WLC(config-mdt-subs)#encoding encode-kvgpb              # kvGPB for gRPC
WLC(config-mdt-subs)#filter xpath /process-cpu-ios-xe-oper:cpu-usage/cpu-utilization/five-seconds
WLC(config-mdt-subs)#source-address 10.48.39.130
WLC(config-mdt-subs)#stream yang-push
WLC(config-mdt-subs)#update-policy periodic 100         # 1 s (100ths of a second)
WLC(config-mdt-subs)#receiver ip address 10.48.39.98 57000 protocol grpc-tcp
```
*Telegraf — MDT input (with TLS for 3.5.e) + InfluxDB output* (toml)

```toml
[[outputs.influxdb]]
  urls = ["http://127.0.0.1:8086"]
  database = "TELEGRAF"
  username = "telegraf"
  password = "Secret123"

[[inputs.cisco_telemetry_mdt]]
  transport = "grpc"                 # TLS only supported on grpc transport
  service_address = "10.48.39.98:57000"
  tls_cert = "/etc/telegraf/cert.pem"      # server certificate
  tls_key = "/etc/telegraf/key.pem"        # server private key
  tls_allowed_cacerts = ["/etc/telegraf/clientca.pem"]  # mTLS client auth

  [inputs.cisco_telemetry_mdt.aliases]
    ifstats = "ietf-interfaces:interfaces-state/interface/statistics"
```
*Grafana wiring — data source + panel query against InfluxDB* (text)

```text
# Data source: InfluxDB  URL http://127.0.0.1:8086  database TELEGRAF
# Panel: measurement = Cisco-IOS-XE-process-cpu-oper:cpu-usage/cpu-utilization
#        field = five_seconds  (title: 'CPU Utilisation 9800-CL')

> USE TELEGRAF
> SHOW MEASUREMENTS
name: measurements
name
----
Cisco-IOS-XE-process-cpu-oper:cpu-usage/cpu-utilization

> SELECT LAST("five_seconds") FROM "Cisco-IOS-XE-process-cpu-oper:cpu-usage/cpu-utilization"
time                    last
----                    ----
2024-05-23T13:19:03.589Z 2
```

### Common pitfalls & troubleshooting

- Receiver port mismatch: Telegraf's service_address must equal the subscription's receiver port (57000 conventionally) or the stream never connects.
- Encoding mismatch: gRPC transport requires kvGPB (encode-kvgpb); JSON encodings on gRPC fail.
- Frequency too aggressive: sub-second periods flood InfluxDB and tax the control plane — back off to what the dashboard needs.
- TLS failures: missing/misordered tls_cert/tls_key or wrong tls_allowed_cacerts cause handshake errors; plaintext tcp is insecure and unsupported for TLS.
- NETCONF not enabled: gRPC dial-out relies on NETCONF infrastructure — netconf ssh / netconf-yang must be on (ncsshd running).
- Empty dashboard: check subscription validity (show telemetry ietf subscription all brief) and measurement names before tweaking Grafana.
> **Warning:** Never answer that SNMP polling is the recommended push method — MDT replaces SNMP polling (D3-Q14D trap), and Telegraf's role is to receive/store the stream, not to send CLI or parse YANG into Python objects (D3-Q16 traps).

### Exam tips

- Subscription config order (drag item): identify the YANG metric path → set encoding + XPath filter → set stream type + frequency → set receiver IP/port + protocol.
- Matrix reasoning: locate metric element → YANG model; select metrics → XPath filter; wire encoding → encoding (kvGPB); update cadence → frequency.
- Three facts to recall: metric path comes from the YANG model; gRPC transport uses kvGPB; frequency is in hundredths of a second.
- Telegraf cisco_telemetry_mdt receives and stores the stream (→ InfluxDB); Grafana renders it.
<details>
<summary>Worked example — ordering a subscription configuration</summary>

Scenario → Reasoning → Answer. The drag item lists: receiver IP/port + protocol; encoding + XPath filter; stream type + frequency; identify the YANG metric path. Reasoning: you cannot filter or encode before you know what to stream — model identification comes first; then what to stream (encoding + filter); then how/often (stream + frequency); finally where it lands (receiver).

Answer: identify YANG metric path → set encoding + XPath filter → set stream type + frequency → set receiver IP/port + protocol (D3-Q15).

</details>
<details>
<summary>Worked example — matching subscription elements to needs</summary>

Scenario → Reasoning → Answer. Matrix rows: locate the CPU metric element; select which metrics to stream; choose wire encoding for gRPC; control how often updates arrive. Reasoning: element location is a model-structure task → YANG model; selection is a path task → XPath filter; wire format is an encoding task → encoding; cadence is a frequency task → frequency.

Answer: r1 → YANG model; r2 → XPath filter; r3 → encoding; r4 → frequency (D3-Q20).

</details>

### Key takeaways

- Find the leaf in the YANG model first (module to container/list to leaf), then write the XPath filter — 3.5.a.
- periodic suits continuous gauges sized to the dashboard (hundredths of a second); on-change suits sparse state leaves (oper-status), never always-changing counters — 3.5.b/c.
- Dial-out receiver port is conventionally 57000 at Telegraf's cisco_telemetry_mdt listener; the device side needs netconf ssh + netconf-yang running — 3.5.d.
- Secured streams need matching sides: device grpc-tls profile with trustpoints, Telegraf tls_cert/tls_key plus tls_allowed_cacerts = the CA that signed the client cert — 3.5.e.

### Subtopic breakdown

#### 3.5.a — Identify model elements and cadence

Metrics live in YANG models organized as module → grouping/container → leaf. Inspecting the release's YANG models (github.com/YangModels/yang, vendor/cisco/xe) locates each metric: CPU utilization is Cisco-IOS-XE-process-cpu-oper → cpu-usage → cpu-utilization → five-seconds; interface counters are ietf-interfaces → interfaces-state → interface → statistics. The leaf path becomes the subscription's XPath filter. Cadence is the update period configured on the device, expressed in hundredths of a second — update-policy periodic 100 means every 1 second and periodic 1000 means every 10 seconds — and it must match what the dashboard actually needs.
*Locating the metric in the YANG models, then wiring the XPath filter (3.5.a)* (text)

```text
# 3.5.a -- metric located in the YANG models, then wired into the subscription
#   CPU:        Cisco-IOS-XE-process-cpu-oper -> cpu-usage -> cpu-utilization -> five-seconds
#   If counters: ietf-interfaces -> interfaces-state -> interface -> statistics
R1(config)#telemetry ietf subscription 110
R1(config-mdt-subs)#encoding encode-kvgpb
R1(config-mdt-subs)#filter xpath /process-cpu-ios-xe-oper:cpu-usage/cpu-utilization/five-seconds
R1(config-mdt-subs)#source-address 10.1.1.1
R1(config-mdt-subs)#stream yang-push
R1(config-mdt-subs)#update-policy periodic 1000   # cadence: 10 s
R1(config-mdt-subs)#receiver ip address 10.48.39.98 57000 protocol grpc-tcp
```

#### 3.5.b — On-change or event drive

Instead of periodic sampling, an on-change (event-driven) policy streams updates only when the subscribed data changes — update-policy on-change on Cisco IOS XE. This cuts wasted traffic for sparse metrics such as interface state flaps, neighbor changes, or error-counter increments, while periodic mode suits continuous gauges like CPU utilization. The trade-off: on-change can deliver bursts when data changes rapidly, so pair it with a narrowed XPath filter rather than streaming a whole table. The exam tests mode selection by metric character — sparse/event-driven vs continuous periodic.
*Event-driven policy — stream only when the data changes (3.5.b)* (text)

```text
# 3.5.b -- event-driven policy: stream only when the subscribed data changes
R1(config)#telemetry ietf subscription 111
R1(config-mdt-subs)#encoding encode-kvgpb
R1(config-mdt-subs)#filter xpath /ietf-interfaces:interfaces-state/interface/statistics
R1(config-mdt-subs)#source-address 10.1.1.1
R1(config-mdt-subs)#stream yang-push
R1(config-mdt-subs)#update-policy on-change       # event-driven, no periodic timer
R1(config-mdt-subs)#receiver ip address 10.48.39.98 57000 protocol grpc-tcp
R1#show telemetry ietf subscription all brief
ID   Type        State   Description
111  Configured  Valid   Subscription validated
```
> **Warning:** On-change for a high-churn continuous gauge floods the collector with bursts; periodic sampling for a sparse metric wastes traffic with empty updates. Match the policy to the metric's character — that is the 3.5.b reasoning the exam rewards.

#### 3.5.c — Optimize frequency

Frequency optimization balances dashboard resolution against device control-plane load and collector storage: pick the slowest cadence that still answers the business question, and avoid hyper-aggressive intervals that flood InfluxDB and tax the router. Cisco expresses the period in hundredths of a second, so derive the update-policy value from the requirement: 1 second → periodic 100, 10 seconds → periodic 1000, 300 seconds → periodic 30000. On large fleets the per-subscription frequency compounds — every device streams at the configured rate, so the aggregate write rate into the TIG stack is what you actually size.
*Deriving the periodic value from the dashboard's refresh requirement* (python)

```python
# update-policy values are in 100ths of a second -- derive from the dashboard need
def cadence(period_s: int) -> int:
    """update-policy periodic value for a period given in seconds."""
    return period_s * 100

needs = {
    'NOC wall board (CPU gauge)': 1,
    'interface counters': 10,
    'audit snapshot': 300,
}
for label, seconds in needs.items():
    print(f'{label:<28} -> update-policy periodic {cadence(seconds)}')
# NOC wall board (CPU gauge)   -> update-policy periodic 100
# interface counters           -> update-policy periodic 1000
# audit snapshot               -> update-policy periodic 30000
```
> **Warning:** Sub-second periods (periodic 10 or lower) flood InfluxDB and tax the control plane; overly slow periods miss the near-real-time requirement. The correct answer is always 'the slowest cadence that still answers the requirement'.

#### 3.5.d — Dial-out subscription

The device opens the session to the receiver: 'receiver ip address <collector> <port> protocol grpc-tcp' together with stream yang-push. Port 57000 is the conventional Telegraf MDT listener. source-address identifies the device's own address in the stream; encoding encode-kvgpb is required because the transport is gRPC. Dial-out works behind NAT/firewalls because no inbound ports are required on the device side — the direction clause in Acme's requirement email is what forces this choice. Verification is two commands: show telemetry connection all must show the peer in State Active ('Connection up'), and show telemetry ietf subscription all brief must show the subscription State Valid.
*Dial-out subscription configuration + connection verification (3.5.d)* (text)

```text
# 3.5.d -- dial-out subscription: device -> collector
R1(config)#telemetry ietf subscription 120
R1(config-mdt-subs)#encoding encode-kvgpb
R1(config-mdt-subs)#filter xpath /ietf-interfaces:interfaces-state/interface/statistics
R1(config-mdt-subs)#source-address 10.1.1.1
R1(config-mdt-subs)#stream yang-push
R1(config-mdt-subs)#update-policy periodic 500      # 5 s cadence
R1(config-mdt-subs)#receiver ip address 10.48.39.98 57000 protocol grpc-tcp
R1#show telemetry connection all
Index Peer Address       Port  Source Address  State   Description
28852 10.48.39.98        57000 10.1.1.1        Active  Connection up
```

#### 3.5.e — Secure telemetry streams

TLS secures the gRPC stream — and TLS is only supported on the grpc transport, so plaintext tcp is insecure and cannot be upgraded in place. On the Telegraf side the keys are tls_cert/tls_key (the server certificate and private key) and tls_allowed_cacerts (the CA used for client-certificate authentication, i.e. mutual TLS). On the device side the stream rides certificates from a trustpoint. Design requirements for confidentiality and authenticated collectors are satisfied here on the TLS-enabled gRPC stream — the exam traps are claiming SNMP polling is the recommended push method or that plaintext streams are acceptable for security-sensitive requirements.
*Certificate material for the TLS-secured stream (device trustpoint + Telegraf keys)* (bash)

```bash
# 3.5.e -- mTLS for the dial-out stream: ONE CA signs both sides' certs.
# 1) Create the CA once (self-signed root):
openssl req -x509 -newkey rsa:2048 -nodes -days 3650 \
  -keyout ca.key -out ca.pem -subj "/CN=acme-telemetry-ca"
# 2) Telegraf SERVER cert/key (SAN = the name devices dial), signed by the CA:
openssl req -newkey rsa:2048 -nodes -keyout server.key -out server.csr \
  -subj "/CN=telegraf.acme.example"
openssl x509 -req -in server.csr -CA ca.pem -CAkey ca.key -CAcreateserial \
  -days 825 -out server.crt -extensions v3_req \
  -extfile <(printf '[v3_req]\nsubjectAltName=DNS:telegraf.acme.example')
# 3) DEVICE client cert/key presented by the router in the mTLS handshake, same CA:
openssl req -newkey rsa:2048 -nodes -keyout router1.key -out router1.csr \
  -subj "/CN=router1.acme.example"
openssl x509 -req -in router1.csr -CA ca.pem -CAkey ca.key -CAcreateserial \
  -days 825 -out router1.crt
# Install ca.pem + router1.crt/key on the device as trustpoints, then point the
# telemetry profile at them. Telegraf side: tls_cert=server.crt, tls_key=server.key,
# tls_allowed_cacerts=[ca.pem] (the CA that signed the CLIENT cert, not the client file).
# Device receiver MUST then use grpc-tls (grpc-tcp is plaintext and will fail the handshake):
#   telemetry protocol grpc profile SECURE-DIALOUT
#     trustpoint ca-trustpoint client-id router1.acme.example
#   receiver ip address 10.48.39.98 57000 protocol grpc-tls profile SECURE-DIALOUT
```
> **Warning:** Missing or misordered tls_cert/tls_key, or wrong tls_allowed_cacerts, cause handshake errors — and TLS only exists on the grpc transport. Never answer that plaintext tcp satisfies a security requirement.


### Hands-on lab task (Module 2 style)

> **Task — Wire an IOS XE CPU subscription into the TIG stack and verify end-to-end:** Acme needs CPU utilization for its IOS XE controller in Grafana, streamed once per second to the Telegraf host at 10.48.39.98:57000. Configure the dial-out subscription on the device, the cisco_telemetry_mdt input and InfluxDB output in Telegraf, the InfluxDB database/user, and the Grafana data source — then verify points are arriving.

```text
# Device: dial-out subscription (3.5.a cadence = periodic 100 -> 1 s; 3.5.d receiver)
WLC(config)#netconf ssh
WLC(config)#netconf-yang
WLC(config)#telemetry ietf subscription 101
WLC(config-mdt-subs)#encoding encode-kvgpb
WLC(config-mdt-subs)#filter xpath /process-cpu-ios-xe-oper:cpu-usage/cpu-utilization/five-seconds
WLC(config-mdt-subs)#source-address 10.48.39.130
WLC(config-mdt-subs)#stream yang-push
WLC(config-mdt-subs)#update-policy periodic 100
WLC(config-mdt-subs)#receiver ip address 10.48.39.98 57000 protocol grpc-tcp
# Telegraf (/etc/telegraf/telegraf.conf)
[[inputs.cisco_telemetry_mdt]]
  transport = "grpc"
  service_address = "10.48.39.98:57000"
[[outputs.influxdb]]
  urls = ["http://127.0.0.1:8086"]
  database = "TELEGRAF"
# InfluxDB CLI: CREATE DATABASE TELEGRAF; CREATE USER telegraf WITH PASSWORD '...' WITH ALL PRIVILEGES ON TELEGRAF (matches the Telegraf output auth above); Grafana: add InfluxDB data source
# Grafana panel: measurement Cisco-IOS-XE-process-cpu-oper:cpu-usage/cpu-utilization, field five_seconds
```

*Verification:* Device: 'show telemetry connection all' shows the peer Active and 'show telemetry ietf subscription all brief' shows subscription 101 Valid. Telegraf: restart and check status (systemctl status telegraf). InfluxDB: SHOW MEASUREMENTS lists the cpu-oper measurement and SELECT COUNT(five_seconds) increments over time. Grafana: the CPU-utilisation panel renders a rising time series.

### Practice questions (scenario-driven)

**D3-Q13.** *(Topic 3.5 · single-choice)* Which stack receives the telemetry stream and stores it for Grafana dashboards?

- A. pyATS
- B. Cobra SDK
- C. Telegraf (cisco_telemetry_mdt) → InfluxDB → Grafana
- D. splunk-sdk

<details>
<summary>Answer & explanation</summary>
**C.** The TIG stack (Telegraf, InfluxDB, Grafana): Telegraf's cisco_telemetry_mdt input receives the stream and stores it in InfluxDB; Grafana renders dashboards.
</details>

**D3-Q14.** *(Topic 3.5 · multiple-answer)* Which are correct MDT subscription facts? (Select all that apply)

- A. On Cisco IOS XE MDT gRPC dial-out, the encoding is kvGPB (encode-kvgpb)
- B. The metric path is found by inspecting the YANG model (module → grouping → leaf)
- C. SNMP polling is the recommended model-driven push method
- D. On IOS XE, update-policy periodic values are in hundredths of a second (periodic 1000 = 10 s)

<details>
<summary>Answer & explanation</summary>
**A, B, D.** The metric path comes from the YANG model; on IOS XE MDT gRPC dial-out the encoding is kvGPB, and periodic frequency is in hundredths of a second. SNMP polling is what MDT replaces, so that option is wrong.
</details>

**D3-Q15.** *(Topic 3.5 · drag-and-drop)* Arrange the MDT subscription DESIGN workflow in logical order (design-time steps before validating on the device):

```
[ ] Set receiver IP/port + protocol
[ ] Set stream type + frequency
[ ] Identify the YANG metric path (module → grouping → leaf)
[ ] Set encoding (kvGPB for gRPC) + XPath filter
```

<details>
<summary>Answer & explanation</summary>
**Identify the YANG metric path (module → grouping → leaf) → Set encoding (kvGPB for gRPC) + XPath filter → Set stream type + frequency → Set receiver IP/port + protocol.** Logical design order: identify the YANG metric path → set encoding + XPath filter → set stream type + frequency → set receiver IP/port + protocol. (The device CLI accepts these lines in any order within the subscription submode and validates on exit — this item tests the design workflow, not a device-enforced sequence.)
</details>

**D3-Q16.** *(Topic 3.5 · single-choice)* What does the Telegraf cisco_telemetry_mdt input module do?

- A. Parses YANG models into Python objects
- B. Sends CLI commands to the device
- C. Receives the telemetry stream and stores it (e.g. in InfluxDB)
- D. Replaces SNMP polling on the device

<details>
<summary>Answer & explanation</summary>
**C.** Telegraf's cisco_telemetry_mdt input receives the telemetry stream and stores it (e.g. in InfluxDB) for Grafana. It does not send CLI, parse YANG into Python, or replace SNMP.
</details>

**D3-Q20.** *(Topic 3.5 · matrix)* Tick the correct MDT subscription element for each need:

| Requirement | XPath filter | Encoding | YANG model | Frequency |
|---|---|---|---|---|
| Select which metrics to stream |  |  |  |  |
| Locate the CPU metric element |  |  |  |  |
| Choose wire encoding for gRPC |  |  |  |  |
| Control how often updates arrive |  |  |  |  |

<details>
<summary>Answer & explanation</summary>
**Locate the CPU metric element → YANG model; Select which metrics to stream → XPath filter; Choose wire encoding for gRPC → Encoding; Control how often updates arrive → Frequency.** YANG model identifies the metric element; the XPath filter selects which metrics stream; encoding (kvGPB for gRPC) sets wire format; frequency controls update cadence.
</details>

**D3-Q22.** *(Topic 3.5 · multiple-answer)* Which are correct YANG telemetry subscription facts? (Select all that apply)

- A. Pairing on-change with interface statistics counters is the efficient default for high-churn metrics
- B. When Telegraf requires TLS, the device receiver must use grpc-tls with a trustpoint profile (grpc-tcp is plaintext)
- C. update-policy on-change suits sparse state leaves (e.g. interface oper-status); on always-changing counters it floods the collector
- D. On IOS XE, update-policy periodic values are in hundredths of a second (periodic 100 = 1 s, 1000 = 10 s)

<details>
<summary>Answer & explanation</summary>
**B, C, D.** On-change is for sparse state transitions; counters that change constantly belong on a periodic cadence you size to the dashboard. IOS XE periodic units are centiseconds. A TLS-expecting Telegraf needs a grpc-tls profile receiver on the device — grpc-tcp will fail the handshake.
</details>

> **Summary:** Turn requirements into a subscription: YANG model → XPath filter for the metric (3.5.a), on-change vs periodic mode (3.5.b), frequency in hundredths of a second optimized for the dashboard (3.5.c), dial-out receiver with kvGPB over grpc-tcp (3.5.d), and TLS/mTLS on the stream (3.5.e). Telegraf receives and stores the stream in InfluxDB; Grafana renders it — the TIG stack.

---
