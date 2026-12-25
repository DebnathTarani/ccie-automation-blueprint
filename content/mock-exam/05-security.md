# Mock Exam — Domain 5.0 Security (15%)

A scenario-driven question bank mirroring the real CCIE Automation Module 1 item types:
**single-choice, multiple-answer, drag-and-drop, and matrix decision tables.** Attempt all questions
first (no going back, as in the real exam), then check the answer key at the bottom. Each question
references the topic it covers so you can jump back to the course for review.

> **Shared scenario (Domain 5):** *Acme Corp hardens its automation platform against a security
> review. A CTO email and chat transcripts evolve question-by-question: OWASP practices across the
> codebase, a CSR for the web app's TLS, OAuth2+ tokens for API access, a secret store for credentials,
> and a secured REST API. Several answer options will look plausible — resolve them by combining the
> scenario with the business and technical requirements, not by recall.*

---

### Questions

**D5-Q1.** *(Topic 5.1 · single-choice)* Which OWASP practice is violated when a login error reveals
which credential field was wrong?
- A. Input validation
- B. Authentication & password management (auth failure responses should not indicate which part was incorrect)
- C. Access control
- D. Communication security

**D5-Q2.** *(Topic 5.1 · multiple-answer)* Which are correct OWASP secure-coding practices? *(Select
all that apply)*
- A. All validation failures should result in input rejection
- B. Access controls should fail securely
- C. Failed TLS connections should not fall back to an insecure connection
- D. Error handlers should display stack-trace info for debugging

**D5-Q3.** *(Topic 5.1 · drag-and-drop)* Match each OWASP subtopic to its core requirement:

| Subtopic | Core requirement |
|---|---|
| 5.1.a Input validation | (match) |
| 5.1.b Authentication & password mgmt | (match) |
| 5.1.c Access control | (match) |
| 5.1.d Cryptographic practices | (match) |
| 5.1.e Error handling & logging | (match) |
| 5.1.f Communication security | (match) |

Options: *validate all data on a trusted system; reject failures · require auth; fail securely; salted
hashes; POST over TLS · single authz component; fail securely; restrict to authorized users · crypto
fails securely; strong algorithms; validate certs · no stack traces; deny by default; log on trusted
system · TLS always; no insecure fallback*

**D5-Q4.** *(Topic 5.2 · single-choice)* Which OpenSSL command generates a private key and a CSR
together?
- A. `openssl req -newkey rsa:2048 -keyout KEY.key -out CSR.csr`
- B. `openssl verify CSR.csr`
- C. `openssl enc -aes-256-cbc`
- D. `openssl dgst -sha256`

**D5-Q5.** *(Topic 5.2 · multiple-answer)* Which are correct CSR/certificate facts? *(Select all that
apply)*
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

**D5-Q7.** *(Topic 5.3 · single-choice)* In the OAuth2+ client credentials flow, what does the client
present to the resource server?
- A. The client_secret in the URL
- B. A short-lived access token in the Authorization header
- C. The private key in the body
- D. A CSR

**D5-Q8.** *(Topic 5.3 · multiple-answer)* Which are correct OAuth2+ facts? *(Select all that apply)*
- A. Access tokens are short-lived and scoped
- B. The resource server validates the token and its scope
- C. Tokens should be refreshed when expired
- D. The client_secret is sent to the resource server as the access token

**D5-Q9.** *(Topic 5.4 · single-choice)* How should an application obtain its secrets?
- A. Hardcode them in source and commit
- B. Read them from a secret management system at runtime (never committed)
- C. Put them in a comment in the source
- D. Store them in the device running-config

**D5-Q10.** *(Topic 5.4 · multiple-answer)* Which are correct secret-management practices? *(Select
all that apply)*
- A. Never commit secrets to source control
- B. Read secrets at runtime from the secure store
- C. Rotate/revoke secrets on schedule
- D. Store secrets in a public code comment for visibility

**D5-Q11.** *(Topic 5.5 · single-choice)* How is the auth token typically presented to a REST API?
- A. In the URL query string
- B. In the `Authorization` header (e.g. `Bearer <token>`)
- C. In the request body as plain text
- D. In a cookie only

**D5-Q12.** *(Topic 5.5 · multiple-answer)* Which are correct REST API security practices? *(Select
all that apply)*
- A. Present the token in the Authorization header
- B. Use TLS for all authenticated/sensitive traffic (no insecure fallback)
- C. Read secrets from a secure store (never hardcoded)
- D. Let access-control checks allow access by default on failure

**D5-Q13.** *(Topic 5.5 · matrix)* Tick the correct security practice for each requirement:

| Requirement | Token in header | TLS | Secret store | Fail-secure access control |
|---|---|---|---|---|
| Carry the auth token to the API | | | | |
| Protect authenticated traffic in transit | | | | |
| Avoid committing credentials | | | | |
| Deny access when an authz check errors | | | | |

**D5-Q14.** *(Topic 5.1 · matrix)* Tick the correct OWASP subtopic for each requirement:

| Requirement | Input validation | Auth & password mgmt | Access control | Crypto | Error handling & logging | Communication security |
|---|---|---|---|---|---|---|
| Reject malformed input | | | | | | |
| Use salted one-way password hashes | | | | | | |
| Restrict services to authorized users | | | | | | |
| Never fall back from TLS to insecure | | | | | | |

**D5-Q15.** *(Topic 5.2 · single-choice)* What does the Common Name (CN) field in a CSR specify?
- A. The private key passphrase
- B. The hostname/domain the certificate is issued for
- C. The CA's signing algorithm
- D. The token scope

**D5-Q16.** *(Topic 5.3 · single-choice)* In OAuth2+, what authenticates the client to the
authorization server to obtain a token?
- A. The access token
- B. The client_id + client_secret (client credentials grant)
- C. The CSR
- D. The bearer header

---

## Answer Key

| Q | Type | Answer | Topic | Explanation |
|---|---|---|---|---|
| D5-Q1 | single | **B** | 5.1 | Auth failure responses should not indicate which part of the authentication data was incorrect — revealing "invalid password" aids enumeration. This is an authentication/password-management violation. |
| D5-Q2 | multi | **A, B, C** | 5.1 | Reject on validation failure, fail access controls securely, and never fall back from TLS to insecure. D is wrong — error handlers must NOT display debugging/stack-trace information. |
| D5-Q3 | drag | 5.1.a → validate on trusted system/reject failures; 5.1.b → require auth/fail securely/salted hashes/POST over TLS; 5.1.c → single authz component/fail securely/restrict access; 5.1.d → crypto fails securely/strong algorithms/validate certs; 5.1.e → no stack traces/deny by default/log on trusted system; 5.1.f → TLS always/no insecure fallback | 5.1 | This mapping is the heart of topic 5.1 and a common drag-and-drop/match item. |
| D5-Q4 | single | **A** | 5.2 | `openssl req -newkey rsa:2048 -keyout KEY.key -out CSR.csr` generates a 2048-bit RSA private key and a CSR in one command. verify checks a cert, enc encrypts, dgst hashes — none produce a CSR. |
| D5-Q5 | multi | **A, B, C** | 5.2 | A CSR = public key + DN; Common Name is required; the private key stays secret. D is wrong — the CSR contains the public key, not the private key. |
| D5-Q6 | drag | **Generate key + CSR → send CSR to the CA → install the certificate + key** | 5.2 | The CA signs the CSR into a certificate, which you then install to secure the app. |
| D5-Q7 | single | **B** | 5.3 | The client obtains a short-lived access token from the authorization server and presents it in the Authorization: Bearer header. The client_secret authenticates to the authorization server (not the resource server); a private key/CSR are for TLS, not OAuth2+. |
| D5-Q8 | multi | **A, B, C** | 5.3 | Tokens are short-lived/scoped; the resource server validates token + scope; refresh on expiry. D is wrong — the client_secret authenticates to the authorization server to obtain a token; it is never itself the access token. |
| D5-Q9 | single | **B** | 5.4 | Secrets belong in a secret management system (Vault/cloud/env injection), read at runtime — never committed. Hardcoding (A) leaks credentials; comments (C) and running-config (D) are not secure secret storage. |
| D5-Q10 | multi | **A, B, C** | 5.4 | Never commit secrets; read at runtime from the secure store; rotate/revoke on schedule. D is wrong — public comments leak secrets; that is the opposite of secure storage. |
| D5-Q11 | single | **B** | 5.5 | The token is presented in the Authorization header (Bearer <token>). URL query strings (A) and bodies (C) leak/expose credentials; cookies (D) are session-oriented, not the standard bearer pattern. |
| D5-Q12 | multi | **A, B, C** | 5.5 | Token in the Authorization header, TLS always, secrets from a secure store. D is wrong — access controls must fail securely (deny by default), not allow on failure. |
| D5-Q13 | matrix | Carry auth token → token in header; protect traffic → TLS; avoid committing → secret store; deny on authz error → fail-secure access control | 5.5 | Each requirement maps to one practice: bearer token in the Authorization header, TLS in transit, secret store for credentials, fail-secure access control. |
| D5-Q14 | matrix | Reject malformed input → input validation; salted hashes → auth & password mgmt; restrict to authorized users → access control; no TLS fallback → communication security | 5.1 | Input validation rejects malformed input; auth/password mgmt uses salted hashes; access control restricts users; communication security never falls back from TLS. |
| D5-Q15 | single | **B** | 5.2 | The Common Name (CN) specifies the hostname/domain the certificate is issued for. It is not a passphrase, signing algorithm, or token scope. |
| D5-Q16 | single | **B** | 5.3 | In the client credentials grant, the client_id + client_secret authenticate the client to the authorization server to obtain a token. The access token is presented to the resource server, not used to authenticate to the authorization server. |