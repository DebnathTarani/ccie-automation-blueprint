# Domain 5.0 — Security (15%)

Learning resources gathered for the Domain 5 topics. These are research aids for going deeper; the
course itself is in `../course/05-security.md`. Domain 5 is 15% of the exam and covers OWASP secure
coding practices, CSR/certificate creation with OpenSSL, OAuth2+ tokens, secret management, and
securing REST APIs with tokens/headers/secrets.

## Topic coverage

- **5.1** Leverage OWASP secure coding practices into all solutions to meet given requirements
  - 5.1.a Input validation
  - 5.1.b Authentication and password management
  - 5.1.c Access control
  - 5.1.d Cryptographic practices
  - 5.1.e Error handling and logging
  - 5.1.f Communication security
- **5.2** Create a Certificate Signing Request (CSR) by using OpenSSL; send CSR to a provided
  Certificate Authority; and use the certificate to secure a web application
- **5.3** Use OAuth2+ to obtain an authentication token
- **5.4** Use a secret management system to secure an application
- **5.5** Use tokens, headers, and secrets to secure a REST API

---

## 5.1 — OWASP secure coding practices

The OWASP Secure Coding Practices Quick Reference Guide is the canonical checklist. The six v1.2
subtopics map to its sections:

- **5.1.a Input validation** — conduct all data validation on a trusted system; all validation
  failures result in input rejection; if hazardous input must be allowed, add controls. Prevents
  injection/overflow.
- **5.1.b Authentication & password management** — require auth for all non-public resources; enforce
  on a trusted system; use centralized auth controls; **fail securely**; store credentials with
  cryptographically strong one-way salted hashes (not MD5); send credentials only over HTTP POST on an
  encrypted connection; use MFA for high-value accounts.
- **5.1.c Access control** — use a single site-wide component to check authorization; access controls
  fail securely; restrict access to services to authorized users only.
- **5.1.d Cryptographic practices** — cryptographic modules fail securely; use strong algorithms
  (authenticated AES, SHA-256+ for integrity); validate certificates including hostname verification.
- **5.1.e Error handling & logging** — error handlers must not display debugging/stack-trace info; use
  generic error messages; security-control error handling denies access by default; log on a trusted
  system (success + failure of security events); restrict log access; log input-validation/auth/access
  failures; use a cryptographic hash to validate log integrity.
- **5.1.f Communication security** — failed TLS connections must not fall back to insecure; use TLS for
  all authenticated/sensitive content; use a single standard TLS implementation configured appropriately.

Sources:
- OWASP Secure Coding Practices Quick Reference Guide: https://owasp.org/www-project-secure-coding-practices-quick-reference-guide/stable-en/02-checklist/05-checklist
- OWASP Secure Code Review Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/Secure_Code_Review_Cheat_Sheet.html
- OWASP Top 10 (SignMyCode): https://medium.com/@signmycode/owasp-secure-coding-practices-top-10-web-app-security-vulnerabilities-548e7abc02fa

---

## 5.2 — Create a CSR with OpenSSL and secure a web application

A **Certificate Signing Request (CSR)** is a PEM block containing your public key + distinguished name
(DN), sent to a Certificate Authority (CA) to be signed into an X.509 certificate. OpenSSL's `req`
utility generates both the private key and the CSR.

```bash
# Generate a 2048-bit RSA private key + CSR in one command (snippet)
openssl req -newkey rsa:2048 -keyout PRIVATEKEY.key -out MYCSR.csr
# -newkey rsa:2048  -> new 2048-bit RSA key
# -keyout           -> where to save the private key
# -out              -> where to save the CSR
```

Workflow: generate key + CSR → send CSR to the CA → CA returns a signed certificate → install the
certificate (+ private key) to secure the web application (TLS).

Sources:
- Manually generate a CSR using OpenSSL (SSL.com): https://www.ssl.com/how-to/manually-generate-a-certificate-signing-request-csr-using-openssl/
- OpenSSL Essentials (DigitalOcean): https://www.digitalocean.com/community/tutorials/openssl-essentials-working-with-ssl-certificates-private-keys-and-csrs
- How to create a CSR using OpenSSL (golinuxcloud): https://www.golinuxcloud.com/openssl-generate-csr/
- Generating a CSR with OpenSSL (TutorialsPoint): https://www.tutorialspoint.com/article/how-to-generate-a-certificate-signing-request-csr-with-openssl

---

## 5.3 — Use OAuth2+ to obtain an authentication token

OAuth2+ is an authorization framework: a client obtains an **access token** from an authorization
server (client credentials grant for machine-to-machine), then presents that token to a resource
server. Tokens are short-lived and scoped.

```text
# OAuth2+ client credentials flow (pseudocode)
1. Client authenticates to the authorization server (client_id + client_secret)
2. Authorization server issues a short-lived access token
3. Client presents the token to the resource server (Authorization: Bearer <token>)
4. Resource server validates the token + scope; refresh when expired
```

Sources:
- OAuth2+ / Cisco APIs token flows (Cisco developer docs)
- OAuth 2.0 RFC 6749 (IETF)

---

## 5.4 — Use a secret management system to secure an application

Secrets (API tokens, passwords, keys) must be stored in a **secret management system** (Vault, cloud
secret managers, env-var injection) — never hardcoded or committed. The application reads secrets at
runtime from the secure store.

```text
# Secret management (pseudocode)
- Store secrets in a secret manager (Vault / cloud secret store / env injection)
- Never commit secrets to source control
- Read secrets at runtime; rotate/revoke on schedule
- Scope access to secrets per service/user
```

Sources:
- HashiCorp Vault secrets management docs
- OWASP: store authentication credentials for external services in a secure store

---

## 5.5 — Use tokens, headers, and secrets to secure a REST API

A REST API is secured by presenting **tokens** in **headers** (e.g. `Authorization: Bearer <token>`),
with **secrets** stored securely. Combine: auth token in a header, TLS for transport, secrets from a
secure store, and access-control checks that fail securely.

```text
# Securing a REST API (pseudocode)
- Token in the Authorization header (Bearer <token>)
- TLS for all authenticated/sensitive traffic (no insecure fallback)
- Secrets read from a secret store (never hardcoded)
- Access-control checks fail securely; validate input
```

Sources:
- OWASP Secure Coding Practices (communication security, access control)
- Cisco API security documentation

---

## Domain 5 exam-weight note

Domain 5 is **15% of the exam**. It is the security domain: OWASP secure coding (5.1), CSR/cert
creation (5.2), OAuth2+ tokens (5.3), secret management (5.4), and REST API security (5.5). Expect
scenario-driven items on which practice fits a requirement, match-a-practice-to-purpose, and
troubleshooting insecure patterns (hardcoded secrets, TLS fallback, stack-trace disclosure).