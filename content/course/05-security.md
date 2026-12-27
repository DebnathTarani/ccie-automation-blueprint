# Domain 5.0 — Security (15%)

Leverage OWASP secure coding practices, create a CSR with OpenSSL and secure a web application, use OAuth2+ tokens, use a secret management system, and secure a REST API with tokens/headers/secrets. 15% of the exam.

> **Shared scenario:** Acme Corp hardens its automation platform against a security review. A CTO email and chat transcripts evolve question-by-question: OWASP practices across the codebase, a CSR for the web app's TLS, OAuth2+ tokens for API access, a secret store for credentials, and a secured REST API. Several answer options will look plausible — resolve them by combining the scenario with the business and technical requirements, not by recall.

---

## Topic 5.1 — Leverage OWASP secure coding practices

Mental model: the client side is untrusted and the server side is the only trusted system, so every input is validated on the server and every failure denies by default. The six OWASP subtopics are one checklist applied six ways: validate, authenticate with salted hashes, authorize centrally, use strong crypto correctly, log without leaking, and never fall back from TLS.

The OWASP Secure Coding Practices checklist is the canonical baseline for secure code, and topic 5.1 tests applying its six lettered subtopics — 5.1.a input validation, 5.1.b authentication/password management, 5.1.c access control, 5.1.d cryptographic practices, 5.1.e error handling/logging, 5.1.f communication security — to scenario requirements. You must know what each subtopic mandates, recognize insecure patterns, and map requirements to the correct subtopic. The scenario is Acme Corp hardening its platform after a security review.

*Why it matters:* Module 1 items are single-choice (which practice is violated), multiple-answer (which practices are correct), drag-and-drop matching (subtopic to requirement), and matrix tables (requirement to subtopic). Module 2 tasks are hands-on hardening of login endpoints and validation code.

### Key concepts

- **OWASP Secure Coding Practices checklist** — The canonical, tool-agnostic security checklist whose sections include the six areas the v1.2 blueprint cuts out as 5.1.a–f (the checklist has additional sections beyond the exam subset); the exam tests these requirements, not vendor advice. *(tool: OWASP)*
- **5.1.a Input validation** — Conduct all validation on a trusted system (server-side); every validation failure rejects the input; add controls if hazardous input must be allowed. This prevents injection and overflow attacks.
- **5.1.b Authentication & password management** — Require auth for non-public resources on a trusted system via centralized controls; fail securely; salted one-way hashes (not MD5); credentials only via HTTP POST over an encrypted connection; MFA for high-value accounts; failures must not reveal which field was wrong.
- **5.1.c Access control** — One site-wide authorization component for every route; access controls fail securely (error or missing check = deny); access restricted to authorized users only.
- **5.1.d Cryptographic practices** — Crypto modules fail securely; approved algorithms from trusted implementations, protect secrets, fail securely (certificate domain-name validity sits under Communication security; AES-GCM preference is modern crypto-storage guidance, SHA-256+ for integrity).
- **5.1.e Error handling & logging** — No stack-trace/debug info to clients; generic messages; security errors deny by default; log success+failure of security events on a trusted system; restrict log access; hash-validate log integrity.
- **5.1.f Communication security** — Failed TLS must never fall back to insecure; TLS for all authenticated/sensitive content; a single standard TLS implementation configured appropriately.
- **Trust boundary, hashing vs encryption (60-second primer)** — The client/network side is UNTRUSTED; only code/data on the server (trusted system) counts. Hashing is one-way (passwords: salted + slow hashes like Argon2id first choice, scrypt if unavailable, bcrypt legacy-only (work factor 10+), PBKDF2-HMAC-SHA256 at 600k where FIPS compliance is required). Encryption is reversible with a key (confidentiality); never encrypt passwords you could hash, and never hash data you must recover.

### Installation & setup — passlib + bcrypt

1. **Install passlib and bcrypt (pip)**

```bash
python3 -m pip install --user passlib bcrypt
```

*passlib is the official password-hashing library (PyPI: passlib); bcrypt is its recommended salted-hash backend (PyPI: bcrypt)*

2. **Verify**

```bash
python3 -c "import passlib, bcrypt; print(passlib.__version__, bcrypt.__version__)"
```

*both imports must succeed — that proves the salted one-way hash toolchain is ready*


### Installation & setup — Bandit

1. **Install Bandit (pip)**

```bash
python3 -m pip install --user bandit
```

*official distribution: PyPI (pycqa/bandit) — the security linter for Python code*

2. **Verify**

```bash
bandit --version
```

*prints the installed version*

3. **Audit your module**

```bash
bandit -r acme_app/
```

*reports BXXX findings such as hardcoded passwords, unsalted hashing, or flask=True*


### How the checklist works: six subtopics at a glance

The OWASP Secure Coding Practices Quick Reference Guide is a numbered checklist of mandatory practices. Every Domain 5.1 item reduces to recognizing which subtopic a scenario requirement or defect belongs to, and what the checklist mandates there.
**The six v1.2 subtopics and their core requirements**

| Subtopic | What the checklist requires | What breaks without it | Insecure pattern to reject |
|---|---|---|---|
| 5.1.a Input validation | Validate on a trusted system; reject on failure; add controls for hazardous input | Injection and overflow attacks succeed | Relying on client-side checks; concatenating user input into SQL or os.system() |
| 5.1.b Authentication & password management | Require auth; centralized; fail securely; salted one-way hashes (not MD5); credentials via POST over TLS; MFA | Enumeration, brute-force, credential theft | Unsalted MD5/SHA-1 hashes; "Invalid username" vs "Invalid password" messages (account enumeration) |
| 5.1.c Access control | Single site-wide authz component; fail securely; restrict to authorized users | Privilege escalation, bypassed routes | Per-route ad-hoc checks; allowing access when the authz service errors |
| 5.1.d Cryptographic practices | Crypto fails securely; strong algorithms (AES-GCM, SHA-256+); validate certs incl. hostname | Downgrade attacks, forged certs | verify=False in requests; MD5/SHA-1 for integrity checks |
| 5.1.e Error handling & logging | No stack traces; generic messages; deny by default; log success+failure on a trusted system; restrict access; hash-validate integrity | Information disclosure, untraceable incidents | Returning traceback.format_exc() in HTTP 500 responses |
| 5.1.f Communication security | TLS always; no insecure fallback; single standard TLS implementation | Credential interception, session hijacking | Falling back to plaintext HTTP when the TLS handshake fails |
In the exam scenario, Acme Corp's CTO email lists review findings — a login endpoint that reveals which credential field was wrong, an API falling back to HTTP when TLS fails, and a token committed to source. Each finding maps to exactly one subtopic, which is what the matrix item (D5-Q14 style) drills.
> **Tip:** Learn the six subtopic names in order. Nearly every 5.1 item is a mapping exercise: a requirement or defect on one side, a subtopic on the other.

### 5.1.a Input validation: validate on the trusted system, reject failures

The checklist requires: validation on a trusted system (server-side), rejection on every validation failure, and controls around hazardous input if it must be allowed. Client-side validation is UX, not security — an attacker posts directly to your API. This is the primary defense against injection and overflow attacks.
*Insecure: user input interpolated straight into a shell command* (python)

```python
import os

def show_interface(name):                      # name comes from the HTTP request
    os.system(f"show interface {name}")        # name = 'gig0/1; rm -rf /' -> injection
```
*Secure: server-side validation with an allowlist, parameterized queries* (python)

```python
import re

KNOWN_INTERFACES = {"gig0/1", "gig0/2", "port-channel1"}

def show_interface(name):
    # 5.1.a: validate on the TRUSTED system; allowlist beats blocklist
    if not re.fullmatch(r"[A-Za-z0-9_./-]{1,64}", name):
        raise ValueError("invalid interface name")   # every validation failure REJECTS
    if name not in KNOWN_INTERFACES:
        raise ValueError("unknown interface")
    return run_show(name)                            # device API call (SDK-based)

def lookup_site(site_name, cur):
    # parameterized query — never string-format SQL with user input
    cur.execute("SELECT id FROM sites WHERE name = %s", (site_name,))
    return cur.fetchone()
```
Exam angle: matrix rows like "reject malformed input" map to input validation, and "all validation failures should result in input rejection" is correct (D5-Q2 option D). Input concatenated into a command or query is always an input-validation violation.

### 5.1.b Authentication & password management: fail securely, salted hashes

Authentication must be required for all non-public resources, enforced on a trusted system via centralized controls, and must fail securely. Passwords are stored as salted one-way hashes — MD5 is explicitly forbidden. Credentials travel only in an HTTP POST body over an encrypted connection, high-value accounts require MFA, and failure responses must not indicate which part of the credentials was incorrect.
*Insecure: MD5 hashes and field-specific error messages* (python)

```python
import hashlib

def check_login(username, password):
    if username not in USERS:
        return "Invalid username"            # reveals WHICH field failed -> enumeration
    if hashlib.md5(password.encode()).hexdigest() != USERS[username]:
        return "Invalid password"            # MD5: fast + unsalted -> brute-forceable
    return "welcome"
```
*Secure: salted one-way hash, generic message, failures logged* (python)

```python
import hashlib, hmac, os, logging

logging.basicConfig(filename="./logs/auth_audit.log", level=logging.INFO)

def store_password(password):
    # salted one-way hash: PBKDF2-HMAC-SHA256, 600k iterations (current OWASP guidance) — never MD5
    salt = os.urandom(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode(), salt, 600_000)
    return f"pbkdf2_sha256${salt.hex()}${digest.hex()}"

def check_login(username, password):
    # credentials arrive via HTTPS POST body only (encrypted connection)
    stored = USERS.get(username)              # centralized lookup on the trusted system
    if stored is None:
        logging.info("auth_failure: unknown user")
        return "Invalid username and/or password"   # generic — no field disclosure
    _, salt_hex, digest_hex = stored.split("$")
    digest = hashlib.pbkdf2_hmac("sha256", password.encode(), bytes.fromhex(salt_hex), 600_000)
    if not hmac.compare_digest(bytes.fromhex(digest_hex), digest):
        logging.info("auth_failure: bad password")
        return "Invalid username and/or password"
    logging.info("auth_success: %s", username)
    return issue_session_token(username)      # MFA step for high-value accounts
```
Exam angle: D5-Q1 asks which practice is violated when a login error reveals which credential field was wrong — authentication and password management, because the checklist forbids indicating which part was incorrect. The matrix row "use salted one-way password hashes" maps here too.

### 5.1.c Access control & 5.1.d Cryptographic practices

Access control uses one site-wide authorization component so no route can skip the check; controls fail securely (an error denies access, never allows it), and access is restricted to authorized users only. Cryptographic practices require crypto modules that fail securely, strong algorithms (authenticated AES-GCM, SHA-256+ for integrity), and certificate validation including hostname verification.
*5.1.c Secure: one central authorization component that fails securely* (python)

```python
from functools import wraps

def requires_role(role):
    def decorate(fn):
        @wraps(fn)
        def wrapper(*args, **kwargs):
            try:
                allowed = authz.check(current_user(), role)   # SINGLE site-wide component
            except Exception:
                return deny("403")                # authz check ERRORED -> deny by default
            if not allowed:
                return deny("403")                # fail-secure: default-deny, not default-allow
            return fn(*args, **kwargs)
        return wrapper
    return decorate

@requires_role("automation-admin")
def delete_site(site_id):
    return destroy(site_id)
```
*5.1.d Insecure vs Secure certificate handling* (python)

```python
# INSECURE: verification disabled + weak hash for integrity
import ssl, requests, hashlib
try:
    requests.get(url, verify=False, timeout=10)      # accepts ANY cert (expired, forged, wrong host)
except Exception:
    pass
hashlib.md5(payload).hexdigest()             # MD5 integrity is trivially forgeable

# SECURE: certificates validated incl. hostname; strong integrity hash.
# NOTE: requests' verify= takes a BOOL or a CA-BUNDLE PATH — passing an
# SSLContext object raises TypeError. Use verify=True / a bundle path, or a
# custom HTTPAdapter backed by urllib3.PoolManager(ssl_context=ctx).
ctx = ssl.create_default_context()            # modern TLS defaults, verification ON
ctx.check_hostname = True                     # hostname verification is mandatory
ctx.verify_mode = ssl.CERT_REQUIRED
session = requests.Session()
session.verify = "/etc/ssl/certs/ca-certificates.crt"  # CA bundle path (distro-dependent; True = certifi bundle)
hashlib.sha256(payload).hexdigest()           # SHA-256+ for integrity
```
Exam angle: match items pair "single authz component; fail securely; restrict to authorized users" with access control and "crypto fails securely; strong algorithms; validate certs" with cryptographic practices (D5-Q3). An authz check that returns success on error is the classic fail-secure violation.

### 5.1.e Error handling & logging + 5.1.f Communication security

Error handlers must never expose stack traces to clients — generic messages to clients, details logged server-side. Security errors deny access by default. Log success and failure of security events on a trusted system, restrict log access, and hash-validate log integrity. Communication security requires TLS for all authenticated/sensitive content, one standard TLS implementation, and — the headline rule — no fallback from failed TLS to insecure.
*5.1.e Insecure: stack trace shipped to the client* (python)

```python
import traceback
from flask import Flask, render_template

@app.route("/sites/<name>")
def get_site(name):
    try:
        return render_template("site.html", site=query_site(name))
    except Exception as e:
        return str(traceback.format_exc())    # INTERNAL paths, SQL, code — disclosure
```
*5.1.e Secure: generic client error, full detail logged on trusted system* (python)

```python
import logging
from flask import Flask, jsonify

logging.basicConfig(filename="./logs/audit.log", level=logging.INFO)
app = Flask(__name__)

@app.errorhandler(Exception)
def handle_error(exc):
    logging.exception("internal error")           # full detail -> log only (trusted system)
    return jsonify(error="request failed"), 500   # generic message to client, NO stack trace
```
*5.1.f Secure: TLS everywhere, never fall back to insecure* (python)

```python
import requests

def fetch(url):
    # allow_redirects=False: inspect the redirect ourselves so a downgrade to
    # plaintext is refused BEFORE any plaintext request is followed.
    resp = requests.get(url, verify="/etc/ssl/certs/ca-certificates.crt",
                        allow_redirects=False, timeout=10)
    if resp.is_redirect:
        location = resp.headers.get("Location", "")
        if not location.startswith("https://"):
            raise RuntimeError("TLS downgrade in redirect; fallback forbidden")
    elif resp.url.startswith("http://"):
        raise RuntimeError("TLS required; insecure fallback forbidden")
    return resp
# nginx: the :80 vhost only 301-redirects to https; no plaintext service is ever served
```
Exam angle: D5-Q2 includes "failed TLS connections should not fall back to an insecure connection" (correct) and stack-trace display in error handlers (wrong). Match rows pair "no stack traces; deny by default; log on trusted system" with error handling and "TLS always; no insecure fallback" with communication security.

### Common pitfalls & exam tips

- MD5 or unsalted password hashes — use salted one-way hashes (PBKDF2, bcrypt, Argon2) instead.
- Field-specific auth errors ("invalid password" vs "invalid username") — aids enumeration; return one generic message.
- Stack traces in error responses — generic client messages, details to logs only.
- Authz wrapped in try/except that allows access on error — fail-secure means deny.
- TLS downgrades (retrying over http:// when TLS fails) — forbidden outright.
- Credentials in GET query strings or logs — POST body over TLS only.
- Scattered per-route authz — the checklist wants ONE site-wide component.
> **Warning:** The classic exam trap: options that sound reasonable but contradict the checklist — stack traces for debugging, field-specific auth errors, allow-by-default on authz errors, insecure TLS fallback. If an option sacrifices disclosure or fallback, it is wrong.
- Memorize the six subtopics and their one-line requirements; match/matrix items are pure mapping.
- For "which practice is violated", ask: input? credentials? authorization? crypto? errors/logs? transport? The defect's domain is the answer.
- Three checklist phrases appear in nearly every correct option: 'fail securely', 'reject on validation failure', 'no insecure fallback'.
<details>
<summary>Worked example: which practice is violated by a field-revealing login error?</summary>

Scenario: Acme Corp's login endpoint returns "invalid password" when the password is wrong but "invalid username" when the account does not exist.

Reasoning: the endpoint discloses which credential field was incorrect, letting an attacker enumerate usernames and target brute-force at real accounts. The checklist forbids failure responses from indicating which part of the credentials was incorrect — an auth/password-management requirement.

Answer: Authentication & password management (5.1.b). Fix: the generic message "Invalid username and/or password" plus logging each failure on the trusted system.

</details>
<details>
<summary>Worked example: matrix mapping — requirement to subtopic</summary>

Scenario: a matrix lists four requirements — reject malformed input; use salted one-way password hashes; restrict services to authorized users; never fall back from TLS to insecure — against the six subtopic columns.

Reasoning: malformed input rejection is input validation (5.1.a); salted hashes belong to auth/password management (5.1.b); restricting to authorized users is access control (5.1.c); the TLS fallback prohibition is communication security (5.1.f). Crypto (5.1.d) and error handling/logging (5.1.e) are distractors.

Answer: 5.1.a, 5.1.b, 5.1.c, 5.1.f respectively — one column ticked per row; distractor columns stay unticked.

</details>

### Key takeaways

- Validate on the trusted (server) system with allowlists and reject every failure; parameterized queries and argument lists only — never string-format SQL or shell commands with input.
- Passwords are salted one-way hashes (PBKDF2 600k / bcrypt / Argon2 — never MD5 even salted, fast hashes stay brute-forceable), credentials travel over HTTPS POST, and failure messages stay generic (with a dummy hash on the unknown-user path to blunt timing enumeration).
- One central authorization component that fails securely (deny by default on any error); crypto modules fail securely with cert validation including hostname — requests verify= takes a bool or CA path, never an SSLContext object.
- Clients never see stack traces; log successes and failures on a trusted system, anchor log integrity off-host (hash/HMAC), and never fall back from failed TLS to plaintext.

### Subtopic breakdown

#### 5.1.a — Input validation

The checklist mandates conducting all data validation on a trusted system — the server side of your application — and making every validation failure result in rejection of the input. Client-side validation is user experience, not security: an attacker posts directly to your API and never executes the browser checks you wrote. Validation complements the primary injection defenses (parameterized queries and strict allow-list mapping); it does not replace them (SQL, shell command, LDAP, path traversal) and buffer-overflow attacks. When a requirement demands accepting hazardous input, the checklist says add controls around it rather than abandon validation.
In practice, enforce allowlists — enumerate what is legal instead of banning every illegal variant, which attackers always find. Shape-check identifiers such as hostnames, interface names, and usernames with strict full-match regexes, then pass arguments as structured lists instead of interpolated shell strings so there is no shell parser to exploit. Acme Corp's security review found usernames reaching the database unvalidated and a hostname interpolated into a shell command; both findings map to this subtopic.
*Server-side allowlist validation with structured command arguments* (python)

```python
import re
import subprocess

ALLOWED_HOST = re.compile(r"^(?!-)[a-z0-9.-]{1,64}$")  # leading "-" would be parsed as a ping OPTION

def ping_host(host):
    # 5.1.a: validate on the TRUSTED system (server-side); reject on ANY failure
    if not ALLOWED_HOST.fullmatch(host):
        raise ValueError("invalid hostname")
    # structured argument LIST — no shell string, so there is no shell to exploit
    result = subprocess.run(
        ["ping", "-c", "3", host], capture_output=True, timeout=15, check=False
    )
    return result.stdout.decode()
```
> **Warning:** Client-side validation never substitutes for server-side validation: attackers post directly to the API. If an exam option 'validates input in the browser for performance', it is wrong — validation happens on the trusted system, and every failure rejects the input.

#### 5.1.b — Authentication and password management

Authentication and password management require authentication for all non-public resources, enforced on a trusted system through centralized controls that fail securely. Passwords must be stored as salted one-way hashes with cryptographically strong algorithms — MD5/SHA-1 are unsuitable because they are fast hashes — salting does not rescue a fast hash (the checklist requires strong salted one-way hashes and names no algorithm), making brute-force trivial. Credentials travel only in an HTTP POST body over an encrypted connection, never in a URL query string. High-value accounts require multi-factor authentication, and failure responses must not indicate which part of the credentials was incorrect.
In code, a vetted hashing library like passlib with its bcrypt backend produces salted one-way hashes with the salt embedded in the stored string, so no separate salt column is needed. Every failure — unknown user or wrong password — returns one generic message ('Invalid username and/or password') so attackers cannot enumerate accounts, while each event is logged on the trusted system. The credential arrives via HTTPS POST; the check runs server-side against the centralized credential store.
*Salted one-way hash (bcrypt) with one generic failure message* (python)

```python
from passlib.hash import bcrypt

USERS = {}  # username -> bcrypt hash; salted one-way, salt embedded in the hash

def store_password(password):
    # bcrypt is passlib's recommended backend: salted one-way hash, never MD5/SHA1
    return bcrypt.hash(password)

def check_credentials(username, password):
    # centralized lookup on the trusted system; credentials arrive via HTTPS POST only
    stored = USERS.get(username)
    if stored is None or not bcrypt.verify(password, stored):
        # generic message — NEVER reveal which credential field was wrong (enumeration)
        raise PermissionError("Invalid username and/or password")
    return True

if __name__ == "__main__":
    USERS["netops"] = store_password("Correct-Horse-Battery-9")
    check_credentials("netops", "Correct-Horse-Battery-9")   # success path
```
> **Warning:** Field-specific errors ('invalid username' vs 'invalid password') are the classic exam violation — they enable account enumeration. One generic message for every failure is mandatory, and failures are logged on the trusted system.

#### 5.1.c — Access control

Access control requires a single site-wide component that checks authorization for every route, so no endpoint can skip the check. Access controls must fail securely: if the authorization check errors, or the check is missing, access is denied by default — never allowed. Access to services is restricted to authorized users only, and the check happens on a trusted system. The same pattern is applied to REST APIs in topic 5.5, where one dependency or middleware inherits every route.
The practical shape is one authorization function or middleware that every handler calls, backed by a role matrix or policy store. Two behaviors are always tested: an exception inside the check must produce denial, and an absent or unknown principal must produce denial too. Acme Corp's review found a route whose authorization was wrapped in try/except that returned success on error — the textbook fail-secure violation, mapped to this subtopic.
*One central authorization component that fails closed* (python)

```python
ROLE_MATRIX = {
    "netops": {"read:inventory", "write:inventory"},
    "readonly": {"read:inventory"},
}

def authorize(user, action):
    # ONE site-wide authorization component — every route calls this function
    try:
        allowed = action in ROLE_MATRIX.get(user, set())
    except Exception:
        return False                     # check ERRORED -> deny (fail-secure)
    return allowed                       # unknown user -> deny (default-deny)

def route(handler, user, action):
    if not authorize(user, action):
        return {"error": "forbidden"}, 403   # restricted to authorized users only
    return handler()
```
> **Warning:** Allow-by-default on authorization exceptions is always wrong: deny is the answer when the check errors or is missing. Scattered per-route hand-rolled checks also violate the 'single site-wide component' requirement.

#### 5.1.d — Cryptographic practices

Cryptographic practices require that cryptographic modules fail securely, that strong algorithms are used — authenticated encryption such as AES-GCM and SHA-256 or better for integrity — and that certificates are validated including hostname verification. Legacy hashes MD5 and SHA-1 are forbidden for integrity because collisions are trivially found, and disabling certificate verification accepts forged, expired, or mismatched certificates.
Never invent your own crypto. Use vetted modules — hashlib and hmac from the standard library, ssl for TLS contexts — and configure them explicitly: create_default_context() for verification on, check_hostname set true, verify_mode CERT_REQUIRED. Integrity tags come from HMAC-SHA256 keyed with a secret read from the secret store (topic 5.4). The exam tests recognizing weak-algorithm and verification-disabled options as violations of this subtopic.
*Strong integrity hash and a verification-on TLS context* (python)

```python
import hashlib
import hmac
import ssl

def integrity_tag(payload, key):
    # SHA-256+ for integrity — never MD5/SHA-1 (trivially forgeable collisions)
    return hmac.new(key, payload, hashlib.sha256).hexdigest()

def secure_context():
    # validate certificates INCLUDING hostname verification; verification stays ON
    ctx = ssl.create_default_context()
    ctx.check_hostname = True
    ctx.verify_mode = ssl.CERT_REQUIRED
    return ctx

# requests cannot take an SSLContext as verify= (it expects bool or CA path).
# For a custom context, mount an adapter:
#   from requests.adapters import HTTPAdapter
#   from urllib3 import PoolManager
#   class CtxAdapter(HTTPAdapter):
#       def init_poolmanager(self, *a, **kw):
#           kw['ssl_context'] = secure_context()
#           super().init_poolmanager(*a, **kw)
#   session.mount('https://', CtxAdapter())
```
> **Warning:** verify=False and MD5 are both violations: verification-disabled accepts any certificate, and MD5 integrity is forgeable. Correct options say 'validate certificates including hostname verification' and SHA-256 or better.

#### 5.1.e — Error handling and logging

Error handling and logging require that error handlers never display debugging or stack-trace information to clients — only generic messages — while security-control error handling denies access by default. Security events (success and failure) are logged on a trusted system, log access is restricted, and a cryptographic hash validates log integrity so tampering is detectable. Input-validation, authentication, and access-control failures are all logged.
The practical pattern is: catch the exception server-side, log full detail to a restricted log file, and return one generic response to the client. Integrity validation anchors log integrity OFF-HOST (protected reference digest/HMAC, hash chaining, or append-only storage copied promptly) so an attacker who edits the local log cannot simply recompute the hash. Acme Corp's review found stack traces shipped in error responses — information disclosure that maps to this subtopic, not to input validation.
*Generic client errors, trusted-system logging, hash-validated integrity* (python)

```python
import hashlib
import logging

LOG_PATH = "./logs/security.log"
logging.basicConfig(filename=LOG_PATH, level=logging.INFO)

def audit(event, actor, decision):
    # log SUCCESS + FAILURE of security events on the trusted system
    logging.info("%s|%s|%s", event, actor, decision)

def verify_log_integrity(path=LOG_PATH):
    # cryptographic hash validates log integrity (tamper-evidence)
    with open(path, "rb") as fh:
        return hashlib.sha256(fh.read()).hexdigest()

def client_error():
    # never ship stack traces to clients — generic message only
    logging.exception("request failed")     # full detail -> log (trusted system)
    return {"error": "request failed"}, 500
```
> **Warning:** Stack traces or debug info in client responses violate this subtopic; full detail goes to restricted logs only, and security errors deny access by default.

#### 5.1.f — Communication security

Communication security requires TLS for all authenticated and sensitive content, one standard TLS implementation configured appropriately, and — the headline rule the exam repeats — failed TLS connections must not fall back to an insecure connection. A client that retries over http:// when TLS fails has just accepted a downgrade path for credentials and session data; the checklist forbids it outright.
Enforcement is concrete: refuse any non-https URL before connecting, treat a redirect that lands on http:// as a detected downgrade and raise, and point certificate verification at the system trust store. On the server side, the plaintext vhost only 301-redirects to HTTPS and never serves content. Acme's API falling back to HTTP when TLS failed is exactly this violation.
*TLS-only fetching with downgrade detection and refusal* (python)

```python
import requests

def fetch_secure(url):
    # refuse plaintext up front — there is no insecure path to fall back to
    if not url.startswith("https://"):
        raise ValueError("TLS required; plaintext refused")
    resp = requests.get(url, verify="/etc/ssl/certs/ca-certificates.crt", timeout=10)
    if resp.url.startswith("http://"):
        # a redirect downgraded us — detected and refused, never accepted
        raise RuntimeError("TLS downgrade detected; fallback forbidden")
    return resp
```
> **Warning:** 'Retry over HTTP if TLS fails' is always wrong. The requirements are: TLS for all authenticated/sensitive content, no insecure fallback, and a single standard TLS implementation configured appropriately.


### Hands-on lab task (Module 2 style)

> **Task — Harden Acme's login endpoint:** Acme Corp's security review flagged the login endpoint: it returns "invalid username" or "invalid password" (revealing which field failed), usernames reach the database unvalidated, and passwords are stored with unsalted MD5. Implement a hardened login module: validate usernames with an allowlist pattern, store passwords as salted one-way hashes, return one generic message for every failure, and log each auth event on the trusted system.

```python
import hashlib, hmac, os, re, logging

logging.basicConfig(filename="./logs/auth_audit.log", level=logging.INFO)
USERS = {}  # provisioned by the identity service; hashes only, never plaintext

def validate_username(username):
    # 5.1.a: validate on the trusted system; allowlist pattern; reject on failure
    return bool(re.fullmatch(r"[a-z0-9_]{3,32}", username))

def store_password(password):
    # 5.1.b: salted one-way hash (PBKDF2-HMAC-SHA256) — never MD5
    salt = os.urandom(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode(), salt, 600_000)
    return f"pbkdf2_sha256${salt.hex()}${digest.hex()}"

def login(username, password):
    # credentials arrive via HTTPS POST body only (encrypted connection, 5.1.b/5.1.f)
    if not validate_username(username):
        logging.info("auth_failure: bad username shape")
        return "Invalid username and/or password"   # generic — no field disclosure
    stored = USERS.get(username)
    if stored is None:
        logging.info("auth_failure: unknown user")
        return "Invalid username and/or password"
    _, salt_hex, digest_hex = stored.split("$")
    digest = hashlib.pbkdf2_hmac("sha256", password.encode(), bytes.fromhex(salt_hex), 600_000)
    if not hmac.compare_digest(bytes.fromhex(digest_hex), digest):
        logging.info("auth_failure: bad password")
        return "Invalid username and/or password"
    logging.info("auth_success: %s", username)
    return {"token": os.urandom(16).hex()}          # session token on success

if __name__ == "__main__":
    USERS["netops"] = store_password("Correct-Horse-Battery-9")  # provisioned account
    print(login("attacker;rm", "x"))                 # -> generic rejection message
    print(login("netops", "wrong"))                  # -> generic rejection message
    print(login("netops", "Correct-Horse-Battery-9"))  # -> session token dict
```

*Verification:* python3 auth.py prints the identical generic message 'Invalid username and/or password' for both the malformed username and the wrong password (no field disclosure), then a session dict on success; /var/log/automation/auth_audit.log records all three events; grep -iE 'md5|sha1' auth.py matches ONLY comments (no md5/sha1 CALLS - check with grep -v '^\s*#'); stored hashes are pbkdf2_sha256$<salt>$<digest>, not bare MD5.

### Practice questions (scenario-driven)

**D5-Q1.** *(Topic 5.1 · single-choice)* Which OWASP practice is violated when a login error reveals which credential field was wrong?

- A. Authentication & password management (auth failure responses should not indicate which part was incorrect)
- B. Communication security
- C. Access control
- D. Input validation

<details>
<summary>Answer & explanation</summary>
**A.** Auth failure responses should not indicate which part of the authentication data was incorrect — revealing "invalid password" aids enumeration. This is an authentication/password-management violation.
</details>

**D5-Q2.** *(Topic 5.1 · multiple-answer)* Which are correct OWASP secure-coding practices? (Select all that apply)

- A. Access controls should fail securely
- B. Failed TLS connections should not fall back to an insecure connection
- C. Error handlers should display stack-trace info for debugging
- D. All validation failures should result in input rejection

<details>
<summary>Answer & explanation</summary>
**A, B, D.** Reject on validation failure, fail access controls securely, and never fall back from TLS to insecure. C is wrong — error handlers must NOT display debugging/stack-trace information.
</details>

**D5-Q3.** *(Topic 5.1 · drag-and-drop)* Match each OWASP subtopic to its core requirement:

Options: single authz component; fail securely; restrict to authorized users · validate all data on a trusted system; reject failures · require auth; fail securely; salted hashes; POST over TLS · crypto fails securely; strong algorithms; validate certs · no stack traces; deny by default; log on trusted system · TLS always; no insecure fallback

<details>
<summary>Answer & explanation</summary>
**5.1.a Input validation → validate all data on a trusted system; reject failures; 5.1.b Authentication & password mgmt → require auth; fail securely; salted hashes; POST over TLS; 5.1.c Access control → single authz component; fail securely; restrict to authorized users; 5.1.d Cryptographic practices → crypto fails securely; strong algorithms; validate certs; 5.1.e Error handling & logging → no stack traces; deny by default; log on trusted system; 5.1.f Communication security → TLS always; no insecure fallback.** 5.1.a → validate on trusted system/reject failures; 5.1.b → require auth/fail securely/salted hashes/POST over TLS; 5.1.c → single authz component/fail securely/restrict access; 5.1.d → crypto fails securely/strong algorithms/validate certs; 5.1.e → no stack traces/deny by default/log on trusted system; 5.1.f → TLS always/no insecure fallback.
</details>

**D5-Q14.** *(Topic 5.1 · matrix)* Tick the correct OWASP subtopic for each requirement:

| Requirement | Communication security | Auth & password mgmt | Access control | Crypto | Input validation | Error handling & logging |
|---|---|---|---|---|---|---|
| Reject malformed input |  |  |  |  |  |  |
| Use salted one-way password hashes |  |  |  |  |  |  |
| Restrict services to authorized users |  |  |  |  |  |  |
| Never fall back from TLS to insecure |  |  |  |  |  |  |

<details>
<summary>Answer & explanation</summary>
**Reject malformed input → Input validation; Use salted one-way password hashes → Auth & password mgmt; Restrict services to authorized users → Access control; Never fall back from TLS to insecure → Communication security.** Reject malformed input → input validation; salted hashes → auth & password mgmt; restrict to authorized users → access control; no TLS fallback → communication security.
</details>

> **Summary:** The six OWASP subtopics all converge on the same principles: enforce on a trusted system and fail securely. The exam tests mapping requirements and defects to subtopics (single-choice, match, matrix) and hands-on hardening (generic errors, salted hashes, TLS with no fallback).

---

## Topic 5.2 — Create a CSR with OpenSSL and secure a web application

Mental model: the private key never leaves the server. You prove possession with a CSR (public key plus DN) that a CA signs into a certificate; clients then match the SAN (not CN), verify the chain, and the key/cert pair must match. Generate, inspect, sign, install, verify — in that order.

A Certificate Signing Request (CSR) is a PEM-encoded block containing your public key and distinguished name (DN), submitted to a Certificate Authority (CA) to be signed into an X.509 certificate. Topic 5.2 tests the full workflow with OpenSSL: generate the private key and CSR together with the correct flags (-newkey, -keyout, -out, -subj, SAN via -addext), send the CSR to the provided CA, then install the returned certificate with its private key to secure a web application over TLS and verify the result.

*Why it matters:* Module 1 items are single-choice (which OpenSSL command generates a key and CSR together; what the Common Name specifies), multiple-answer (CSR/certificate facts), and drag-and-drop ordering (generate, send to CA, install). Module 2 tasks are hands-on CSR generation and TLS installation of a web app.

### Key concepts

- **CSR (PKCS#10)** — A PEM block starting with -----BEGIN CERTIFICATE REQUEST----- containing the public key and a distinguished name. It never contains the private key. the exam's provided CA requires CN in the DN; O/OU/C are optional; SAN is added via -addext.
- **Private key** — Generated alongside the CSR by openssl req -newkey and written by -keyout. It never leaves your system or is sent to the CA; protect it with 0600 permissions.
- **Common Name (CN)** — The DN field specifying the hostname/domain the certificate is issued for (e.g. automation.acme.example). The exam CA requires it, but modern clients ignore CN for hostname matching.
- **subjectAltName (SAN)** — The X.509 extension listing the DNS names and IPs a certificate covers. Browsers require SAN since 2017 — a cert without matching SAN entries produces hostname warnings even when CN is correct. Add it with openssl req -addext.
- **OpenSSL req flags** — -newkey rsa:2048 creates a new 2048-bit RSA key; -keyout writes the private key; -out writes the CSR; -subj supplies the DN non-interactively; -nodes skips key encryption; -addext adds extensions such as subjectAltName. *(tool: openssl)*
- **CA signing** — The CA verifies your control of the domain, then signs the CSR's public key and DN into an X.509 certificate with its own key, producing a certificate you install. The CA never sees the private key.
- **Installation** — The signed certificate plus the private key are wired into the web application's TLS configuration: nginx ssl_certificate/ssl_certificate_key, gunicorn --certfile/--keyfile, or uwsgi --https.
- **Verification** — openssl req -text inspects the CSR; openssl x509 -text shows the issued certificate; openssl verify -CAfile checks the chain; comparing certificate and key moduli (RSA only) proves the key pair matches; for other key types compare public keys (openssl x509 -pubkey vs openssl pkey -pubout). *(tool: openssl)*
- **PKI in 60 seconds** — A Certificate Authority signs a certificate binding a name to a public key. TLS: the client verifies the chain to a trusted CA and that the name matches a SAN. The private key never leaves the server; the CSR (public key + DN) is all the CA receives.

### Installation & setup — OpenSSL

1. **Install on Debian/Ubuntu (apt)**

```bash
sudo apt-get install -y openssl
```

*OpenSSL usually ships with the base system; this installs or updates the package*

2. **Install on RHEL/Fedora (dnf)**

```bash
sudo dnf install -y openssl
```

*the openssl package is in every distro repository*

3. **Install on macOS (Homebrew)**

```bash
brew install openssl@3
```

*macOS ships LibreSSL; the Homebrew openssl@3 formula is standard OpenSSL 3.x*

4. **Verify**

```bash
openssl version
```

*prints e.g. OpenSSL 3.x — exam tasks use RSA 2048-bit keys as the minimum*


### Installation & setup — nginx

1. **Install nginx (Debian/Ubuntu)**

```bash
sudo apt-get install -y nginx
```

*RHEL/Fedora: sudo dnf install -y nginx*

2. **TLS setup note**

```nginx
# /etc/nginx/sites-enabled/tls.conf
server {
    listen 443 ssl;
    server_name netops.acme.example;
    ssl_certificate     /etc/nginx/tls/netops.crt;
    ssl_certificate_key /etc/nginx/tls/netops.key;
    ssl_protocols       TLSv1.2 TLSv1.3;
}
```

*pair the CA-signed certificate with the 0600 private key; the HTTP vhost must only 301-redirect (no insecure fallback)*

3. **Verify**

```bash
sudo nginx -t && openssl s_client -connect localhost:443 -servername netops.acme.example </dev/null | head -n 8
```

*config test passes and the handshake shows the issued certificate*


### How it works: key, CSR, certificate

Public Key Infrastructure (PKI) ties a hostname to a public key through an X.509 certificate that a trusted Certificate Authority signs. When Acme Corp's security review required TLS for its automation web app, the engineer's job was to prove control of a private key by sending a CSR to the CA, receive the signed certificate back, and install both artifacts so clients can verify the server's identity on every TLS handshake.
**The three artifacts: contents and secrecy**

| Artifact | Contents | Who sees it |
|---|---|---|
| Private key (PKCS#8 PEM) | The RSA private key generated by -newkey | SECRET — stays on your host (0600), never sent to the CA |
| CSR (PKCS#10 PEM) | Public key + distinguished name (CN required; SAN via -addext) | Safe to send — it carries only public information |
| Certificate (X.509 PEM) | CSR contents + CA signature, validity dates, issuer chain | Public — distributed to clients, installed with the key |
A CSR is signed by your private key, so the CA verifies possession from the CSR signature at submission time (the TLS handshake later proves possession to the client, not the CA). That is why the private key must never leave the host and why the CSR is the only thing transmitted.
> **Tip:** The private key never leaves your system. Exam options claiming the CSR contains the private key are wrong — a CSR carries the PUBLIC key.

### Step-by-step workflow: generate, send, install, verify

1. Generate the private key and CSR together with openssl req — -newkey creates the key, -keyout writes it, -out writes the CSR, -subj supplies the DN non-interactively, -addext adds the SAN extension.
2. Inspect the CSR with openssl req -text — confirm the Common Name and that the embedded public key belongs to your private key.
3. Send the CSR to the provided Certificate Authority (portal, email, or API); the CA verifies domain control and returns a signed X.509 certificate.
4. Install the certificate AND the private key into the web application's TLS configuration (nginx server block or gunicorn/uwsgi flags).
5. Verify: openssl x509 -text shows the issued certificate, openssl verify -CAfile confirms the chain, and the key/cert moduli match.
*Step 1: generate a 2048-bit RSA key + CSR with SAN in one command* (bash)

```bash
openssl req -newkey rsa:2048 -nodes \
  -keyout acme-web.key -out acme-web.csr \
  -subj "/C=US/O=Acme Corp/CN=automation.acme.example" \
  -addext "subjectAltName=DNS:automation.acme.example,DNS:www.acme.example"
# -newkey rsa:2048  -> new 2048-bit RSA private key (2048+ is the exam minimum)
# -keyout           -> private key path          -out -> CSR path
# -subj             -> DN supplied non-interactively (exam CA requires CN; clients match SAN, not CN)
# -addext           -> SAN extension (browsers require SAN, not CN, since 2017)
```

### Code & configuration in practice

*Inspect the CSR, sign it with the CA, then verify the issued certificate* (bash)

```bash
# Inspect CSR anatomy: public key + DN, no private key inside
openssl req -in acme-web.csr -noout -text

# The exam sends the CSR to a PROVIDED CA; in a lab a local CA signs identically:
openssl x509 -req -in acme-web.csr -CA lab-ca.crt -CAkey lab-ca.key \
  -CAcreateserial -out acme-web.crt -days 365 -sha256 \
  -extfile <(printf "subjectAltName=DNS:automation.acme.example")

# Verify the issued certificate and its chain
openssl x509 -in acme-web.crt -noout -subject -ext subjectAltName
openssl verify -CAfile lab-ca.crt acme-web.crt        # -> acme-web.crt: OK
```
*Install cert + key into nginx (TLS only, no insecure fallback)* (text)

```text
server {
    listen 443 ssl;
    server_name automation.acme.example;
    ssl_certificate     /etc/nginx/tls/acme-web.crt;   # CA-signed certificate (public)
    ssl_certificate_key /etc/nginx/tls/acme-web.key;   # private key — 0600, root-owned
    ssl_protocols       TLSv1.2 TLSv1.3;               # single standard TLS implementation
    location / { proxy_pass http://127.0.0.1:8000; }
}
server {
    listen 80;
    server_name automation.acme.example;
    return 301 https://$host$request_uri;              # redirect only — never serve plaintext
}
```
*TLS for gunicorn/uwsgi app servers, plus live-handshake check* (bash)

```bash
# App-server termination (choose ONE termination point — here gunicorn itself):
# gunicorn's TLS flags are --certfile/--keyfile (there is no --cert flag):
gunicorn 'acme_app:app' --bind 0.0.0.0:443 \
  --certfile /etc/nginx/tls/acme-web.crt --keyfile /etc/nginx/tls/acme-web.key
# uwsgi equivalent: --https 443,/etc/nginx/tls/acme-web.crt,/etc/nginx/tls/acme-web.key
# (When nginx terminates TLS instead, gunicorn binds plain HTTP on 127.0.0.1:8000
#  behind proxy_pass — do not enable TLS in both places.)
```
Key/cert mismatch is the most common install failure. Compare the moduli — identical hashes prove the key and certificate are a pair: openssl x509 -in CERT -noout -modulus | openssl sha256 versus openssl rsa -in KEY -noout -modulus | openssl sha256.

### Common pitfalls & troubleshooting

**Symptom, cause, and fix**

| Symptom | Cause | Fix |
|---|---|---|
| Browser shows a certificate warning although the hostname matches CN | No subjectAltName — browsers ignore CN since 2017 | Re-issue the CSR with -addext "subjectAltName=DNS:..." |
| Handshake fails with 'no certificate chain' | Intermediate CA certificate missing from what the server serves | Concatenate leaf + intermediates into the ssl_certificate file |
| TLS handshake error: key/cert mismatch | CSR generated from a different key than the one installed | Compare moduli; regenerate CSR with the installed key |
| CA rejects the CSR | Missing Common Name or malformed DN in -subj | Supply a valid -subj including CN=<hostname> |
| nginx warns 'private key is not passwordless' or perms too open | Key generated encrypted (-nodes omitted) or world-readable | Regenerate with -nodes; chmod 600 the key |
> **Warning:** The most-tested troubleshooting fact: since 2017 clients ignore the Common Name for hostname matching. If a scenario shows a certificate warning on the CORRECT hostname, suspect a missing SAN extension first — not a missing CN.
- Never send the private key to the CA — only the CSR.
- Keep one key pair per certificate; mismatched key/cert pairs fail silently at the handshake.
- Serve the full chain (leaf + intermediates) or clients cannot build trust.
- Check validity dates and hostname (SAN) when verifying an issued certificate.

### Exam tips

- Know the exact command: openssl req -newkey rsa:2048 -keyout KEY.key -out CSR.csr generates a private key and CSR together — it is the canonical exam snippet.
- Distractor commands do different jobs: openssl verify checks certificates, openssl enc encrypts/decrypts, openssl dgst hashes.
- The Common Name (CN) specifies the hostname/domain the certificate is issued for.
- Workflow order is always: generate key + CSR -> send CSR to CA -> install certificate + key.
- Multiple-answer CSR facts: CSR = public key + DN; CN per CA policy; private key never sent; CSR does NOT contain the private key.
<details>
<summary>Worked example: which command generates a private key and CSR together?</summary>

Scenario: Acme's web app needs TLS. An engineer asks which OpenSSL command produces the CSR to send to the CA, and the options include req with -newkey, verify, enc, and dgst.

Reasoning: req is OpenSSL's CSR utility; -newkey makes it generate a fresh RSA private key while -keyout/-out write the key and CSR files. openssl verify validates certificates against a CA file, openssl enc performs symmetric encryption, and openssl dgst computes hashes — none produce a CSR.

Answer: openssl req -newkey rsa:2048 -keyout KEY.key -out CSR.csr. The private key lands in KEY.key (kept secret); the CSR in CSR.csr goes to the CA.

</details>
<details>
<summary>Worked example: CN meaning + workflow order</summary>

Scenario: two items arrive — one asks what the Common Name field specifies, the other asks you to arrange the CSR workflow steps (install cert+key; send CSR to CA; generate key+CSR with openssl req).

Reasoning: CN is a DN field naming the hostname/domain the certificate is issued for — not a passphrase, signing algorithm, or token scope. The workflow is causal: you cannot send a CSR before generating it, and you cannot install the certificate before the CA signs it.

Answer: CN = the hostname/domain the certificate is issued for. Correct order: generate private key + CSR with openssl req -> send the CSR to the Certificate Authority -> install the certificate + private key to secure the web app.

</details>

### Key takeaways

- One command makes key+CSR: openssl req -newkey rsa:2048 -nodes -keyout  # -nodes deprecated since OpenSSL 3.0; current spelling is -noenc -out -subj (CN per the provided CA's policy) -addext SAN — the private key is never sent; SAN is what modern clients match.
- Lab CAs must be created before signing; signing must carry ALL requested SANs (list them in the extfile or copy extensions), and nginx should serve the full chain.
- Verify subject/SAN, chain (openssl verify), and key pairing (RSA modulus match, or generic public-key comparison for other key types).
- Application TLS flags differ by server: gunicorn --certfile/--keyfile; pick ONE termination point (nginx or the app server), never both.

### Subtopic breakdown

#### CSR generation with openssl req

A CSR is generated with openssl req, which can create the private key and the request together in one command: -newkey rsa:2048 mints a new 2048-bit RSA key, -keyout writes the private key to disk, -out writes the CSR, -subj supplies the distinguished name non-interactively, and -addext attaches extensions such as subjectAltName. The -nodes flag leaves the key unencrypted so servers can load it unattended. The private key never leaves your host; only the CSR is sent onward to the CA.
The canonical exam snippet is openssl req -newkey rsa:2048 -keyout KEY.key -out CSR.csr — the option set that produces a private key and CSR together. Distractor commands do different jobs: openssl verify validates certificates against a CA file, openssl enc performs symmetric encryption, and openssl dgst computes hashes; none of them produce a CSR. 2048-bit RSA is the exam's minimum key size.
*The canonical key + CSR generation command* (bash)

```bash
# Canonical exam command: private key + CSR generated together
# Existing-key variant (key already on the server): openssl req -new -key existing.key -out server.csr -subj "..." -addext "subjectAltName=DNS:..."
openssl req -newkey rsa:2048 -nodes \
  -keyout netops.key -out netops.csr \
  -subj "/C=US/O=Acme Corp/OU=Automation/CN=netops.acme.example" \
  -addext "subjectAltName=DNS:netops.acme.example"
# -newkey rsa:2048 -> new 2048-bit RSA key (exam minimum size)
# -nodes          -> no passphrase (servers load the key unattended)
# -keyout/-out    -> private key path / CSR path written together
# -addext         -> SAN extension (browsers match SAN, not CN, since 2017)
# The private key NEVER goes to the CA — only the CSR is sent
ls -l netops.key netops.csr    # both artifacts exist before submission
```
> **Warning:** The CSR never contains the private key — options claiming it does are wrong. The private key stays on your host with 0600 permissions; only the CSR is transmitted to the CA.

#### CSR anatomy & DN fields

A CSR is a PEM-encoded PKCS#10 block beginning with -----BEGIN CERTIFICATE REQUEST----- that carries your public key and distinguished name (plus a version, requested attributes such as SAN extensions, and a signature over the request) (DN). The DN's fields are country (C), organization (O), organizational unit (OU), and Common Name (CN). The Common Name is REQUIRED in a CSR and specifies the hostname/domain the certificate is issued for — for example automation.acme.example. Inspect it with openssl req -text; never expect private key material inside a CSR.
Modern clients — browsers since 2017 — ignore CN for hostname matching and require subjectAltName (SAN) DNS entries instead, added at generation time with -addext "subjectAltName=DNS:...". A certificate whose hostname matches only CN produces browser warnings; that is the most-tested troubleshooting fact in this topic. CN follows the CA's policy (the exam CA requires it) and names the identity, while SAN carries what clients actually match.
*CSR anatomy: DN fields, public key, PEM envelope* (bash)

```bash
# Inspect CSR anatomy: public key + DN — no private key inside
openssl req -in netops.csr -noout -text | head -n 12
# subject        -> DN: C=US, O=Acme Corp, OU=Automation, CN=netops.acme.example
#                   CN (Common Name) is REQUIRED; it names the domain the cert covers
# Public Key     -> the PUBLIC key matching the private key written by -keyout
head -n 1 netops.csr      # -----BEGIN CERTIFICATE REQUEST----- (PKCS#10 envelope)
# SAN is attached at generation time via -addext "subjectAltName=DNS:..."
# Verify the pairing: CSR public-key modulus must equal the private key modulus
openssl req  -in netops.csr -noout -modulus | openssl sha256
openssl rsa  -in netops.key -noout -modulus | openssl sha256
```
> **Warning:** CN is required in the CSR but browsers ignore it since 2017 — SAN via -addext is what clients match. A certificate warning on the CORRECT hostname almost always means a missing SAN, not a missing CN.

#### CA signing workflow

The CA verifies that you control the domain named in the CSR, then signs the CSR's public key and DN into an X.509 certificate with its own private key — producing a certificate carrying validity dates, an issuer chain, and the CA's signature over your public material. In the exam, the CSR is submitted to a PROVIDED Certificate Authority (portal, email, or API). In a lab, a local CA signs identically with openssl x509 -req. The CA never sees your private key.
The workflow is causal and always ordered: generate key + CSR with openssl req, send the CSR to the CA, then install the returned certificate together with the private key into the web application. You cannot send a CSR before generating it, and you cannot install a certificate before the CA signs it — drag-and-drop ordering items test exactly this sequence.
*The CA signs the CSR into an X.509 certificate* (bash)

```bash
# In the exam: submit the CSR to the PROVIDED CA (portal/email/API)
# Lab stand-in for that CA: sign the CSR into an X.509 certificate
openssl x509 -req -in netops.csr \
  -CA lab-ca.crt -CAkey lab-ca.key -CAcreateserial \
  -out netops.crt -days 365 -sha256

# The issued certificate: subject = your DN, issuer = the CA
openssl x509 -in netops.crt -noout -subject -issuer -dates
# subject=O=Acme Corp, CN=netops.acme.example   issuer=CN=lab-ca
# notBefore/notAfter = the validity window the CA granted
```
> **Warning:** Never send the private key to the CA — only the CSR. The CA signs public material; your possession of the private key is proven later at the TLS handshake.

#### Installing certificate + key for TLS

Installation wires the signed certificate AND the private key into the web application's TLS configuration: nginx ssl_certificate/ssl_certificate_key, or gunicorn --certfile/--keyfile and uwsgi --https for app servers. The private key must be protected — 0600 permissions, owned by root — while the certificate is public and can be distributed freely. Serve the full chain (leaf plus intermediates) or clients cannot build trust to the root.
The plaintext vhost only 301-redirects to HTTPS — it never serves content, satisfying the no-insecure-fallback rule from topic 5.1.f. After reload, prove the handshake with openssl s_client: the served certificate must show the right issuer and SAN entries. Key/cert mismatch is the most common install failure — compare moduli when a handshake silently fails.
*Key permissions, nginx TLS wiring, and a live handshake check* (bash)

```bash
# Protect the private key first: owner-only, root-owned
sudo mkdir -p /etc/nginx/tls
sudo cp netops.key netops.crt /etc/nginx/tls/
sudo chmod 600 /etc/nginx/tls/netops.key      # private key: never world-readable
sudo chown root:root /etc/nginx/tls/netops.key

# Wire cert + key into nginx; the HTTP vhost only redirects (no plaintext service)
# ssl_certificate     /etc/nginx/tls/netops.crt;   (public)
# ssl_certificate_key /etc/nginx/tls/netops.key;   (secret, 0600)
# ssl_protocols       TLSv1.2 TLSv1.3;             (single standard TLS implementation)
sudo nginx -t && sudo systemctl reload nginx
openssl s_client -connect netops.acme.example:443 \
  -servername netops.acme.example </dev/null | head -n 12   # served cert: issuer + SAN
```
> **Warning:** Key/cert mismatch fails silently at the handshake. Compare moduli: hash openssl x509 -noout -modulus against openssl rsa -noout -modulus — identical hashes prove the pair matches.

#### Verification with openssl x509/verify

Verification proves three things: the issued certificate's facts (subject, issuer, validity dates, SAN), its chain against the CA that signed it (openssl verify -CAfile), and that the private key and certificate are a matching pair (identical modulus hashes). A live openssl s_client handshake then shows what clients actually receive — issuer and SAN included. Together these checks close the workflow after installation.
openssl x509 -text displays certificate contents and openssl verify confirms the chain; openssl req -text inspects the CSR. Distractor commands: openssl enc encrypts and decrypts, openssl dgst hashes. Verification is the final exam step — the scenario often asks you to confirm the certificate and key pairing after installation, or to diagnose a browser warning.
*The full verification suite after installation* (bash)

```bash
# 1) Issued-certificate facts: subject, issuer, validity dates, SAN
openssl x509 -in netops.crt -noout -subject -issuer -dates -ext subjectAltName

# 2) Chain validation against the signing CA
openssl verify -CAfile lab-ca.crt netops.crt        # -> netops.crt: OK

# 3) Key/cert pairing — identical modulus hashes prove a matching pair
openssl x509 -in netops.crt -noout -modulus | openssl sha256
openssl rsa  -in netops.key -noout -modulus | openssl sha256

# 4) What clients see on the wire
openssl s_client -connect netops.acme.example:443 \
  -servername netops.acme.example </dev/null | head -n 8
```
> **Warning:** A certificate warning on the CORRECT hostname is almost always a missing SAN extension, not a missing CN — re-issue the CSR with -addext "subjectAltName=DNS:..." first.


### Hands-on lab task (Module 2 style)

> **Task — Issue and verify a TLS certificate for Acme's web app:** Acme Corp's automation web app must serve TLS after the security review. A lab CA (lab-ca.crt/lab-ca.key) stands in for the exam's provided Certificate Authority. Generate a 2048-bit RSA private key and a CSR for automation.acme.example with the correct SAN, inspect the CSR, obtain the signed certificate from the CA, verify the chain and the key/cert pairing, and write the nginx TLS lines that install them.

```bash
# Step 0 — create the lab CA (the exam's PROVIDED CA did this for you):
openssl req -x509 -newkey rsa:2048 -nodes -days 3650 \
  -keyout lab-ca.key -out lab-ca.crt -subj "/CN=acme-lab-ca"

# Step 1 — private key + CSR with SAN, one command (exam CA requires CN in the DN; clients match SAN)
openssl req -newkey rsa:2048 -nodes \
  -keyout acme-web.key -out acme-web.csr \
  -subj "/C=US/O=Acme Corp/CN=automation.acme.example" \
  -addext "subjectAltName=DNS:automation.acme.example,DNS:www.acme.example"

# Step 2 — inspect the CSR: public key + DN only, no private key inside
openssl req -in acme-web.csr -noout -text | head -n 12

# Step 3 — the CA signs the CSR (exam: submit to the provided CA; lab: local CA)
openssl x509 -req -in acme-web.csr -CA lab-ca.crt -CAkey lab-ca.key \
  -CAcreateserial -out acme-web.crt -days 365 -sha256 \
  -extfile <(printf "subjectAltName=DNS:automation.acme.example,DNS:www.acme.example")  # BOTH SANs from the CSR

# Step 4 — verify the issued certificate and that key and cert are a matching pair
openssl x509 -in acme-web.crt -noout -subject -ext subjectAltName
openssl verify -CAfile lab-ca.crt acme-web.crt        # -> acme-web.crt: OK
[ "$(openssl x509 -in acme-web.crt -noout -modulus | openssl sha256)" = \
  "$(openssl rsa  -in acme-web.key -noout -modulus | openssl sha256)" ] && echo "key/cert match"

# Step 5 — install cert + key in nginx (key: chmod 600, root-owned)
# ssl_certificate     /etc/nginx/tls/acme-web.crt;
# ssl_certificate_key /etc/nginx/tls/acme-web.key;
# Generic (any key type) pairing check: compare public keys instead of RSA modulus:
#   openssl x509 -in acme-web.crt -noout -pubkey  vs  openssl pkey -in acme-web.key -pubout
```

*Verification:* openssl req -in acme-web.csr -noout -text shows a PEM CSR whose subject contains CN=automation.acme.example and a public key (no private key material); openssl verify -CAfile lab-ca.crt acme-web.crt prints 'acme-web.crt: OK'; the modulus hash comparison prints 'key/cert match'; acme-web.key is mode 0600 and the CSR (not the key) is what was sent to the CA.

### Practice questions (scenario-driven)

**D5-Q4.** *(Topic 5.2 · single-choice)* Which OpenSSL command generates a private key and a CSR together?

- A. openssl verify CSR.csr
- B. openssl req -newkey rsa:2048 -keyout KEY.key -out CSR.csr
- C. openssl enc -aes-256-cbc
- D. openssl dgst -sha256

<details>
<summary>Answer & explanation</summary>
**B.** openssl req -newkey rsa:2048 -keyout KEY.key -out CSR.csr generates a 2048-bit RSA private key and a CSR in one command. verify checks a cert, enc encrypts, dgst hashes — none produce a CSR.
</details>

**D5-Q5.** *(Topic 5.2 · multiple-answer)* Which are correct CSR/certificate facts? (Select all that apply)

- A. The CSR contains the private key
- B. The private key is kept secret and never sent to the CA
- C. The provided (exam) CA requires a CN in the CSR DN; clients match the SAN
- D. A CSR contains the public key and a distinguished name

<details>
<summary>Answer & explanation</summary>
**B, C, D.** A CSR is public key + DN and never contains the private key (that stays secret and is never sent). The exam CA requires CN in the DN, but modern clients match SAN — CN is CA policy, not a PKCS#10 requirement.
</details>

**D5-Q6.** *(Topic 5.2 · drag-and-drop)* Arrange the CSR/certificate workflow in correct order:

```
[ ] Send the CSR to the Certificate Authority
[ ] Install the certificate + key to secure the web app (TLS)
[ ] Generate a private key + CSR with openssl req
```

<details>
<summary>Answer & explanation</summary>
**Generate a private key + CSR with openssl req → Send the CSR to the Certificate Authority → Install the certificate + key to secure the web app (TLS).** Correct order: generate key + CSR → send CSR to the CA → install the certificate + key. The CA signs the CSR into a certificate, which you then install to secure the app.
</details>

**D5-Q15.** *(Topic 5.2 · single-choice)* What does the Common Name (CN) field in a CSR specify?

- A. The hostname/domain the certificate is issued for
- B. The token scope
- C. The private key passphrase
- D. The CA's signing algorithm

<details>
<summary>Answer & explanation</summary>
**A.** The Common Name (CN) specifies the hostname/domain the certificate is issued for. It is not a passphrase, signing algorithm, or token scope.
</details>

> **Summary:** openssl req -newkey generates the private key and CSR together; the CSR (public key + DN with CN (per CA policy) and SAN) goes to the CA, which returns a signed X.509 certificate. You install the certificate with the private key into the web app's TLS configuration and verify the chain, hostname SAN, and key/cert pairing.

---

## Topic 5.3 — Use OAuth2+ to obtain an authentication token

Mental model: three roles, two destinations. The client authenticates only to the authorization server and receives a short-lived scoped access token; that token — never the secret, never a refresh token — is presented to resource servers. Client-credentials machines re-request a fresh token on expiry; refresh tokens belong to authorization-code flows.

OAuth2+ (OAuth 2.0) is an authorization framework in which a client obtains a short-lived access token from an authorization server and presents that token to a resource server in the Authorization: Bearer header. Topic 5.3 tests the three roles (client, authorization server, resource server), the grant types (client credentials, authorization code, refresh token), token anatomy (access vs refresh token, scope, expiry), and real flows including refresh-on-401.

*Why it matters:* Module 1 items are single-choice (what the client presents to the resource server; what authenticates the client to the authorization server) and multiple-answer (token facts). Module 2 tasks are hands-on wiring of client-credentials flows in requests-based Python.

### Key concepts

- **Authorization server** — The identity provider that issues tokens. It authenticates the client (client_id + client_secret) or the user (authorization code) and exposes the token endpoint — the only place credentials are sent. *(tool: OAuth2)*
- **Resource server** — The API that hosts protected resources. It validates the access token and its scope on every request, answering 401 for missing/invalid/expired tokens and 403 for insufficient scope. *(tool: OAuth2)*
- **Client** — The application (e.g. Acme's automation client) that holds client_id and client_secret. The secret authenticates to the authorization server only — it is never presented to the resource server. *(tool: OAuth2)*
- **Client credentials grant** — The machine-to-machine grant: the client POSTs grant_type=client_credentials with its client_id, client_secret, and requested scope to the token endpoint and receives an access token. No human is involved. *(tool: OAuth2)*
- **Authorization code grant** — The user-consented grant: the identity provider redirects back with a code, which the client exchanges at the token endpoint for an access token (typically with a refresh token). Used when a human authorizes an application's access. *(tool: OAuth2)*
- **Refresh token grant** — Exchanges a long-lived refresh_token for a fresh access token when the previous one expires. Refresh tokens are long-lived and stored securely; access tokens are short-lived. *(tool: OAuth2)*
- **Access token anatomy** — A bearer string with an associated scope (which operations it permits) and expiry (expires_in seconds). It is presented as Authorization: Bearer <token> — never in a URL query string. *(tool: OAuth2)*
- **Refresh-on-401 pattern** — Reactive refresh: when the resource server rejects an expired token with 401, the client fetches a new token and retries once. Proactive refresh (before expiry) avoids the failed round-trip entirely. *(tool: OAuth2)*

### Installation & setup — requests + Authlib

1. **Install requests and Authlib (pip)**

```bash
python3 -m pip install --user requests authlib
```

*Authlib (PyPI name 'Authlib') is the OAuth/OIDC library from authlib.org; requests performs the HTTP calls. Client-credentials flows can also be built with raw requests alone*

2. **Verify**

```bash
python3 -c "import requests, authlib; print(requests.__version__, authlib.__version__)"
```

*both imports must succeed*


### Installation & setup — curl

1. **Install curl**

```bash
sudo apt-get install -y curl
```

*RHEL/Fedora: sudo dnf install -y curl; macOS: brew install curl*

2. **Verify**

```bash
curl --version | head -n 1
```

*curl exercises the token endpoint directly during lab work*


### How it works: three roles, one token

OAuth2+ separates identity from resources. The client authenticates to the authorization server once, receives a short-lived scoped access token, and then presents that token on every API call. Acme Corp's scenario wires its automation client to a Cisco API this way: the secret proves who the client is, the token proves what it may do.
**Roles and responsibilities**

| Role | Responsibility | Credentials it holds |
|---|---|---|
| Client | Requests tokens; presents the access token to APIs | client_id + client_secret (from the secret store, topic 5.4) |
| Authorization server | Authenticates the client/user; issues scoped tokens | Signing keys; the token endpoint |
| Resource server | Validates token + scope per request; 401/403 on failure | Token validation (introspection or local signature check) |
> **Tip:** Two destinations, two credentials: client_secret goes ONLY to the authorization server (token endpoint); the access token goes ONLY to the resource server (Authorization header). Swap them and both roles break.

### Grant types

- Client credentials grant — machine-to-machine. The automation client POSTs its client_id, client_secret, and the minimum scope it needs; it receives an access token. This is the grant Acme uses and the one Module 2 tasks build.
- Authorization code grant — a human authorizes the application; the identity provider returns a code that the client exchanges at the token endpoint for an access token (usually with a refresh token).
- Refresh token grant — exchanges a long-lived refresh_token (issued at the authorization server's discretion — in modern practice with authorization-code flows) for a new access token. NOTE: a client-credentials response SHOULD NOT include a refresh token (RFC 6749 §4.4.3) — machine clients simply re-request a new access token with their client credentials.
*Token request to the authorization server (client credentials grant)* (bash)

```bash
curl -s https://auth.acme.example/oauth2/token \
  -d grant_type=client_credentials \
  -d client_id=acme-automation \
  -d client_secret="$ACME_CLIENT_SECRET" \
  -d scope=read:inventory
# -> {"access_token":"AT-9f3a1c7e2b","token_type":"Bearer",
#     "expires_in":3600,"scope":"read:inventory"}
# Request the MINIMUM scope needed — over-granting widens the blast radius of a stolen token.

# Many authorization servers instead require HTTP Basic client authentication
# at the token endpoint (the AS dictates; RFC 6749 permits both forms):
#   curl -s -u "$CLIENT_ID:$CLIENT_SECRET" https://auth.../oauth2/token \
#     -d grant_type=client_credentials -d scope=read:inventory
```
How the exam asks about it: D5-Q16 asks what authenticates the client to the authorization server — client_id + client_secret under the client credentials grant. The access token is never used to authenticate to the authorization server; it is presented to the resource server.

### Real flow in Python: fetch, present, refresh on 401

A production-shaped client caches the token until it expires, presents it as a Bearer header, and refreshes reactively when the resource server answers 401. The client_secret comes from the secret store (topic 5.4), never from source.
*OAuth2+ client-credentials client with refresh-on-401* (python)

```python
import time
import requests

AUTH_URL = "https://auth.acme.example/oauth2/token"       # authorization server
RESOURCE_URL = "https://api.acme.example/v1/inventory"   # resource server

class OAuth2Client:
    def __init__(self, client_id, client_secret, scope="read:inventory"):
        self.client_id = client_id
        self.client_secret = client_secret   # injected from the secret store (topic 5.4)
        self.scope = scope                   # minimum scope — no over-granting
        self._token = None
        self._expires_at = 0.0

    def fetch_token(self):
        resp = requests.post(AUTH_URL, data={
            "grant_type": "client_credentials",
            "client_id": self.client_id,
            "client_secret": self.client_secret,
            "scope": self.scope,
        }, timeout=10)
        resp.raise_for_status()               # invalid_client / unauthorized_client fail here
        payload = resp.json()
        self._token = payload["access_token"]             # short-lived bearer token
        self._expires_at = time.time() + payload.get("expires_in", 3600)
        return payload

    def call_resource(self, path="/devices"):
        if self._token is None or time.time() >= self._expires_at:
            self.fetch_token()                 # proactive re-request before expiry (client-credentials: no refresh token exists)
        headers = {"Authorization": f"Bearer {self._token}"}
        resp = requests.get(f"{RESOURCE_URL}{path}", headers=headers, timeout=10)
        if resp.status_code == 401:            # reactive refresh: resource server saw expiry
            self.fetch_token()
            headers = {"Authorization": f"Bearer {self._token}"}
            resp = requests.get(f"{RESOURCE_URL}{path}", headers=headers, timeout=10)
        resp.raise_for_status()
        return resp.json()
```
The token is presented in the header only. A query string would be logged by proxies, servers, and browser history — the exam repeatedly tests header presentation as the correct pattern.

### Token anatomy & security pitfalls

**Access token vs refresh token**

| Property | Access token | Refresh token |
|---|---|---|
| Purpose | Presented to the resource server (API calls) | Exchanged at the authorization server for a new access token |
| Lifetime | Short-lived (minutes/hours, expires_in) | Long-lived |
| Scope | Scoped — limits which operations are permitted | Same scope lineage |
| On expiry | 401 from the resource server -> refresh and retry once | Re-authenticate the client if the refresh token itself is revoked |
- Token leakage: logging Authorization headers, putting tokens in URLs, or storing tokens next to source secrets exposes bearer credentials.
- Scope over-granting: requesting admin scopes when read suffices widens the damage of a stolen token — always request the minimum scope.
- Secret leakage: hardcoding client_secret in source (topic 5.4) leaks the client identity itself, not just a session.
- Role confusion: presenting the client_secret or refresh token to the resource server instead of the access token — wrong destination, guaranteed 401.
- Ignoring expiry: calling APIs with a stale cached token instead of refreshing on expiry or on 401.
> **Warning:** The classic exam distractor: 'the client_secret is sent to the resource server as the access token' (D5-Q8 option B). It is wrong — the secret authenticates to the AUTHORIZATION server to obtain a token; the access token is what the RESOURCE server validates.
**Troubleshooting token errors**

| HTTP status | Meaning | Fix |
|---|---|---|
| 400 invalid_client | Authorization server rejected client_id/secret | Check credentials exist in the secret store and match the registered client |
| 401 unauthorized | Resource server: token missing, invalid, or expired | Present Authorization: Bearer <access_token>; refresh and retry once |
| 403 forbidden | Token valid but scope/role insufficient | Request the needed scope at token issuance (minimum necessary) |

### Exam tips

- What goes where: client_id + client_secret -> authorization server's token endpoint; access token -> resource server's Authorization: Bearer header.
- Access tokens are short-lived and scoped; the resource server validates token and scope; a new access token is obtained on expiry (re-request for client-credentials; refresh_token grant only where one was issued) — all three appear together in correct multiple-answer options.
- Machine-to-machine integrations use the client credentials grant; no user is involved.
- Refresh-on-401 is the standard reactive pattern: fetch a new token, retry once.
<details>
<summary>Worked example: what does the client present to the resource server?</summary>

Scenario: Acme's automation client must call a Cisco API securely with OAuth2+. The options are: client_secret in the URL, a short-lived access token in the Authorization header, the private key in the body, or a CSR.

Reasoning: the client first authenticates to the authorization server with its client_id and client_secret and receives a short-lived access token. That token — not the secret — is what the resource server validates, and it travels in the Authorization: Bearer header. A private key and CSR belong to TLS/certificate work (topic 5.2), not OAuth2+.

Answer: a short-lived access token in the Authorization header. The client_secret never leaves the client's requests to the authorization server.

</details>
<details>
<summary>Worked example: what authenticates the client to the authorization server?</summary>

Scenario: a single-choice item asks which credential authenticates the client to the authorization server in the client credentials grant — options include the access token, client_id + client_secret, the CSR, and the bearer header.

Reasoning: in the client credentials grant the client proves its identity with its registered client_id and client_secret at the token endpoint. The access token is the RESULT of that authentication and is presented onward to the resource server; the bearer header is just its transport.

Answer: client_id + client_secret (client credentials grant). The access token authenticates to the resource server, never back to the authorization server.

</details>

### Key takeaways

- Three roles: client authenticates to the authorization server; the resource server only ever sees the access token (Authorization: Bearer).
- Machine-to-machine uses client_credentials (HTTP Basic is the method authorization servers MUST support; body parameters are NOT RECOMMENDED — as the AS dictates) and should not receive a refresh token (RFC 6749 SHOULD NOT — deviation allowed for valid reason) — it re-requests a new access token on expiry.
- Refresh-token grants apply where a refresh token was issued (modern practice: authorization-code flows) (plus PKCE/client auth at the code exchange); access tokens are short-lived, scoped, and presented never in URL query strings.
- Cache until expiry with a safety margin, and on 401 re-request exactly once then retry once — no refresh loops.

### Subtopic breakdown

#### Grant types

Grant types determine how a client obtains tokens. The client credentials grant is machine-to-machine: the client POSTs grant_type=client_credentials with its client_id, client_secret, and requested scope to the token endpoint and receives an access token — no human is involved. This is the grant Acme's automation client uses. The authorization code grant is user-consented: the identity provider redirects back with a code that the client exchanges at the token endpoint for an access token, usually accompanied by a refresh token.
The refresh token grant exchanges a long-lived refresh_token (authorization-code-issued only) for a fresh access token. Client-credentials machines never get a refresh token — they re-request access tokens instead. All three grants POST to the same token endpoint with grant_type selecting the behavior; the exam's single-choice items ask which grant fits machine-to-machine integrations (client credentials) and which credentials authenticate the client at that endpoint (client_id + client_secret).
*The three grants posted to one token endpoint* (bash)

```bash
# Machine-to-machine — client credentials grant (Acme's automation client)
curl -s https://auth.acme.example/oauth2/token \
  -d grant_type=client_credentials \
  -d client_id=acme-automation -d client_secret="$ACME_CLIENT_SECRET" \
  -d scope=read:inventory

# Human-consented — exchange the authorization code for tokens
curl -s https://auth.acme.example/oauth2/token \
  -d grant_type=authorization_code -d code="$AUTH_CODE" \
  -d client_id=acme-dashboard -d redirect_uri=https://dash.acme.example/callback

# Renewal — refresh token grant when the access token expires
curl -s https://auth.acme.example/oauth2/token \
  -d grant_type=refresh_token -d refresh_token="$REFRESH_TOKEN" \
  -d client_id=acme-automation -d scope=read:inventory

# Authorization-code exchange MUST authenticate the (confidential) client too:
#   -d client_secret="$CLIENT_SECRET"   (or the Basic form above)
# ...and public clients send a PKCE code_verifier (RFC 7636).
```
> **Warning:** Request the MINIMUM scope needed. Over-granting widens the blast radius of a stolen token — exam options that request admin scopes for read-only tasks are wrong.

#### Token anatomy: access vs refresh, scope, expiry

An access token is a short-lived bearer string with an associated scope (which operations it permits) and expiry (expires_in seconds); it is presented as Authorization: Bearer <token> and never appears in a URL query string. A refresh token is long-lived and is exchanged at the authorization server for a fresh access token. JWT-style tokens carry their claims in a base64url-encoded payload — scope and exp among them — which clients decode to decide when to refresh.
On expiry the resource server answers 401 and the client refreshes and retries once; if the refresh token itself is revoked, the client re-authenticates with its client credentials. Scope over-granting and storing tokens next to source secrets are the leakage patterns the exam tests. Decoding a payload shows exactly what was granted — scope and expiry are the two claims that drive refresh decisions.
*Decoding JWT claims: scope and expiry drive refresh behavior* (python)

```python
import base64
import json

def decode_jwt_claims(token):
    # JWT = header.payload.signature (base64url); payload carries scope + expiry
    _, payload, _ = token.split(".")
    padded = payload + "=" * (-len(payload) % 4)   # restore base64url padding
    return json.loads(base64.urlsafe_b64decode(padded))

DEMO_TOKEN = ("eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9."
              "eyJzY29wZSI6InJlYWQ6aW52ZW50b3J5IiwiZXhwIjoxNzM1Njg5NjAwfQ."
              "4fD5XqL7vYm1sZ8kR3dQw0eN9pT6uHxWgB2yKzA1cE")
claims = decode_jwt_claims(DEMO_TOKEN)
print(claims["scope"], claims["exp"])   # -> read:inventory 1735689600
```
> **Warning:** Never present the client_secret or the refresh token to the resource server — wrong destination, guaranteed 401. The access token is the only credential the resource server validates.

#### Roles: client, authorization server, resource server

OAuth2+ separates three roles. The client is the application holding client_id and client_secret — the secret authenticates to the authorization server only and is never presented to the resource server. The authorization server is the identity provider that authenticates the client or the user and issues tokens at its token endpoint. The resource server hosts the protected resources and validates the access token and its scope on every request, answering 401 for missing, invalid, or expired tokens and 403 for insufficient scope.
Two destinations, two credentials: the secret goes to the authorization server's token endpoint, and the access token goes to the resource server's Authorization header. Swapping them breaks both roles — the classic exam distractor 'the client_secret is sent to the resource server as the access token' is wrong. Acme's scenario wires its automation client to a Cisco API with exactly this split.
*Both destinations in one client: secret to AS, token to RS* (python)

```python
import requests

AUTH_ENDPOINT = "https://auth.acme.example/oauth2/token"     # authorization server
RESOURCE_ENDPOINT = "https://api.acme.example/v1/inventory"  # resource server

def obtain_token(client_id, client_secret):
    # CLIENT -> AUTHORIZATION SERVER: the secret authenticates HERE, nowhere else
    resp = requests.post(AUTH_ENDPOINT, data={
        "grant_type": "client_credentials",
        "client_id": client_id,
        "client_secret": client_secret,
        "scope": "read:inventory",
    }, timeout=10)
    resp.raise_for_status()      # invalid_client / unauthorized_client fail here
    return resp.json()["access_token"]

def call_api(access_token):
    # CLIENT -> RESOURCE SERVER: the access token travels in the header only
    resp = requests.get(RESOURCE_ENDPOINT + "/devices",
                        headers={"Authorization": f"Bearer {access_token}"}, timeout=10)
    resp.raise_for_status()   # 401 = missing/invalid/expired token; 403 = scope too small
    return resp.json()
```
> **Warning:** The client_secret authenticates to the AUTHORIZATION server to obtain a token; the access token authenticates to the RESOURCE server — never backwards.

#### Obtain → present → refresh-on-401 flow

The production flow is: obtain a token from the authorization server (client credentials grant, secret injected from the secret store), cache it until it expires, present it on every call as Authorization: Bearer, and refresh when it expires — either proactively before expiry or reactively when the resource server answers 401. The reactive pattern fetches a new token and retries exactly once.
Tokens live in the header only — query strings are captured by proxy logs, server access logs, and browser history. The client_secret never appears in requests to the resource server. Troubleshooting map: 400 invalid_client means the authorization server rejected the credentials; 401 means a missing, invalid, or expired token; 403 means a valid token with insufficient scope.
*Cached token with proactive refresh and reactive refresh-on-401* (python)

```python
import os
import time
import requests
AUTH_URL = "https://auth.acme.example/oauth2/token"
RESOURCE_URL = "https://api.acme.example/v1/inventory"
SECRET = os.environ["ACME_CLIENT_SECRET"]      # injected from the secret store (5.4)
_cache = {"token": None, "expires_at": 0.0}

def get_token():
    resp = requests.post(AUTH_URL, data={
        "grant_type": "client_credentials", "client_id": "acme-automation",
        "client_secret": SECRET, "scope": "read:inventory"}, timeout=10)
    resp.raise_for_status()
    payload = resp.json()
    _cache["token"] = payload["access_token"]
    _cache["expires_at"] = time.time() + payload.get("expires_in", 3600)
    return _cache["token"]

def call(path="/devices"):
    if _cache["token"] is None or time.time() >= _cache["expires_at"]:
        get_token()                            # proactive re-request before expiry (client-credentials: no refresh token exists)
    headers = {"Authorization": f"Bearer {_cache['token']}"}
    resp = requests.get(RESOURCE_URL + path, headers=headers, timeout=10)
    if resp.status_code == 401:                # reactive re-request: retry exactly once
        get_token()
        headers = {"Authorization": f"Bearer {_cache['token']}"}
        resp = requests.get(RESOURCE_URL + path, headers=headers, timeout=10)
    resp.raise_for_status()
    return resp.json()
```
> **Warning:** Retry exactly once on 401 — a refresh loop that retries repeatedly hides bugs and floods the authorization server with token requests.


### Hands-on lab task (Module 2 style)

> **Task — Wire Acme's automation client to OAuth2+:** Acme Corp's automation client must call its inventory API, which is protected by OAuth2+. Implement a client-credentials client: obtain a token from the authorization server (client_id + client_secret injected from the secret store), present it as an Authorization: Bearer header to the resource server, and refresh the token exactly once when the resource server answers 401. Request only the read:inventory scope.

```python
import os, time
import requests

AUTH_URL = "https://auth.acme.example/oauth2/token"        # authorization server
RESOURCE_URL = "https://api.acme.example/v1/inventory"    # resource server

class OAuth2Client:
    def __init__(self, client_id, client_secret, scope="read:inventory"):
        self.client_id = client_id
        self.client_secret = client_secret   # injected from the secret store (topic 5.4)
        self.scope = scope                   # minimum scope — no over-granting
        self._token, self._expires_at = None, 0.0
    def fetch_token(self):
        resp = requests.post(AUTH_URL, data={
            "grant_type": "client_credentials",
            "client_id": self.client_id,
            "client_secret": self.client_secret,
            "scope": self.scope,
        }, timeout=10)
        resp.raise_for_status()
        payload = resp.json()
        self._token = payload["access_token"]
        self._expires_at = time.time() + payload.get("expires_in", 3600)
        return payload
    def call_resource(self):
        if self._token is None or time.time() >= self._expires_at:
            self.fetch_token()                       # proactive re-request before expiry (client-credentials: no refresh token exists)
        headers = {"Authorization": f"Bearer {self._token}"}
        resp = requests.get(RESOURCE_URL + "/devices", headers=headers, timeout=10)
        if resp.status_code == 401:                  # token expired server-side
            self.fetch_token()                       # refresh exactly once, then retry
            headers = {"Authorization": f"Bearer {self._token}"}
            resp = requests.get(RESOURCE_URL + "/devices", headers=headers, timeout=10)
        resp.raise_for_status()
        return resp.json()

if __name__ == "__main__":
    client = OAuth2Client(os.environ["ACME_CLIENT_ID"], os.environ["ACME_CLIENT_SECRET"])
    print(client.fetch_token()["scope"])            # -> read:inventory
    print(client.call_resource())                   # Bearer header + refresh-on-401
```

*Verification:* The script prints 'read:inventory' from the token payload (scope requested and granted), then the resource-server JSON fetched with an Authorization: Bearer header; when the cached token is expired (expires_at forced into the past) exactly one refresh POST precedes the successful retry; no client_secret appears in any request sent to the resource server.

### Practice questions (scenario-driven)

**D5-Q7.** *(Topic 5.3 · single-choice)* In the OAuth2+ client credentials flow, what does the client present to the resource server?

- A. The client_secret in the URL
- B. A short-lived access token in the Authorization header
- C. The private key in the body
- D. A CSR

<details>
<summary>Answer & explanation</summary>
**B.** The client obtains a short-lived access token from the authorization server and presents it in the Authorization: Bearer header. The client_secret authenticates to the authorization server (not the resource server); a private key/CSR are for TLS, not OAuth2+.
</details>

**D5-Q8.** *(Topic 5.3 · multiple-answer)* Which are correct OAuth2+ facts? (Select all that apply)

- A. The resource server validates the token and its scope
- B. The client_secret is sent to the resource server as the access token
- C. For client-credentials, the client obtains a NEW access token on expiry (no refresh token is issued for that grant)
- D. Access tokens are short-lived and scoped

<details>
<summary>Answer & explanation</summary>
**A, C, D.** Access tokens are short-lived and scoped, and the resource server validates token + scope. For client-credentials there is no refresh token — the machine simply re-requests a new access token. The client_secret option is wrong: the secret authenticates to the authorization server and is never sent to the resource server as a token.
</details>

**D5-Q16.** *(Topic 5.3 · single-choice)* In OAuth2+, what authenticates the client to the authorization server to obtain a token?

- A. The bearer header
- B. The client_id + client_secret (client credentials grant)
- C. The CSR
- D. The access token

<details>
<summary>Answer & explanation</summary>
**B.** In the client credentials grant, the client_id + client_secret authenticate the client to the authorization server to obtain a token. The access token is presented to the resource server, not used to authenticate to the authorization server.
</details>

**D5-Q18.** *(Topic 5.3 · drag-and-drop)* Arrange the OAuth2+ client-credentials flow in order:

```
[ ] Client presents the access token to the RESOURCE server as Authorization: Bearer
[ ] On expiry/401, obtain a NEW access token (client-credentials machines re-request; no refresh token is issued)
[ ] Authorization server returns a short-lived scoped access token
[ ] Client authenticates to the AUTHORIZATION server token endpoint (client_id + client_secret)
```

<details>
<summary>Answer & explanation</summary>
**Client authenticates to the AUTHORIZATION server token endpoint (client_id + client_secret) → Authorization server returns a short-lived scoped access token → Client presents the access token to the RESOURCE server as Authorization: Bearer → On expiry/401, obtain a NEW access token (client-credentials machines re-request; no refresh token is issued).** Credentials go only to the authorization server; the resulting access token is presented to resource servers. Client-credentials responses should not include a refresh token (RFC 6749) — the machine re-requests a token when the cached one expires or draws a 401.
</details>

> **Summary:** OAuth2+ separates roles: the client authenticates to the authorization server with client_id + client_secret (client credentials grant for machine-to-machine), receives a short-lived scoped access token, and presents it to the resource server as Authorization: Bearer. Tokens are refreshed when expired — proactively before expiry or reactively on a 401.

---

## Topic 5.4 — Use a secret management system to secure an application

Mental model: secrets live in a store and are read at runtime, so source code holds only paths, never values. When a secret leaks, the order is fixed: kill it at its issuer first, issue a fresh scoped one, refactor readers, purge history, then rotate on a cadence.

A secret management system — HashiCorp Vault, a cloud secret manager, or platform secret injection — stores credentials so applications read them at runtime instead of hardcoding them into source. Topic 5.4 tests secret-store patterns, runtime read versus hardcoding, rotation and revocation, scoping and least privilege, and the remediation workflow for a secret that has already leaked.

*Why it matters:* Module 1 items are single-choice (how should an application obtain its secrets) and multiple-answer (which secret-management practices are correct). Module 2 tasks are hands-on refactoring of hardcoded tokens to runtime store reads and remediating committed secrets.

### Key concepts

- **Secret store** — An encrypted, access-controlled repository (audit logging is DISABLED by default — enable an audit device) for credentials — Vault, cloud secret managers (AWS Secrets Manager, Azure Key Vault), Kubernetes Secrets, or orchestrator env injection. Secrets are never committed to source control. *(tool: Vault)*
- **Runtime read** — The application fetches secrets at startup or per-use through the store's API or injected environment variables. The source code references only the path or variable name, never the value. *(tool: Vault)*
- **Hardcoding anti-pattern** — Secrets embedded in source, comments, or config get committed to version control and remain in git history permanently — deleting the file does not remove the blob. Hardcoding is the exact pattern Module 1 items test you can reject.
- **Rotation** — Scheduled replacement of secrets so a compromise has a bounded exposure window. Stores support versioned values, so a new version can be issued before the old one is retired. *(tool: Vault)*
- **Revocation** — Immediate invalidation of a leaked or compromised secret. Revoke FIRST when a leak is discovered — a stolen copy keeps working until revoked. *(tool: Vault)*
- **Scoping / least privilege** — Policies grant each service read access to only the secret paths it needs — not wildcards — so one compromised service cannot reach every credential. *(tool: Vault)*
- **Dynamic secrets** — The store generates short-lived credentials on demand (Vault's dynamic database/cloud engines). Each credential expires quickly, minimizing leak damage. *(tool: Vault)*
- **Leaked-secret migration workflow** — The ordered remediation: revoke the leaked secret, issue a new one into the store, scope access to the consuming service, refactor code to a runtime read, purge git history, then schedule rotation. *(tool: Vault)*
- **Vault bootstrapping (the chicken-and-egg problem)** — An app needs a first Vault credential to fetch secrets. AppRole (role_id + secret_id delivered by different channels) or platform-issued short-lived tokens solve it; a long-lived static VAULT_TOKEN in env is a bootstrap convenience with the same leak risk as any secret.

### Installation & setup — hvac

1. **Install hvac (pip)**

```bash
python3 -m pip install --user hvac
```

*hvac is the official HashiCorp Vault API client for Python 3 (PyPI: hvac; supports Vault 1.4.7+)*

2. **Verify**

```bash
python3 -c "import hvac; print(hvac.__version__)"
```

*import must succeed — the client used for runtime secret reads*

3. **Start a dev Vault and enable the KV mount (lab only)**

```bash
vault server -dev -dev-root-token-id=root-token   # DEV MODE: in-memory, unsealed, root token - never production
vault secrets enable -path=acme kv-v2
export VAULT_ADDR=http://127.0.0.1:8200 VAULT_TOKEN=root-token
```

*Dev mode exists so every lab command runs; production Vault is initialized/unsealed via an operator process with real seal/HSM backing.*


### Installation & setup — Vault

1. **Add the HashiCorp apt repository (Debian/Ubuntu)**

```bash
wget -O - https://apt.releases.hashicorp.com/gpg | sudo gpg --dearmor -o /usr/share/keyrings/hashicorp-archive-keyring.gpg
echo "deb [arch=$(dpkg --print-architecture) signed-by=/usr/share/keyrings/hashicorp-archive-keyring.gpg] https://apt.releases.hashicorp.com $(lsb_release -cs) main" | sudo tee /etc/apt/sources.list.d/hashicorp.list
```

*official HashiCorp Linux repository (developer.hashicorp.com/vault/install)*

2. **Install Vault (apt)**

```bash
sudo apt update && sudo apt install vault
```

*installs the Vault CLI and server binary from the HashiCorp repo*

3. **Install on RHEL/Fedora (dnf)**

```bash
sudo dnf config-manager --add-repo https://rpm.releases.hashicorp.com/RHEL/hashicorp.repo && sudo dnf install -y vault
```

*Fedora uses the /fedora/ repository path instead of /RHEL/*

4. **Verify**

```bash
vault version
```

*prints e.g. Vault 1.x — the CLI used for kv put, policy write, token revoke*


### How it works: store patterns

Secret management systems keep credentials encrypted at rest, gate access behind policies and authentication, and audit reads once an audit device is enabled (off by default). The application never embeds a secret — it asks the store at runtime. In Acme Corp's scenario, a junior engineer hardcoded the API token in source "to make it work fast"; the lead rejected the change because once committed, the credential is public forever.
**Storage patterns and how the app reads them**

| Pattern | How the app obtains secrets | Notes |
|---|---|---|
| HashiCorp Vault (KV engine) | API read: client.secrets.kv.v2.read_secret_version(path=..., mount_point=...) after authenticating to Vault | Policies, versioning, rotation, dynamic secrets, audit log once an audit device is enabled (disabled by default) |
| Cloud secret manager | SDK call to AWS Secrets Manager / GCP Secret Manager / Azure Key Vault | IAM-scoped access; integrates with cloud rotation |
| Orchestrator env injection | Environment variables injected into the process at runtime | Kubernetes Secret / CI secret masks the value; source holds only the name |
| Dynamic secrets | Store generates short-lived credentials on demand | Highest leak-resistance: every credential expires quickly |
> **Tip:** The invariant every correct answer shares: secrets live in the store, the app reads them at runtime, and nothing secret is committed to source control.

### Step-by-step: remediating a leaked secret

1. Revoke the leaked secret first — any stolen copy must stop working immediately; refactoring code alone does not help.
2. Issue a NEW secret (fresh entropy) and store it in the secret store under a scoped path.
3. Scope access: write a least-privilege policy granting the consuming service read on exactly that path.
4. Refactor the code to read the secret at runtime from the store — the source now contains only the path/variable name.
5. Purge the secret from git history (filter-repo or BFG) — deleting the file is not enough; the blob stays in history.
6. Schedule rotation (nightly/weekly re-issue or dynamic secrets with short TTLs) so future leaks have a bounded exposure window.
*Vault CLI: revoke, re-issue, scope, purge history* (bash)

```bash
# 1) REVOKE the leaked secret first
# FIRST: invalidate the leaked value AT ITS ISSUER (the API/IdP that issued acme_live_...),
# e.g. disable/rotate that API key there — revoking a Vault SESSION token does
# NOT invalidate an application API token. (Use `vault token revoke` only when
# the leaked secret IS a Vault token.)

# 2) ISSUE a new secret into the store (fresh entropy, scoped path)
vault kv put acme/netops/api token="acme_live_$(openssl rand -hex 24)"

# 3) SCOPE access — least-privilege policy: the automation service may only READ this path
printf 'path "acme/data/netops/api" { capabilities = ["read"] }
' > netops-api.hcl
vault policy write netops-api netops-api.hcl

# 4) PURGE git history — the committed blob survives file deletion
git filter-repo --replace-text <(printf '%s==>REDACTED
' "$LEAKED_TOKEN")

# 5) ROTATE on a cadence (cron/CI re-runs step 2) — or use dynamic secrets with short TTLs
```

### Code & configuration in practice

*Vault read at runtime — fail-secure, no silent defaults* (python)

```python
import os
import hvac

def get_api_token():
    client = hvac.Client(
        url=os.environ["VAULT_ADDR"],      # injected at runtime by the orchestrator
        token=os.environ["VAULT_TOKEN"],   # the app's OWN Vault credential (env injection)
    )
    if not client.is_authenticated():
        raise RuntimeError("Vault authentication failed")   # fail-secure, never a default
    return client.secrets.kv.v2.read_secret_version(mount_point="acme", path="netops/api")["data"]["data"]["token"]

API_TOKEN = get_api_token()                 # in memory only — never written to disk/source
HEADERS = {"Authorization": f"Bearer {API_TOKEN}"}
```
*Kubernetes: Secret by reference (external-secrets), injected at runtime* (yaml)

```yaml
# Placeholder ONLY — never commit a real value. Kubernetes Secrets are base64
# at rest by default (NOT encrypted; encryption at rest needs an encryption
# provider config). Prefer an external-secrets operator / sealed secrets so
# source control holds only a reference, never the value:
apiVersion: v1
kind: Secret
metadata:
  name: acme-netops-api
type: Opaque
stringData:
  api_token: "REPLACE-VIA-EXTERNAL-SECRETS"
---
apiVersion: apps/v1
kind: Deployment
metadata:
  name: automation-client
spec:
  template:
    spec:
      containers:
        - name: client
          image: acme/automation:1.2
          envFrom:
            - secretRef:
                name: acme-netops-api   # injected at runtime — value never committed
```
*Env-injection read: KeyError fails loudly instead of defaulting to ''* (python)

```python
import os

# INSECURE: token = os.environ.get("API_TOKEN", "")   # silent empty default hides misconfig
# SECURE: KeyError at startup = fail-secure; misconfiguration is visible immediately
API_TOKEN = os.environ["API_TOKEN"]                    # injected by the secret store
HEADERS = {"Authorization": f"Bearer {API_TOKEN}"}
```

### Rotation, scoping & common pitfalls

Rotation replaces secrets on a schedule (or via dynamic secrets with short TTLs) so a compromise has a bounded window. Scoping/least privilege means each service's policy grants read on exactly the paths it consumes — a wildcard policy turns one compromised service into a company-wide credential leak. Both properties are checked in multiple-answer items alongside 'never commit' and 'runtime read'.
- Hardcoding or committing secrets — the canonical violation; even deletion leaves them in git history.
- Silent defaults: os.environ.get('API_TOKEN', '') hides misconfiguration; index with [] or raise so failure is visible (fail-secure).
- Logging secrets or printing tokens in debug output — leaks the store's contents into log systems.
- Over-broad policies (wildcard paths) — scope every service to its own paths.
- Treating file deletion as revocation — only revoke/rotate invalidates stolen copies.
- Committing .env files 'for convenience' — they are source-controlled secrets by definition.
> **Warning:** Deleting a secret from source does NOT remediate it: git history still contains it, and any copy stolen earlier still works. When a scenario says a secret was committed or leaked, the correct FIRST action is always revoke/rotate — then refactor, then purge history.

### Exam tips

- The correct answer to 'how should an application obtain its secrets' is always a runtime read from a secret management system — hardcoding, comments, and device running-config are distractors.
- Correct multiple-answer set: never commit secrets; runtime read from the secure store; rotate/revoke on schedule.
- For leaked-secret scenarios, order the steps: revoke first, then re-issue, then purge history.
- Scoping questions test least privilege: one service, one path, read capability.
<details>
<summary>Worked example: where do the application's secrets live?</summary>

Scenario: options are (A) hardcode in source and commit, (B) read from a secret management system at runtime, (C) put them in a code comment, (D) store them in the device running-config.

Reasoning: committed source is permanent public exposure — git history keeps the blob forever. Comments are equally visible to anyone reading (or cloning) the repo. Running-config on devices is not a secret store and is routinely backed up and shared. Only a secret management system provides encrypted storage, access policies, audit, and rotation.

Answer: B — read from a secret management system at runtime, never committed. The source references only the path or variable name.

</details>
<details>
<summary>Worked example: remediation order for a committed secret</summary>

Scenario: Acme discovers the API token was committed to Git last week and may have been cloned externally. Drag-and-drop orders: refactor code to a store read; revoke the leaked token; purge git history; issue a new secret into the store.

Reasoning: until revoked, any stolen copy keeps working — so invalidation is first. A new secret must exist before code can read it. History purge and refactor follow, because they stop future exposure but do not neutralize the already-leaked copy.

Answer: revoke -> issue new secret into the store -> refactor code to runtime read -> purge git history (then schedule rotation). Revocation-first is the rule for every leak scenario.

</details>

### Key takeaways

- Runtime reads only: hvac kv.v2.read_secret_version(mount_point, path)[data][data][token]; CLI writes use mount/path (no /data/), policies and raw HTTP use mount/data/path.
- Least-privilege policies read exactly one path (never wildcards); AppRole (role_id + secret_id) bootstraps tokens whose lifetime you configure (secret_id_ttl/token_ttl; defaults can be long or unlimited) instead of a static VAULT_TOKEN.
- Canonical leaked-secret order: revoke at the ISSUER first, issue fresh into a scoped path, refactor to runtime reads, purge git history, rotate on cadence.
- Dynamic secrets (database engine with a created role) mint short-TTL credentials instead of rotating static ones; Kubernetes Secrets are base64-encoded objects stored unencrypted in etcd by default (encryption requires an encryption-provider config; external-secrets operators are what turn them into references).

### Subtopic breakdown

#### Secret store patterns (Vault, cloud, env injection)

A secret management system keeps credentials encrypted at rest, gates access behind authentication and policies, and audits every read. Three deployment patterns dominate: HashiCorp Vault with its KV engine (API reads after authenticating), cloud secret managers such as AWS Secrets Manager or Azure Key Vault (SDK calls with IAM-scoped access), and orchestrator injection — Kubernetes Secrets or CI secret masks that inject environment variables at runtime. Dynamic secrets are the highest leak-resistance pattern: the store mints short-lived credentials on demand.
Whatever the pattern, the invariant is identical: secrets live in the store, the application reads them at runtime, and nothing secret is committed to source control. Source code references only the path or variable name. Acme's junior engineer hardcoded the API token 'to make it work fast'; the lead rejected the change because a committed credential is public forever.
*The three store patterns: Vault KV, cloud manager, orchestrator injection* (bash)

```bash
# HashiCorp Vault KV v2 — enable the engine, write, then read via API at runtime
vault secrets enable -path=acme kv-v2
vault kv put acme/netops/api token="acme_live_$(openssl rand -hex 24)"

# Cloud pattern — AWS Secrets Manager via the CLI:
aws secretsmanager create-secret --name acme/netops-api \
  --secret-string "$(openssl rand -hex 24)"

# Orchestrator injection — Kubernetes Secret consumed by envFrom at runtime:
kubectl create secret generic acme-netops-api --from-literal=api_token="$API_TOKEN"
# value lives in the secret store (not source); source holds only the secret NAME
```
> **Warning:** Committing .env files 'for convenience' is committing secrets — they are source-controlled credentials by definition and stay in git history forever.

#### Runtime read vs hardcoding

Hardcoding embeds secrets in source, comments, or config; once committed they remain in git history permanently — deleting the file does not remove the blob. The correct pattern is a runtime read: the application fetches secrets at startup or per-use through the store's API or injected environment variables, failing loudly (KeyError or an explicit raise) when the secret is missing rather than defaulting silently to empty. Source references only the path or variable name, never the value.
Silent defaults like os.environ.get('API_TOKEN', '') hide misconfiguration and are an insecure pattern; index with [] or raise so failure is visible immediately — fail-secure. The exam's single-choice item 'how should an application obtain its secrets' always answers a runtime read from a secret management system; hardcoding, code comments, and device running-config are distractors.
*Why hardcoding is permanent — and the correct runtime-read pattern* (bash)

```bash
# Demonstrate why hardcoding is permanent: git history keeps the blob forever
printf 'API_TOKEN = "acme_live_9f3a1c7e2b"\n' > legacy_app.py
git add legacy_app.py && git commit -m "wire up api token"  # secret now in history
rm legacy_app.py                                            # deleting the file does NOT help
git log --all -S "acme_live_9f3a1c7e2b" --oneline           # the commit is still there
# the blob remains retrievable from history (git show) after the file is gone

# CORRECT pattern: source references only the store path/name — value read at runtime
#   API_TOKEN = os.environ["ACME_API_TOKEN"]   # injected by the secret manager
#   token = client.secrets.kv.v2.read_secret_version(mount_point="acme", path="netops/api")["data"]["data"]["token"]  # Vault API
```
> **Warning:** Deleting a secret from source does NOT remediate it: git history still contains it, and any copy stolen earlier still works. Only revoke/rotate invalidates stolen copies.

#### Rotation and revocation

Rotation replaces secrets on a schedule — nightly or weekly re-issue, or dynamic secrets with short TTLs — so a compromise has a bounded exposure window. Revocation invalidates a leaked or compromised secret immediately: any stolen copy keeps working until revoked, which is why revocation is always the FIRST action when a leak is discovered. Stores support versioned values, so a new version can be issued before the old one is retired.
The Vault CLI demonstrates both: kv put re-issues a value on the same path (rotation), token revoke kills a session immediately (revocation), and the database engine mints short-lived database credentials on demand (dynamic secrets). Treating file deletion as revocation is wrong — only revoke or rotation invalidates stolen copies.
*Rotate, revoke, and mint dynamic secrets with Vault CLI* (bash)

```bash
# ROTATION: re-issue on the same path so future leaks have a bounded window
vault kv put acme/netops/api token="acme_live_$(openssl rand -hex 24)"

# REVOCATION of a leaked app token happens at its ISSUER first (see ordered steps).
# Dynamic secrets: create the config AND a role before minting anything:
vault secrets enable database
vault write database/config/postgres \
  plugin_name="postgresql-database-plugin" \
  allowed_roles="ro-user" \
  connection_url="postgresql://{{username}}:{{password}}@db.acme.example:5432/acme?sslmode=require" \
  username="$DB_ADMIN_USER" password="$DB_ADMIN_PASSWORD"
vault write database/roles/ro-user \
  db_name="postgres" creation_statements="CREATE ROLE \"{{name}}\" WITH LOGIN PASSWORD '{{password}}' VALID UNTIL '{{expiration}}';" \
  default_ttl="1h" max_ttl="24h"
vault read database/creds/ro-user      # short-lived creds, auto-revoked at TTL
```
> **Warning:** Revoke FIRST when a leak is discovered — refactoring code alone does not help; a stolen copy keeps working until the secret is revoked.

#### Scoping and least privilege

Scoping means each service's policy grants read access to exactly the secret paths it consumes — not wildcards — so one compromised service cannot reach every credential. Vault policies declare path blocks with capabilities, and an AppRole binds a policy to a service identity. Over-broad policies (a path acme/data/* block with read) turn one compromised service into a company-wide credential leak.
Least privilege is checked in multiple-answer items alongside 'never commit' and 'runtime read'. The scoping question tests the distinction: one service, one path, read capability — a wildcard answer is wrong. Dynamic secrets extend scoping further because each minted credential expires quickly and is confined to its own engine path.
*Least-privilege policy bound to one AppRole* (bash)

```bash
# Least-privilege policy: the automation service may READ exactly one path
cat > netops-api.hcl <<'EOF'
path "acme/data/netops/api" {
  capabilities = ["read"]
}
EOF
vault policy write netops-api netops-api.hcl

# Bind the policy to an AppRole — one role per service, scoped to its own paths
vault write auth/approle/role/automation-service token_policies=netops-api secret_id_ttl=15m

# WRONG: path "acme/data/*" { capabilities = ["read"] } — a wildcard lets ONE
# compromised service reach EVERY credential (over-granted blast radius)

# Enable AppRole first if absent: vault auth enable approle
# The app then logs in with role_id + secret_id (auth/approle/login) to get a
# short-lived token — the long-lived static VAULT_TOKEN env var is only a
# bootstrap convenience, never the long-term credential.
```
> **Warning:** Wildcard paths violate least privilege. The scoping answer is always: one service, one path, read capability — never a company-wide wildcard.

#### Leaked-secret migration

The remediation workflow for a secret that has already leaked is strictly ordered: revoke the leaked secret first so any stolen copy stops working immediately; issue a new secret with fresh entropy into the store under a scoped path; write a least-privilege policy for the consuming service; refactor the code to a runtime read so source contains only the path; purge git history with filter-repo or BFG because deleting the file does not remove the blob; then schedule rotation so future leaks have a bounded window.
Revocation-first is the rule for every leak scenario: invalidation neutralizes the already-leaked copy, while re-issue, refactor, and purge stop future exposure. Drag-and-drop items test this exact ordering, and distractors that put 'refactor code' or 'purge history' before 'revoke' are wrong — the stolen copy still works until revoked.
*Ordered remediation: revoke, re-issue, verify dead, purge, rotate* (bash)

```bash
# Ordered remediation — revocation FIRST:
# 1) Revoke: any stolen copy must stop working immediately
# FIRST: invalidate the leaked value AT ITS ISSUER (the API/IdP that issued acme_live_...),
# e.g. disable/rotate that API key there — revoking a Vault SESSION token does
# NOT invalidate an application API token. (Use `vault token revoke` only when
# the leaked secret IS a Vault token.)
# 2) Re-issue with fresh entropy into a scoped store path
vault kv put acme/netops/api token="acme_live_$(openssl rand -hex 24)"
# 3) Verify the old secret is dead (expect 401 from the API)
curl -s -o /dev/null -w "%{http_code}\n" \
  https://api.acme.example/v1/inventory -H "Authorization: Bearer $LEAKED_TOKEN"
# 4) Purge git history — the committed blob survives file deletion
git filter-repo --replace-text <(printf '%s==>REDACTED\n' "$LEAKED_TOKEN")
# 5) Schedule rotation so future leaks have a bounded exposure window
```
> **Warning:** Order matters: revoke -> re-issue -> scope -> refactor -> purge history -> rotate. Any option putting refactor or history-purge before revoke is wrong.


### Hands-on lab task (Module 2 style)

> **Task — Remediate Acme's leaked API token:** Acme Corp discovers the automation client's API token was committed to Git and may have been cloned externally. Walk the full remediation with Vault CLI: revoke the leaked secret, issue a fresh one into the store, write a least-privilege policy for the automation service, purge the secret from git history, and set a rotation cadence. The refactored script reads the token from the store at runtime.

```bash
# Canonical order (ONE order everywhere): 1 revoke-at-issuer -> 2 issue fresh -> 3 scope -> 4 refactor to runtime reads -> 5 purge history -> 6 rotate on cadence

# Step 1 — REVOKE first: any stolen copy must stop working immediately
# FIRST: invalidate the leaked value AT ITS ISSUER (the API/IdP that issued acme_live_...),
# e.g. disable/rotate that API key there — revoking a Vault SESSION token does
# NOT invalidate an application API token. (Use `vault token revoke` only when
# the leaked secret IS a Vault token.)

# Step 2 — ISSUE a fresh secret into the store (fresh entropy, scoped path)
vault kv put acme/netops/api token="acme_live_$(openssl rand -hex 24)"

# Step 3 — SCOPE: least-privilege policy; the automation service may only READ this path
printf 'path "acme/data/netops/api" { capabilities = ["read"] }
' > netops-api.hcl
vault policy write netops-api netops-api.hcl

# Step 4 — REFACTOR the script (below, Step 5 code) then PURGE git history (the committed blob survives file deletion)
git filter-repo --replace-text <(printf '%s==>REDACTED
' "$LEAKED_TOKEN")

# Step 5 — REFACTOR the script: runtime read from the store; source holds only the path
python3 - <<'PY'
import os, hvac
client = hvac.Client(url=os.environ["VAULT_ADDR"], token=os.environ["VAULT_TOKEN"])
if not client.is_authenticated():
    raise RuntimeError("Vault auth failed")          # fail-secure
token = client.secrets.kv.v2.read_secret_version(mount_point="acme", path="netops/api")["data"]["data"]["token"]
headers = {"Authorization": f"Bearer {token}"}       # used in memory; never written out
PY

# Step 6 — ROTATE on a cadence so future leaks have a bounded exposure window
# cron: nightly re-run of Step 2 (or switch to dynamic secrets with short TTLs)

```

*Verification:* vault policy show netops-api lists only the acme/data/netops/api path with read capability; git log -S "$LEAKED_TOKEN" --all returns no commits after filter-repo; grep -r "$LEAKED_TOKEN" . returns nothing (no secret in source); the refactored script runs successfully with VAULT_ADDR/VAULT_TOKEN injected and prints no token value; revoking $LEAKED_SESSION_ID first makes the old token unusable.

### Practice questions (scenario-driven)

**D5-Q9.** *(Topic 5.4 · single-choice)* How should an application obtain its secrets?

- A. Read them from a secret management system at runtime (never committed)
- B. Put them in a comment in the source
- C. Hardcode them in source and commit
- D. Store them in the device running-config

<details>
<summary>Answer & explanation</summary>
**A.** Secrets belong in a secret management system (Vault/cloud/env injection), read at runtime — never committed. Hardcoding (C) leaks credentials; comments (B) and running-config (D) are not secure secret storage.
</details>

**D5-Q10.** *(Topic 5.4 · multiple-answer)* Which are correct secret-management practices? (Select all that apply)

- A. Store secrets in a public code comment for visibility
- B. Rotate/revoke secrets on schedule
- C. Read secrets at runtime from the secure store
- D. Never commit secrets to source control

<details>
<summary>Answer & explanation</summary>
**B, C, D.** Never commit secrets; read at runtime from the secure store; rotate/revoke on schedule. A is wrong — public comments leak secrets; that is the opposite of secure storage.
</details>

**D5-Q17.** *(Topic 5.4 · drag-and-drop)* Arrange leaked-secret remediation in the canonical order taught in this course:

```
[ ] Schedule rotation / short-TTL credentials
[ ] Revoke/rotate the leaked secret at its ISSUER so stolen copies die immediately
[ ] Purge the secret from git history (filter-repo)
[ ] Refactor the app to read secrets from the store at runtime
[ ] Issue a fresh secret into a least-privilege store path
```

<details>
<summary>Answer & explanation</summary>
**Revoke/rotate the leaked secret at its ISSUER so stolen copies die immediately → Issue a fresh secret into a least-privilege store path → Refactor the app to read secrets from the store at runtime → Purge the secret from git history (filter-repo) → Schedule rotation / short-TTL credentials.** Revoke at the issuer first (revoking a Vault session token does not invalidate an application API token), then issue, scope, refactor to runtime reads, purge history, and rotate on cadence. Deleting the file in a new commit leaves the blob in history.
</details>

**D5-Q20.** *(Topic 5.4 · single-choice)* An application needs its first Vault credential at boot without committing a long-lived static VAULT_TOKEN. Which pattern is correct?

- A. AppRole login: role_id + secret_id delivered via separate channels mint a short-lived token scoped by policy
- B. Bake the Vault token into the device running-config
- C. Commit a .env file with the root token (the repo is private)
- D. Give the app a wildcard policy (path "*" read) so any path works

<details>
<summary>Answer & explanation</summary>
**A.** AppRole bootstraps a short-lived, least-privilege token without a permanent static credential in source. Committed tokens, wildcard policies, and device-config secrets all leak or over-grant.
</details>

> **Summary:** Secrets live in a secret management system — Vault, a cloud secret manager, or injected environment variables — and applications read them at runtime instead of hardcoding them. Access is scoped least-privilege, secrets rotate and are revoked on schedule, and a leaked secret is remediated revoke-first, then re-issue, refactor, purge history.

---

## Topic 5.5 — Use tokens, headers, and secrets to secure a REST API

Mental model: secure a REST API in layers that fail closed — token in the Authorization header compared in constant time, TLS with no plaintext fallback, secrets injected from a store at startup (crash loudly if missing), and one central authorization check that denies on any error.

Securing a REST API stacks four layers: tokens presented in headers (Authorization: Bearer or an API-key header), TLS for all authenticated traffic with no insecure fallback, secrets read from a secret store rather than hardcoded, and access controls that fail securely — deny by default — combined with input validation. Topic 5.5 tests exactly these layers and how requirements map to them.

*Why it matters:* Module 1 items are single-choice (how the token is presented), multiple-answer (correct API-security practices), and matrix decision tables (requirement to practice). Module 2 tasks are hands-on endpoint hardening with FastAPI and security middleware.

### Key concepts

- **Authorization header (Bearer)** — The standard presentation: Authorization: Bearer <token> carries the access token on every request. Credentials in URL query strings are logged by proxies, servers, and browser history — never acceptable. *(tool: OAuth2)*
- **API-key header pattern** — Some APIs authenticate with a custom header such as X-API-Key. It is still header-based (not a query string) and still requires TLS only.
- **TLS-only, no insecure fallback** — All authenticated or sensitive traffic runs over TLS; a failed TLS connection must never fall back to insecure. HTTP endpoints only 301-redirect to HTTPS.
- **Secrets from the store** — The API's signing keys and accepted tokens are read at runtime from a secret store — never hardcoded in source (cross-reference topic 5.4). *(tool: Vault)*
- **Fail-secure access control** — A single authorization component checks every route; if the check errors or is missing, access is DENIED by default — never allowed. Default-deny is the exam's recurring phrase.
- **Input validation** — Every request field is validated on the trusted side (server) and malformed input is rejected — the same requirement as OWASP 5.1.a, applied to API payloads.
- **401 vs 403** — 401 Unauthorized means missing/invalid/expired credentials (unauthenticated); 403 Forbidden means authenticated but insufficient role or scope. Both are fail-secure responses; a 200 produced by an errored authz check is insecure.
- **Security middleware / dependencies** — FastAPI dependencies and HTTP middleware centralize token checks and TLS enforcement so every route inherits them — the single site-wide component pattern from OWASP 5.1.c applied to APIs. *(tool: FastAPI)*

### Installation & setup — FastAPI + uvicorn

1. **Install FastAPI and uvicorn (pip)**

```bash
export ACME_API_TOKEN="$(openssl rand -hex 16)"  # lab token; production injects from the secret store
python3 -m pip install --user fastapi uvicorn
```

*official PyPI packages fastapi and uvicorn; Pydantic (input validation) and fastapi.security ship inside fastapi. Alternative: python3 -m pip install "fastapi[standard]" which bundles uvicorn*

2. **Verify**

```bash
python3 -c "import fastapi, uvicorn; print(fastapi.__version__, uvicorn.__version__)"
```

*both imports must succeed*

3. **Run the hardened API**

```bash
uvicorn main:app --port 8000 --ssl-certfile /etc/nginx/tls/acme-web.crt --ssl-keyfile /etc/nginx/tls/acme-web.key  # TLS ON, or the tls_only middleware 403s every local request
```

*start the module defining `app`; curl /api/v1/inventory without credentials to confirm 401*


### How it works: four defense layers

A hardened REST API answers 'who are you' (token in a header), 'protect what is in flight' (TLS only), 'where do credentials live' (secret store), and 'what happens when the check breaks' (deny by default). Acme Corp exposes its automation API and asks a reviewer how to secure it end-to-end; the matrix item (D5-Q13 style) is literally this mapping of requirement to practice.
**Requirement to practice — the matrix the exam drills**

| Requirement | Practice | Why |
|---|---|---|
| Carry the auth token to the API | Token in the Authorization header | Query strings and bodies leak into logs and history |
| Protect authenticated traffic in transit | TLS, no insecure fallback | Prevents credential interception and downgrade |
| Avoid committing credentials | Secret store, runtime read | Committed secrets are permanent public exposure |
| Deny access when an authz check errors | Fail-secure access control | Default-deny closes the check instead of bypassing it |
> **Tip:** Each row maps to exactly one practice column. Train the four pairs until recall is instant — the matrix item gives no partial credit for mixing rows.

### Authorization header patterns

- Bearer scheme: Authorization: Bearer <access_token> — the OAuth2+ presentation (topic 5.3) and the exam's canonical answer.
- API-key headers (X-API-Key and vendors' variants): still header-based, still TLS-only; acceptable for simple machine-to-machine keys.
- Never in the URL: query-string tokens are captured by access logs, proxy logs, browser history, and referrer headers.
- Header presentation is the standard (RFC 6750 also defines a discouraged, tightly constrained form-body method; token-endpoint POST bodies over TLS are normal).
*Secure vs insecure credential presentation* (bash)

```bash
# SECURE: token travels in the Authorization header, over TLS only
curl -s https://api.acme.example/api/v1/inventory \
  -H 'Authorization: Bearer AT-9f3a1c7e2b'

# INSECURE: token in the query string — logged by proxies, servers, browser history
curl -s 'https://api.acme.example/api/v1/inventory?token=AT-9f3a1c7e2b'

# API-key variant (some vendor APIs): still a header, still TLS-only
curl -s https://api.acme.example/api/v1/inventory -H 'X-API-Key: acme_key_7d2e'
```
**Fail-secure status codes**

| Status | Meaning | Fail-secure behavior |
|---|---|---|
| 401 Unauthorized | Missing, invalid, or expired credentials | Deny — the handler never executes |
| 403 Forbidden | Authenticated but role/scope insufficient | Deny — including when the authz check ERRORS |
| 200 on authz error | INSECURE pattern | Never — access controls fail closed (deny by default) |

### Code & configuration in practice: FastAPI

The hardened endpoint below combines every layer: bearer-token dependency that fails securely, Pydantic input validation, the accepted token read from the secret store at runtime, and middleware enforcing TLS with no insecure fallback. This is the shape Module 2 hardening tasks target.
*Hardened FastAPI endpoint: token, TLS, store-read secret, deny-by-default* (python)

```python
import os, secrets
from fastapi import FastAPI, Depends, HTTPException, Path, Request, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field

app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)   # hardened API: no public docs endpoints
bearer = HTTPBearer(auto_error=False)          # we enforce fail-secure ourselves

# Secrets read from the secret store at runtime — never hardcoded (topic 5.4)
API_TOKEN = os.environ["ACME_API_TOKEN"]       # injected by the secret manager

def authorize(creds: HTTPAuthorizationCredentials | None = Depends(bearer)):
    try:
        ok = creds is not None and secrets.compare_digest(creds.credentials.encode(), API_TOKEN.encode())
    except Exception:
        ok = False                             # authz check ERRORED -> deny by default
    if not ok:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED,
                            detail="unauthorized")   # generic message, fail-secure
    return creds

class InventoryQuery(BaseModel):               # 5.1.a input validation on the trusted side
    site: str = Field(pattern=r"^[A-Za-z0-9_-]{1,64}$")

DEVICE_TABLE = {"site-a": ["ios-xe-01", "csr-8000v-02"], "site-b": ["nexus-9300-01"]}

def lookup_devices(site):
    return DEVICE_TABLE.get(site, [])

@app.middleware("http")
async def tls_only(request: Request, call_next):
    scheme = request.url.scheme  # trust X-Forwarded-Proto ONLY when set by YOUR proxy (overwrite it at nginx); trusting a client-supplied header lets anyone spoof https
    if scheme != "https":                      # no insecure fallback — refuse plaintext
        return JSONResponse({"error": "TLS required"}, status_code=403)
    return await call_next(request)

@app.get("/api/v1/inventory")
async def inventory(q: InventoryQuery = Depends(),
                    creds: HTTPAuthorizationCredentials = Depends(authorize)):
    return {"site": q.site, "devices": lookup_devices(q.site)}  # validated input only here
```

### End-to-end hardening checklist & pitfalls

1. Require a token in the Authorization header on every non-public route — one central dependency, no route may skip it.
2. Validate every input field server-side; reject malformed input (422/400).
3. Read signing keys and accepted tokens from the secret store at runtime.
4. Enforce TLS with no insecure fallback; redirect-only HTTP vhosts.
5. Make access controls fail securely: any authz error denies access.
6. Return generic errors — no stack traces; log failures server-side only.
7. Disable public docs endpoints (/docs, /redoc, /openapi.json) on hardened APIs.
8. Test the negative path: missing token -> 401; bad scope -> 403; plaintext -> 403; authz exception -> deny.
- Allow-by-default on authz exceptions — the classic insecure pattern; fail closed.
- Tokens in URLs — proxy/access logs capture them permanently.
- Hardcoded accepted tokens in source — commit them and they are public forever.
- Per-route hand-rolled auth — drift between routes; use one dependency/middleware.
- Stack traces in error bodies — generic messages, details to logs only.
- Public /docs exposing the API surface to anyone unauthenticated.
> **Warning:** Fail-secure is the phrase the exam repeats: when the access-control check ERRORS or is MISSING, the answer is always deny (401/403), never allow. Any option that 'keeps the endpoint working on error' is the wrong choice.

### Exam tips

- Token presentation: Authorization header (Bearer) — query strings, plain-text bodies, and cookies-only are distractors.
- Correct multiple-answer set: token in header; TLS with no insecure fallback; secrets from a secure store. 'Allow by default on failure' is wrong.
- Matrix items map requirement -> practice one-to-one; memorize the four pairs in the first section's table.
- Module 2 hardening tasks: bearer dependency + TLS-only middleware + store-read secret + deny-by-default — build all four.
<details>
<summary>Worked example: how is the auth token presented to the API?</summary>

Scenario: options are (A) URL query string, (B) Authorization header with Bearer, (C) request body as plain text, (D) cookie only.

Reasoning: query strings are copied into proxy logs, server access logs, browser history, and referrer headers. Plain-text bodies are logged and cached. Cookies are session-oriented, not the bearer pattern for APIs. The standard is the Authorization header: Authorization: Bearer <token>, carried only over TLS.

Answer: B — the Authorization header with a Bearer token. This also matches the OAuth2+ presentation from topic 5.3.

</details>
<details>
<summary>Worked example: matrix — requirement to practice</summary>

Scenario: a matrix lists four requirements — carry the auth token to the API; protect authenticated traffic in transit; avoid committing credentials; deny access when an authz check errors — against columns token-in-header, TLS, secret-store, fail-secure-access-control.

Reasoning: carrying the token is the header pattern; protecting traffic in transit is TLS with no fallback; avoiding committed credentials is the secret store runtime read; denying on authz error is fail-secure access control. Each requirement names exactly one practice.

Answer: tick r1-c1, r2-c2, r3-c3, r4-c4 — one tick per row, no cross-column guesses. The requirement's keyword (token/traffic/credentials/error) picks the column.

</details>

### Key takeaways

- Four layers: Bearer/API-key header credential, TLS-only transport with no fallback, secrets from the store injected at startup (fail loudly if absent), and one fail-secure authorization dependency.
- Compare secrets in constant time on encoded bytes (compare_digest) — raw non-ASCII strings raise TypeError.
- Disable docs completely for hardened APIs: docs_url=None AND openapi_url=None (leaving openapi_url exposes /openapi.json).
- Trust X-Forwarded-Proto only when your own proxy overwrites it (a client-supplied header is spoofable), validate input server-side with Pydantic/Path (Path(), not Query(), for path parameters), and keep errors generic with 401 for unauthenticated vs 403 for unauthorized.

### Subtopic breakdown

#### Token header patterns (Bearer / API key)

Tokens are presented in headers: Authorization: Bearer <token> is the standard OAuth2+ presentation, and vendor APIs sometimes use custom headers such as X-API-Key. Both are header-based credentials that require TLS-only transport. Credentials never travel in URL query strings — proxies, server access logs, browser history, and referrer headers capture them permanently — nor in plain-text bodies, which are logged, cached, and replayed.
FastAPI expresses both patterns: HTTPBearer for Authorization: Bearer and APIKeyHeader for X-API-Key. The dependency extracts the credential, compares it in constant time, and raises 401 with a generic detail on mismatch — fail-secure. Acme's review found a token passed as ?token=... in the inventory URL; that maps directly to the header-pattern requirement.
*API-key header dependency with constant-time compare* (python)

```python
import os
import secrets
from fastapi import Depends, FastAPI, HTTPException, status
from fastapi.security import APIKeyHeader

app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
api_key_scheme = APIKeyHeader(name="X-API-Key", auto_error=False)
API_KEY = os.environ["ACME_API_KEY"]        # read from the secret store at runtime

def require_api_key(key: str | None = Depends(api_key_scheme)):
    # header-based credential; constant-time compare; fail-secure -> 401 on miss
    if key is None or not secrets.compare_digest(key, API_KEY):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED,
                            detail="unauthorized")
    return key

@app.get("/api/v1/inventory")
async def inventory(key: str = Depends(require_api_key)):
    # Bearer variant: Authorization: Bearer <token> — never a query string
    return {"site": "site-a", "devices": ["ios-xe-01"]}
```
> **Warning:** Query-string tokens are captured by proxy and access logs permanently. Headers only — Bearer or API-key — carried over TLS.

#### TLS-only transport with no insecure fallback

All authenticated or sensitive traffic runs over TLS, and a failed TLS connection must never fall back to an insecure connection. HTTP endpoints exist only to 301-redirect to HTTPS — they never serve plaintext content. Clients verify certificates against the system trust store (CAfile) rather than disabling verification, so forged or expired certificates are rejected at the handshake.
Enforcement stacks across three places: the server refuses to serve plaintext, the client refuses non-https URLs and detected downgrades, and certificate verification stays on with hostname checking. This is OWASP communication security (5.1.f) applied to API transport. Acme's API retrying over http:// when TLS failed is the violation the exam asks you to recognize.
*Redirect-only HTTP vhost and verified TLS-only calls* (bash)

```bash
# The HTTP vhost ONLY redirects — plaintext is never served (no insecure fallback)
curl -s -o /dev/null -w "%{http_code} %{redirect_url}\n" \
  http://api.acme.example/api/v1/inventory
# -> 301 https://api.acme.example/api/v1/inventory

# TLS-only API call with certificate verification ON (forged/expired certs rejected)
curl -s https://api.acme.example/api/v1/inventory \
  --cacert /etc/ssl/certs/ca-certificates.crt \
  -H "Authorization: Bearer $ACME_API_TOKEN"

# A client that retries over http:// when TLS fails violates 5.1.f — never downgrade
```
> **Warning:** 'Fall back to HTTP if TLS fails' is always wrong. TLS for all authenticated/sensitive content, one standard TLS implementation, no insecure fallback.

#### Secrets from the store

The API's accepted tokens, signing keys, and client secrets are read at runtime from a secret store — never hardcoded in source. Injection patterns include environment variables from an orchestrator (Kubernetes envFrom), Vault API reads after authentication, or cloud secret-manager SDK calls. The source references only the variable name or store path; the value lives in memory only and is never written to disk.
Startup must fail loudly when the secret is missing — an explicit raise or KeyError, never a silent empty default that hides misconfiguration. Logging the token or printing it in debug output leaks the store's contents into log systems. Hardcoded accepted tokens in source are committed and become public forever, which is why the store-read pattern is mandatory here.
*Fail-secure startup read of the injected API token* (python)

```python
import logging
import os

logging.basicConfig(filename="/var/log/automation/api_audit.log", level=logging.INFO)

def load_api_token():
    # fail-secure startup: explicit raise — never a silent empty default
    token = os.environ.get("ACME_API_TOKEN")   # injected by the secret manager
    if not token:
        logging.error("ACME_API_TOKEN not injected — refusing to start")
        raise RuntimeError("secret missing; fail-secure startup")
    return token

API_TOKEN = load_api_token()   # in memory only — never logged, never written to disk
# INSECURE: API_TOKEN = "acme_live_9f3a1c7e2b"  # hardcoded -> committed forever
```
> **Warning:** os.environ.get('TOKEN', '') hides misconfiguration — fail loudly at startup. Never log the token value; logging leaks the store's contents.

#### Fail-secure access control

A single authorization component checks every route; if the check errors or is missing, access is denied by default — never allowed. Default-deny is the exam's recurring phrase: 401 means missing, invalid, or expired credentials and 403 means authenticated but insufficient role or scope, both fail-secure responses; a 200 produced by an errored authorization check is insecure. FastAPI expresses the pattern as one dependency or middleware that every route inherits.
The central check wraps credential verification in try/except that converts ANY exception into denial, so a broken authorization layer can never accidentally grant access. Routes declare the dependency once and no route may skip it — the single site-wide component pattern from OWASP 5.1.c applied to APIs.
*One site-wide guard that denies on any error* (python)

```python
import os
import secrets
from fastapi import Depends, FastAPI, HTTPException, Request, status

app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
API_TOKEN = os.environ["ACME_API_TOKEN"]   # injected at runtime from the store

def guard(request: Request):
    # ONE site-wide authorization component for every route (OWASP 5.1.c pattern)
    try:
        header = request.headers.get("authorization", "")
        ok = header.startswith("Bearer ") and secrets.compare_digest(
            header.removeprefix("Bearer "), API_TOKEN)
    except Exception:
        ok = False                          # authz check ERRORED -> deny (fail-secure)
    if not ok:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "unauthorized")
    return True

@app.get("/api/v1/devices", dependencies=[Depends(guard)])
async def devices():
    return {"devices": ["csr-8000v-02"]}    # route inherits the central check
```
> **Warning:** Allow-by-default on authorization exceptions is the classic insecure pattern — fail closed. An errored or missing check always means deny (401/403).

#### Input validation

Every request field is validated on the trusted side (the server) and malformed input is rejected — the same requirement as OWASP 5.1.a applied to API payloads. Pydantic models with Field patterns enforce shape at the boundary: a request that fails validation never reaches the handler and receives 400 or 422 instead. Allowlist regexes beat blocklists, and length bounds prevent oversized payloads.
Validation covers path parameters, query parameters, and JSON bodies uniformly. The handler only ever sees validated data, which shrinks the surface but does not replace parameterized queries inside handlers once the boundary validates strictly. Acme's review found a site parameter reaching the device lookup unvalidated — a 5.1.a violation mapped onto this API.
*Server-side validation rejecting malformed input at the boundary* (python)

```python
import re
from fastapi import FastAPI, HTTPException, Query

app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)

def validate_interface(name: str) -> str:
    # trusted-side validation; every failure REJECTS (5.1.a applied to API payloads)
    if not re.fullmatch(r"[A-Za-z0-9_./-]{1,64}", name):
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "invalid interface name")
    return name

@app.get("/api/v1/interfaces/{name}")
async def show_interface(name: str = Path(min_length=1, max_length=64, pattern=r"^[A-Za-z0-9_./-]{1,64}$")):  # Path(), not Query(), for PATH params
    name = validate_interface(name)   # malformed input -> 400, handler never runs
    return {"interface": name, "status": "up"}
```
> **Warning:** Client-side checks are UX, not security — attackers post directly to the API. Validate server-side and reject on every failure.


### Hands-on lab task (Module 2 style)

> **Task — Secure Acme's inventory endpoint end-to-end:** Acme Corp exposes an inventory REST API and must harden it after the security review: require a bearer token in the Authorization header (compared securely against a token read from the secret store at runtime), validate the site query parameter server-side, refuse any plaintext request (no insecure fallback), disable public docs, and deny access by default when the authorization check errors. Implement the FastAPI app and prove the negative paths.

```python

import os, secrets
from fastapi import FastAPI, Depends, HTTPException, Path, Request, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field

app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)      # hardened: no public docs endpoints
bearer = HTTPBearer(auto_error=False)              # enforce fail-secure ourselves

API_TOKEN = os.environ["ACME_API_TOKEN"]           # secret store injection at runtime

def authorize(creds: HTTPAuthorizationCredentials | None = Depends(bearer)):
    try:
        ok = creds is not None and secrets.compare_digest(creds.credentials.encode(), API_TOKEN.encode())
    except Exception:
        ok = False                                 # authz error -> DENY by default
    if not ok:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="unauthorized")
    return creds

class InventoryQuery(BaseModel):                    # server-side input validation
    site: str = Field(pattern=r"^[A-Za-z0-9_-]{1,64}$")

DEVICE_TABLE = {"site-a": ["ios-xe-01", "csr-8000v-02"], "site-b": ["nexus-9300-01"]}

@app.middleware("http")
async def tls_only(request: Request, call_next):
    scheme = request.url.scheme  # trust X-Forwarded-Proto ONLY when set by YOUR proxy (overwrite it at nginx); trusting a client-supplied header lets anyone spoof https
    if scheme != "https":                          # no insecure fallback
        return JSONResponse({"error": "TLS required"}, status_code=403)
    return await call_next(request)

@app.get("/api/v1/inventory")
async def inventory(q: InventoryQuery = Depends(),
                    creds: HTTPAuthorizationCredentials = Depends(authorize)):
    return {"site": q.site, "devices": DEVICE_TABLE.get(q.site, [])}

```

*Verification:* curl without credentials returns 401 with generic detail 'unauthorized'; curl with '-H Authorization: Bearer $ACME_API_TOKEN' returns the devices JSON for a valid site; requests with X-Forwarded-Proto: http (or plain http://) get 403 'TLS required' — no insecure fallback; GET /docs and GET /openapi.json return 404 (docs_url AND openapi_url disabled); malformed site input fails Pydantic validation (422); grep for the literal token value in source returns nothing (token comes from the secret store).

### Practice questions (scenario-driven)

**D5-Q11.** *(Topic 5.5 · single-choice)* How is the auth token typically presented to a REST API?

- A. In the Authorization header (e.g. Bearer <token>)
- B. In the URL query string
- C. In a cookie only
- D. In the request body as plain text

<details>
<summary>Answer & explanation</summary>
**A.** The token is presented in the Authorization header (Bearer <token>). URL query strings (B) and bodies (D) leak/expose credentials; cookies (C) are session-oriented, not the standard bearer pattern.
</details>

**D5-Q12.** *(Topic 5.5 · multiple-answer)* Which are correct REST API security practices? (Select all that apply)

- A. Let access-control checks allow access by default on failure
- B. Use TLS for all authenticated/sensitive traffic (no insecure fallback)
- C. Present the token in the Authorization header
- D. Read secrets from a secure store (never hardcoded)

<details>
<summary>Answer & explanation</summary>
**B, C, D.** Token in the Authorization header, TLS always, secrets from a secure store. A is wrong — access controls must fail securely (deny by default), not allow on failure.
</details>

**D5-Q13.** *(Topic 5.5 · matrix)* Tick the correct security practice for each requirement:

| Requirement | Secret store | Fail-secure access control | TLS | Token in header |
|---|---|---|---|---|
| Deny access when an authz check errors |  |  |  |  |
| Protect authenticated traffic in transit |  |  |  |  |
| Carry the auth token to the API |  |  |  |  |
| Avoid committing credentials |  |  |  |  |

<details>
<summary>Answer & explanation</summary>
**Carry the auth token to the API → Token in header; Protect authenticated traffic in transit → TLS; Avoid committing credentials → Secret store; Deny access when an authz check errors → Fail-secure access control.** Carry auth token → token in header; protect traffic → TLS; avoid committing → secret store; deny on authz error → fail-secure access control.
</details>

**D5-Q19.** *(Topic 5.5 · drag-and-drop)* Match each REST-API hardening control to its purpose:

Options: Present the access token to the resource server (never in the URL, never the client_secret) · Constant-time token comparison (no timing leak; bytes avoid non-ASCII TypeErrors) · Transport confidentiality/integrity for credentials in transit · Reject malformed input on the trusted system before handlers run

<details>
<summary>Answer & explanation</summary>
**Authorization: Bearer <token> header → Present the access token to the resource server (never in the URL, never the client_secret); secrets.compare_digest on UTF-8 bytes → Constant-time token comparison (no timing leak; bytes avoid non-ASCII TypeErrors); TLS-only enforcement, no plaintext fallback → Transport confidentiality/integrity for credentials in transit; Server-side Pydantic validation → Reject malformed input on the trusted system before handlers run.** Token in header, constant-time compare of encoded bytes, TLS with no insecure fallback, and server-side schema validation are the four layered controls. Disabling /openapi.json (not only /docs) is part of the same hardening.
</details>

> **Summary:** A secured REST API presents tokens in the Authorization header (Bearer or API-key headers), runs TLS-only with no insecure fallback, reads secrets from a store at runtime, and denies access by default when any access-control check errors. Together with server-side input validation and generic error messages, these four layers are exactly what the matrix items map.

---
