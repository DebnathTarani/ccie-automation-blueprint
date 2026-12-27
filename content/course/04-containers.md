# Domain 4.0 — Containers (10%)

Create Docker images (including multi-stage Dockerfiles), package and deploy with Docker Compose, and create/troubleshoot Docker host and bridge-based networks. The smallest domain (10%), reworked in v1.2 (Kubernetes deployment tasks removed).

> **Shared scenario:** Acme Corp containers its network-automation tooling. A CTO email and chat transcripts evolve question-by-question: a multi-stage Dockerfile for a Python API, a Docker Compose stack (app + DB + telemetry collector), and bridge networks integrating the stack with external networks. Several answer options will look plausible — resolve them by combining the scenario with the business and technical requirements, not by recall.

---

## Topic 4.1 — Create a Docker image (including Multi-stage Dockerfile)

Mental model: a Dockerfile is a layered recipe executed top to bottom, and the final instructions (ENTRYPOINT/CMD) are a runtime contract. Exec form puts your app at PID 1 receiving signals directly; shell form wraps it in a shell that swallows them. Multi-stage builds keep compilers and caches out of the running image.

A Dockerfile is a declarative, layered recipe for a container image: an ordered list of instructions (FROM, RUN, COPY, WORKDIR, ENV, ARG, ENTRYPOINT, CMD, VOLUME) that the daemon executes top-to-bottom to produce filesystem layers plus a runtime contract. v1.2 targets the instructions behind each lettered subtopic — 4.1.a RUN through 4.1.f VOLUME — and multi-stage Dockerfiles that keep build tooling out of the final image. Expect both recognition items (instruction-to-purpose matching) and hands-on authorship tasks.

*Why it matters:* Module 1 items are single-choice (how to shrink an image), multiple-answer (Dockerfile facts), drag-and-drop match (instruction to purpose), and matrix (need to instruction); Module 2 tasks are hands-on multi-stage Dockerfile construction with build/run/inspect verification. Every lettered subtopic 4.1.a-f is potential answer-key material.

### Key concepts

- **4.1.a RUN - commands during image builds** — RUN executes a command in a new image layer during the build — install packages, compile code, fetch artifacts — and commits the result into that layer. Unlike CMD it runs at build time, not container start; chain related commands with && in one RUN so temporary files never persist in a later layer, and supply build-time values with ARG. *(tool: dockerfile)*
- **Layer caching** — Each RUN/COPY layer is cached keyed on the parent layer plus the instruction text and referenced ARG/ENV inputs (plain RUN does not hash files it reads inside the container; COPY layers are content-hashed, and RUN --mount=type=bind is the exception); when one layer changes, every later layer is rebuilt. Ordering instructions by change frequency — base image and dependency installs first, application code last — keeps rebuilds fast. *(tool: dockerfile)*
- **4.1.b ENTRYPOINT / CMD - entry point and initial commands** — ENTRYPOINT fixes the image's main executable; CMD supplies its default arguments and is replaced entirely by arguments passed to docker run. With an exec-form ENTRYPOINT, run arguments are appended to the entry point instead of replacing it; exec form also makes the app PID 1 so it receives SIGTERM directly for graceful shutdown. *(tool: dockerfile)*
- **4.1.c WORKDIR - working directories** — WORKDIR sets the working directory for every following instruction (RUN, CMD, COPY) and creates the directory if it does not exist. It replaces the anti-pattern of using RUN cd to change directories, which affects only that single RUN — the next instruction returns to the WORKDIR currently in effect (not "/"). *(tool: dockerfile)*
- **4.1.d ENV - environment variables that control the application** — ENV bakes environment variables into the image so both build instructions and the running container see them — the standard way to configure an app (APP_ENV, DB_HOST, LISTEN_PORT). ARG is build-time only: it exists for the build's use and never appears in the running container unless promoted into an ENV. *(tool: dockerfile)*
- **4.1.e .dockerignore - the Docker ignore file** — A .dockerignore file in the build-context root excludes files and directories from the context sent to the daemon, using the rooted pattern syntax (like .gitignore, but anchored at the context root). Its effects are on context size, upload time, cache stability, and accidental COPY bloat — it removes paths from the context; it never adds anything to the image. *(tool: dockerfile)*
- **4.1.f VOLUME - instruction vs bind mounts vs named volumes** — The VOLUME instruction declares a mount point; at container start Docker creates an anonymous volume for it, persisting data outside the writable layer but with no stable name. Named volumes (-v name:/path) and bind mounts (-v /host/path:/path) give explicit, reusable, host-visible storage instead. *(tool: dockerfile)*
- **Multi-stage builds** — A multi-stage Dockerfile names each FROM stage with AS (for example, FROM python:3.12-slim AS builder); build stages may carry compilers and package managers while the final stage copies only the artifacts it needs with COPY --from=builder. Build tooling, caches, and sources never enter the runtime image — the canonical answer to image-size problems. *(tool: dockerfile)*
- **Image vs container, PID 1 and exec (60-second primer)** — An IMAGE is a read-only layered template; a CONTAINER is a running instance (its own writable layer + PID 1 process). Exec-form ENTRYPOINT ["python"] makes python PID 1 so it receives SIGTERM directly; shell form wraps it in /bin/sh -c (sh becomes PID 1 and signals are trapped). The shell `exec` idiom replaces the shell with the app for the same reason.

### Installation & setup — Docker Engine

1. **Install with Docker's convenience script (get.docker.com)**

```bash
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh
```

*Official non-interactive installer for testing/development environments: it detects your distribution and installs the latest stable Docker Engine, containerd, and runc. Preview the planned steps first with sudo sh get-docker.sh --dry-run. Docker recommends the repository method for production hosts.*

2. **Install Docker Engine from Docker's apt repository (Ubuntu/Debian)**

```bash
sudo apt update
sudo apt install ca-certificates curl
sudo install -m 0755 -d /etc/apt/keyrings
sudo curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
sudo chmod a+r /etc/apt/keyrings/docker.asc
# Add Docker's apt source stanza (full block at docs.docker.com/engine/install/ubuntu), then:
sudo apt update
sudo apt install docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
```

*Recommended production method. Uninstall conflicting distribution packages first (docker.io, docker-compose, docker-buildx, podman-docker, containerd, runc). docker-compose-plugin provides the Compose CLI plugin used by topic 4.2.*

3. **Install Docker Engine from Docker's dnf repository (RHEL/Fedora)**

```bash
sudo dnf -y install dnf-plugins-core
sudo dnf config-manager --add-repo https://download.docker.com/linux/rhel/docker-ce.repo
sudo dnf install docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
sudo systemctl enable --now docker
```

*Accept the GPG key when prompted. On RHEL-family systems the docker service does not start automatically — enable --now starts it and enables it at boot.*

4. **Build engine: BuildKit is the default (Engine v23.0+)**

```bash
docker build -t acme-api:latest .
DOCKER_BUILDKIT=0 docker build -t acme-api:legacy .   # opt out to the legacy builder
```

*Since Docker Engine v23.0, docker build uses BuildKit by default for Linux images. The '# syntax=docker/dockerfile:1' parser directive selects the Dockerfile frontend version; the buildx plugin drives advanced builders (multi-platform builds, cache mounts).*

5. **Verify**

```bash
docker version
sudo docker run hello-world
```

*docker version confirms the client and daemon are talking and prints API/build info; hello-world proves pull-and-run end-to-end. To run docker without sudo, add your user to the docker group (docs.docker.com/engine/install/linux-postinstall).*

6. **Add Docker apt repository + install (full stanza)**

```bash
sudo apt-get remove docker.io docker-doc docker-compose podman-docker containerd runc 2>/dev/null || true
sudo apt-get update
sudo apt-get install -y ca-certificates curl
sudo install -m 0755 -d /etc/apt/keyrings
sudo curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
sudo chmod a+r /etc/apt/keyrings/docker.asc
echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo $VERSION_CODENAME) stable" | sudo tee /etc/apt/sources.list.d/docker.list > /dev/null
sudo apt-get update
sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
```

7. **Run docker without sudo (group step — REQUIRED for every later lab)**

```bash
sudo usermod -aG docker $USER
# then LOG OUT and back in (or: newgrp docker) so the group takes effect
docker run hello-world   # must work WITHOUT sudo from here on
```


### Core mechanics: instructions, layers, caching, and the build context

Every docker build first tars the build context — the directory containing the Dockerfile — and sends it to the daemon, then executes instructions top-to-bottom, each producing a read-only layer plus runtime-contract metadata. COPY can only see files inside that context. The daemon caches each layer keyed on the instruction text plus the contents of files it consumes: on rebuild it replays cached layers until an instruction or its inputs change, invalidating that layer and everything after it.
Two consequences drive most exam items. Ordering: instructions that change rarely (base image, dependency install) belong early, so edits to application code reuse the expensive cached layers. Context hygiene: everything in the context is uploaded on every build, which is why .dockerignore exists — it removes files and directories from the context; it never adds anything to the image (4.1.e).
- RUN (4.1.a) executes a command during the build and commits its effect to a new layer — install packages, compile, fetch artifacts.
- COPY/ADD place files from the context into the image; their cache keys include file checksums, so changing a copied file invalidates that layer and later ones.
- WORKDIR (4.1.c), ENV (4.1.d), and ARG set directory and variable state that later instructions consume.
- ENTRYPOINT/CMD (4.1.b) record the runtime contract — nothing in them executes at build time.
- VOLUME (4.1.f) marks mount points whose data bypasses the image layers entirely.
*Single-stage build: ARG is build-time only, ENV is runtime-visible* (dockerfile)

```dockerfile
FROM python:3.12-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY app.py .
ARG BUILD_REF=dev            # build-time only (4.1.d): not visible at runtime
ENV APP_ENV=production       # runtime-visible (4.1.d)
EXPOSE 8080
ENTRYPOINT ["python"]        # main executable (4.1.b)
CMD ["app.py"]               # default args, replaced at docker run
```
> **Tip:** Cache rule of thumb: COPY requirements.txt and install dependencies before COPY app.py — a code change then reuses the dependency layer and the rebuild takes seconds instead of minutes.

### The runtime contract: ENTRYPOINT vs CMD, exec vs shell form, WORKDIR vs cd

ENTRYPOINT and CMD are the image's runtime contract (4.1.b). Run arguments passed after the image name replace CMD entirely; with an exec-form ENTRYPOINT they are appended to the entry point, so one image exposes a fixed tool with swappable flags. Shell form wraps the command in /bin/sh -c: the shell becomes PID 1, the app never receives SIGTERM directly, and docker stop waits out the grace period before SIGKILL.
**Instruction reference for match/matrix items**

| Instruction | When it runs | Overridden at docker run | Purpose |
|---|---|---|---|
| RUN | build | no | execute a command in a new layer (4.1.a) |
| CMD | runtime | yes — replaced entirely by run arguments | supply default flags/args (4.1.b) |
| ENTRYPOINT | runtime | only via --entrypoint; with exec form, run args APPEND to ENTRYPOINT; shell form IGNORES run args and CMD entirely | set the image's main command (4.1.b) |
| WORKDIR | build + runtime | yes — with docker run -w/--workdir | set the working directory for subsequent instructions (4.1.c) |
| ENV | build + runtime | can be overridden with -e | set environment variables that control the application (4.1.d) |
| VOLUME | runtime | no | create mount points for external storage (4.1.f) |
*Exec form vs shell form* (dockerfile)

```dockerfile
# exec form: the app is PID 1 and receives signals directly
ENTRYPOINT ["gunicorn", "--bind", "0.0.0.0:8080"]
CMD ["app:api"]

# shell form: /bin/sh -c wrapper — PID 1 is the shell, the app gets no signals
# ENTRYPOINT gunicorn --bind 0.0.0.0:8080 app:api   # anti-pattern
```
WORKDIR semantics (4.1.c): WORKDIR /app is persistent state for every following instruction — COPY, RUN, and CMD all execute there. RUN cd affects only that single RUN; the next instruction returns to the WORKDIR currently in effect, which is why absolute WORKDIR paths are the expected answer and RUN cd is always flagged as an anti-pattern.
*WORKDIR persists; cd does not* (dockerfile)

```dockerfile
WORKDIR /build           # every following instruction runs here
COPY requirements.txt .  # lands at /build/requirements.txt
RUN pip install -r requirements.txt  # executes in /build
RUN cd /build && echo done  # anti-pattern: the cd does not persist
```

### Step-by-step: multi-stage build workflow

A multi-stage Dockerfile chains two or more FROM statements, each optionally named with AS (unnamed stages are referenced by index from 0). Build stages may carry compilers and package managers; the final stage contains only what the container needs at runtime. Acme's bloated production image — build tools shipped to prod — is the textbook trigger for this pattern.
1. Declare the builder stage (FROM python:3.12-slim AS builder) and set its WORKDIR.
2. Copy dependency manifests first and install into a known prefix (pip install --prefix=/install) so that layer stays cached while code changes.
3. Copy the source and run the build step (compile, wheel, or nothing for plain Python).
4. Start a fresh runtime stage (FROM python:3.12-slim) and copy only artifacts with COPY --from=builder.
5. Declare the runtime contract: ENV for app configuration, exec-form ENTRYPOINT/CMD, VOLUME if data must persist (4.1.b-d, 4.1.f).
6. Build with docker build, verify size and metadata with docker images/inspect, then run and smoke-test on a published port.
*Build, tag, inspect, and smoke-test* (bash)

```bash
docker build -t acme-api:latest .
docker build -t acme-api:latest --build-arg BUILD_REF=release-2026.12 .
docker images acme-api                       # compare slim vs bloated sizes
docker inspect acme-api:latest --format '{{.Config.Entrypoint}} {{.Config.Cmd}} {{.Config.Env}}'
docker run --rm -p 8080:8080 acme-api:latest  # smoke test via published port
```

### Code & configuration in practice: Acme's multi-stage API image

Scenario: Acme's Python REST API image ships compilers into production because everything is installed in one stage. The CTO's chat asks for a slim, production-ready image. The fix is a builder/runtime split plus the full runtime contract: WORKDIR, ENV configuration, VOLUME for app data, and an exec-form ENTRYPOINT/CMD.
*Multi-stage Dockerfile — builder + runtime stages* (dockerfile)

```dockerfile
# syntax=docker/dockerfile:1
# ---- Stage 1: builder — installs deps into a known prefix ----
FROM python:3.12-slim AS builder
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir --prefix=/install -r requirements.txt

# ---- Stage 2: runtime — only the app and its installed packages ----
FROM python:3.12-slim AS runtime
ARG BUILD_REF=dev           # consumed by the --build-arg example below
ENV BUILD_REF=${BUILD_REF}  # promote build-time value to runtime-visible
WORKDIR /app
COPY --from=builder /install /usr/local
COPY app.py config.py ./
ENV APP_ENV=production \
    DB_HOST=db \
    LISTEN_PORT=8080
VOLUME ["/var/lib/acme-api"]
EXPOSE 8080
ENTRYPOINT ["python"]
CMD ["app.py"]
```
*.dockerignore (4.1.e) — rooted pattern syntax (like .gitignore, but anchored at the context root)* (text)

```text
# .dockerignore — patterns are ROOTED at the build-context root (unlike
# .gitignore): '*.md' matches only /top.md, NOT /sub/nested.md — use '**/*.md'
# for every depth. '!' re-includes. Comments must be on their OWN line.
.git
__pycache__/
**/*.pyc
.venv/
tests/
**/*.md
# never ship secrets into the build context:
.env
docker-compose.yaml
!docker-compose.yaml
```
The .dockerignore lives in the root of the build CONTEXT (for -f path/to/Dockerfile, a <Dockerfile>.dockerignore beside that file takes precedence). Without it, .git directories, virtualenvs, and caches are uploaded on every build and invalidate the COPY layers that consumed them. It never adds files to the image — the most-tested trap in this topic.
*4.1.f storage options compared* (bash)

```bash
docker run -d --name api acme-api:latest                                    # VOLUME -> anonymous volume, no name
docker run -d --name api -v acme_data:/var/lib/acme-api acme-api:latest  # named volume: explicit, reusable, inspectable
docker run -d --name api -v ./config:/app/config:ro acme-api:latest  # bind mount: host path, read-only
docker volume ls                     # named + anonymous volumes
```

### Common pitfalls & troubleshooting

- RUN cd /app && make — the cd disappears in the next instruction; use WORKDIR instead (4.1.c).
- Shell-form ENTRYPOINT — the app is a child of /bin/sh, misses SIGTERM, and stops hit the SIGKILL timeout (4.1.b).
- Adding a RUN before COPY invalidates the cache for everything after it; order instructions by change frequency (4.1.a).
- Under the legacy builder, build changes after VOLUME are discarded; BuildKit keeps them and a new anonymous volume is initialized from image data at the mount point. Declare VOLUME after COPY as conservative practice (bind mounts mask image content regardless of order). (4.1.f).
- A build context that includes .git, venv, or node_modules bloats transfers and can leak secrets into COPY . . — fix with .dockerignore (4.1.e).
- ARG values vanish at runtime — if the container needs the value, promote it to ENV or pass it correctly with --build-arg (4.1.d).
> **Warning:** The classic exam traps: an option claims '.dockerignore adds files to the image' (it does the opposite — it excludes paths from the build context), and 'use RUN cd instead of WORKDIR' is always an anti-pattern.

### Exam tips

- Instruction-to-purpose matching is the core item: RUN builds, ENTRYPOINT fixes the executable, CMD supplies overridable defaults, WORKDIR sets directories, ENV configures the app, VOLUME persists data.
- For 'reduce image size', look for the multi-stage build: compile in a builder stage, COPY --from only the artifact into a slim runtime stage.
- Distinguish build-time from runtime: RUN/ARG are build-time; ENV/CMD/ENTRYPOINT/VOLUME affect the running container.
- Matrix items map a need to an instruction — practice each instruction's one-line role until it is instant.
<details>
<summary>Worked example: bloated image — which approach wins?</summary>

Scenario: Acme's API image is 1.2 GB because one RUN layer installs gcc, make, and build headers alongside the runtime packages. The chat asks how to shrink the production image.

- Adding more RUN layers grows the image — rejected.
- RUN cd instead of WORKDIR is unrelated to size and is an anti-pattern — rejected.
- Removing .dockerignore enlarges the build context — rejected.
- Multi-stage build: compilers and caches stay in the builder stage; only the artifact is copied into the slim runtime stage — accepted.

Answer: multi-stage build. The final image never contains build tooling, which is exactly what the business requirement (small production image) demands.

</details>
<details>
<summary>Worked example: ENTRYPOINT vs CMD behavior at docker run</summary>

Scenario: an image has ENTRYPOINT ["python"] and CMD ["app.py"]. Ops asks what happens when you run docker run acme-api serve.py.

- CMD is replaced entirely by the run arguments — the container runs python serve.py.
- ENTRYPOINT stays fixed; the run arguments become its arguments (exec form appends).
- If the same image used shell form, run arguments and CMD are IGNORED entirely — the shell command runs as-is (verified behavior).
- WORKDIR is unrelated — directory state persists from the Dockerfile.

Answer: python serve.py becomes the command; CMD's app.py is discarded. That single distinction — CMD replaced, ENTRYPOINT kept — is the most tested fact in 4.1.

</details>

### Key takeaways

- RUN executes at build time (cache key = parent layer + command; it does not hash files read inside RUN), COPY is content-hashed — order COPY-manifest before RUN-install for cache hits.
- Exec-form ENTRYPOINT + CMD is the correct pairing: run arguments replace CMD and append to ENTRYPOINT; shell form ignores CMD and run arguments entirely and traps signals in /bin/sh.
- WORKDIR persists for every following instruction (RUN cd does not); ARG is build-time only (global ARGs before FROM parameterize images, redeclared per stage) while ENV persists and is overridable at run time.
- .dockerignore patterns are rooted at the context root (*.md misses nested files; use **/*.md) and comments must sit on their own line; multi-stage builds keep toolchains out of the final image.

### Subtopic breakdown

#### 4.1.a — Run commands during image builds

The RUN instruction executes a command during the build and commits the result as a new read-only layer on top of the current image — that is how you install packages, compile code, and fetch artifacts. RUN has two forms: the shell form (RUN <command>, most common, letting you split long commands across lines with backslash continuations or here-documents) and the exec form (RUN ["executable","param"], a JSON array that avoids shell string munging). Chain related commands into a single RUN with && so intermediate files never persist into later layers, and scope build-time-only variables to one command — for example RUN DEBIAN_FRONTEND=noninteractive apt-get update — instead of baking them into the image with ENV. Unlike CMD and ENTRYPOINT, RUN actually executes something at build time.
Two practical consequences drive the exam items. Caching: each RUN layer is keyed on the parent layer plus its instruction text (RUN does not hash files it reads); when one RUN changes, every layer after it rebuilds — so order instructions by change frequency (base image and dependency installs early, application code last) to keep rebuilds fast. Recognition items map RUN to its one-line role — 'execute commands in a new layer during the build' — while distractors claim RUN runs at container start (that is CMD/ENTRYPOINT territory) or that RUN can change directories persistently (it cannot — WORKDIR does).
*RUN in practice: chained installs, per-command build variables, exec form* (dockerfile)

```dockerfile
# syntax=docker/dockerfile:1
FROM python:3.12-slim
WORKDIR /app

# Shell form: chain related commands in ONE RUN so temporaries never persist
RUN apt-get update \
    && apt-get install -y --no-install-recommends curl \
    && rm -rf /var/lib/apt/lists/*

# Build-time variable scoped to a single command, not baked into the image
RUN DEBIAN_FRONTEND=noninteractive apt-get update

# pip: --no-cache-dir keeps wheel caches out of the committed layer
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Exec form: JSON array — no shell involved, no string munging
RUN ["cat", "/etc/os-release"]
```
> **Warning:** Layer persistence trap: files deleted in a later RUN still occupy space in the earlier layer that created them — always clean up inside the same RUN that installed something (rm -rf /var/lib/apt/lists/* after apt-get install). docker history shows every layer's contribution to the image size.

#### 4.1.b — Manipulate entry point and initial commands

ENTRYPOINT configures a container to run as an executable — the image's fixed main command — while CMD supplies the defaults for an executing container, typically arguments to that entry point. Both instructions have shell and exec forms, and the recommended combination is exec-form ENTRYPOINT with exec-form CMD: docker run arguments override CMD entirely while ENTRYPOINT stays fixed, and they are appended after the elements of an exec-form ENTRYPOINT. Only the last CMD and the last ENTRYPOINT instruction take effect, and CMD may appear alone (defaults including an executable) or as bare arguments that require an ENTRYPOINT.
The shell form carries real consequences: a shell-form ENTRYPOINT starts as a subcommand of /bin/sh -c, ignores CMD and run arguments entirely, and leaves the executable as a child of the shell — not PID 1 — so it never receives SIGTERM from docker stop and shutdown waits out the grace period before SIGKILL. The --entrypoint flag can override the entry point at run time. The most tested exam fact in this subtopic: run arguments replace CMD, never ENTRYPOINT.
*Exec-form ENTRYPOINT + CMD, run-time overrides, and the shell-form anti-pattern* (dockerfile)

```dockerfile
FROM python:3.12-slim
WORKDIR /app
COPY app.py .

# Recommended pairing: exec-form ENTRYPOINT + exec-form CMD (defaults as args)
ENTRYPOINT ["python"]
CMD ["app.py"]

# docker run acme-api serve.py -> runs "python serve.py":
#   CMD replaced entirely, ENTRYPOINT stays, run args appended to it

# Override the entry point itself at run time:
#   docker run --entrypoint /bin/bash acme-api

# Anti-pattern (shell form): /bin/sh becomes PID 1 and the app gets no signals
# ENTRYPOINT python app.py
```
<details>
<summary>Worked example: keeping signals with an entrypoint script</summary>

Scenario: Acme's API image needs a startup script that prepares directories before launching gunicorn. Ops asks how to write it so the application still receives SIGTERM from docker stop.

- Shell-form ENTRYPOINT ./start.sh — the script's shell is PID 1; gunicorn runs as its child and never receives signals.
- Exec-form ENTRYPOINT ["/bin/sh", "-c", "./start.sh"] — same problem: signals stop at the shell wrapper.
- Correct pattern: the script ends with exec "$@" (or exec gunicorn ...), replacing the shell process with the application so the app becomes PID 1.
- Pair it with exec-form ENTRYPOINT ["/entrypoint.sh"] and exec-form CMD for the default arguments.

Answer: exec inside the entrypoint script. exec replaces the shell with the final executable, so the application is PID 1 and docker stop delivers SIGTERM directly — graceful shutdown instead of waiting out the SIGKILL timeout.

</details>

#### 4.1.c — Establish working directories

WORKDIR sets the working directory for every following RUN, CMD, ENTRYPOINT, COPY, and ADD instruction, and creates the directory if it does not exist. It can be repeated — relative values accumulate relative to the previous WORKDIR; an absolute value replaces it. This persistent state replaces the RUN cd anti-pattern: RUN cd /app && make affects only that single RUN, and the next instruction returns to the WORKDIR currently in effect. Relative COPY destinations land inside the current WORKDIR, which is why dependency manifests are copied to known paths before install steps run.
Exam framing: match and matrix items map WORKDIR to 'set the working directory for subsequent instructions', and any option presenting RUN cd or cd && ... as an equivalent directory mechanism is flagged as an anti-pattern. Absolute paths (WORKDIR /app) are the expected answer. WORKDIR also shapes runtime behavior: CMD and ENTRYPOINT execute in the declared working directory unless it is overridden — the image's working directory is part of its runtime contract, visible with docker inspect --format '{{.Config.WorkingDir}}'.
*WORKDIR persists across instructions; RUN cd does not* (dockerfile)

```dockerfile
FROM python:3.12-slim

# Persistent state: every following instruction runs in this directory
WORKDIR /app

# Relative COPY destination lands at /app/requirements.txt
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# WORKDIR can be repeated; values accumulate for later instructions
WORKDIR /app/src
COPY app.py .

# Anti-pattern: RUN cd affects only that one RUN — the next instruction
# returns to the WORKDIR currently in effect
# RUN cd /app && make
```
> **Warning:** RUN cd does not persist — it changes the directory for that single RUN only, and the next instruction returns to the WORKDIR currently in effect. Use absolute WORKDIR paths; exam items treat RUN cd as always wrong.

#### 4.1.d — Environment variables as part of a definition to control an application

ENV sets environment variables that are visible to all subsequent instructions in the build stage and persist into the built image, so the running container sees them — the standard way to configure an application (APP_ENV, DB_HOST, LISTEN_PORT). ENV values can be referenced inline by later supported instructions ($VAR or ${VAR}), multiple key=value pairs can be set in one instruction, and an ENV of the same name overrides an ARG. ARG is the build-time counterpart: it parameterizes the build but never persists into the final image unless promoted into an ENV.
Runtime control: docker run -e/--env overrides ENV values per container, and Compose's environment or env_file sections supply the same variables to a service — the variables the Dockerfile ENV contract expects. docker inspect shows the baked-in Config.Env. Exam distinction items: ARG is build-time only; ENV affects both build and runtime; an option claiming that ARG values appear in the running container is false unless they are promoted into an ENV.
*ARG promoted into ENV; multiple pairs; run-time override with -e* (dockerfile)

```dockerfile
FROM python:3.12-slim
WORKDIR /app

# ARG: build-time only — never visible in the running container
ARG BUILD_REF=dev

# Promote the build arg into runtime configuration (ENV persists in the image)
ENV BUILD_REF=${BUILD_REF:-dev}

# Multiple key=value pairs in one ENV; quotes survive spaces in values
ENV APP_ENV=production \
    DB_HOST=db \
    LISTEN_PORT=8080

# Verify the baked-in contract:
#   docker inspect acme-api --format '{{.Config.Env}}'
# Override per container at run time:
#   docker run -e APP_ENV=staging acme-api:latest
```
<details>
<summary>Worked example: the container needs BUILD_REF at runtime</summary>

Scenario: a matrix item asks which instruction makes BUILD_REF available to the running application, given that it is also used during the build.

- ARG BUILD_REF — build-time only; the running container never sees it.
- ENV BUILD_REF=${BUILD_REF} — the ARG's build-time value is promoted into the image configuration, so the container sees it.
- CMD / ENTRYPOINT — runtime-contract instructions; they do not define variables.
- WORKDIR — directory state, unrelated to variables.

Answer: promote with ENV. ENV persists into the image, so build and runtime both see the value; a plain ARG vanishes at runtime.

</details>
ARG-before-FROM (global ARG): an ARG declared BEFORE the first FROM can parameterize the base image (FROM python:${PY_VERSION}-slim) in EVERY stage's FROM line — but it is not visible inside a stage until redeclared there with a bare ARG PY_VERSION. This is the standard multi-stage parameterization pattern; a stage-local ARG can never be used in a FROM line.
*Global ARG before FROM, redeclared inside the stage* (dockerfile)

```dockerfile
ARG PY_VERSION=3.12          # global (before FROM): usable in FROM lines
FROM python:${PY_VERSION}-slim AS builder
ARG PY_VERSION              # bare redeclare: now visible inside this stage
RUN python --version        # 3.12.x

FROM python:${PY_VERSION}-slim AS runtime
ARG PY_VERSION              # redeclare again per stage
```

#### 4.1.e — Docker ignore file

A .dockerignore file in the build-context root excludes files and directories from the context tar that docker build sends to the daemon, using the rooted pattern syntax (like .gitignore, but anchored at the context root). Its effects are on context size and upload time, cache stability, and accidental leakage: a .git directory, virtualenv, or credential file inside the context is uploaded on every build and can be swept into the image by COPY . . — excluding it removes those paths from the context entirely. The file only removes paths; it never adds anything to the image.
Patterns are Unix-shell-like globs (Go filepath.Match plus **), rooted at the context root — unlike .gitignore any-level matching; # comments must start in column 1 — literal paths, wildcards (* and ?), comments with #, and exclusion lines — and the file sits in the context root by default (or as <Dockerfile>.dockerignore beside a non-default -f Dockerfile) so it applies to every build of that context. Exam traps: an option claiming '.dockerignore adds files to the image' is false, it does the opposite; an option claiming it shrinks the image is also false — it shrinks the build context, which speeds builds and protects caches.
*.dockerignore — context-root patterns, same syntax as .gitignore* (text)

```text
# .dockerignore — patterns are ROOTED at the build-context root (unlike
# .gitignore): '*.md' matches only /top.md, NOT /sub/nested.md — use '**/*.md'
# for every depth. '!' re-includes. Comments must be on their OWN line.
.git
__pycache__/
**/*.pyc
.venv/
tests/
**/*.md
# never ship secrets into the build context:
.env
docker-compose.yaml
!docker-compose.yaml
```
> **Warning:** The classic exam trap: '.dockerignore adds files to the image' — it does the opposite. It excludes paths from the build context; nothing in it ever lands in the image.

#### 4.1.f — Volumes

The VOLUME instruction creates a mount point at the specified path and marks it as holding externally mounted volumes, written in JSON-array form (VOLUME ["/var/lib/acme-api"]) or plain-string form with multiple paths. At container start, docker run initializes the newly created anonymous volume with any data that exists at that location in the base image — so under the legacy builder, declare VOLUME after the files it must see. Changes made within the Dockerfile after the declaration are discarded by the legacy builder (BuildKit keeps them), and the host directory is declared at run time: VOLUME cannot specify a host-dir parameter.
Three storage options dominate the items: the VOLUME instruction yields an anonymous volume — persistent but with no stable name; -v name:/path creates a named volume — explicit, reusable, inspectable with docker volume ls and inspect; and -v /host/path:/path is a bind mount — a host path that can be mounted read-only. Exam matching maps VOLUME to 'create mount points for external storage' and persisting data outside the image's writable layers.
*VOLUME declaration plus the three storage options at run time* (dockerfile)

```dockerfile
FROM python:3.12-slim
WORKDIR /app
COPY app.py .

# Declare AFTER the files the mount must see (JSON-array form preferred)
VOLUME ["/var/lib/acme-api"]

# Storage options compared at run time:
# VOLUME instruction -> anonymous volume, persistent but no stable name:
#   docker run -d --name api acme-api:latest
# Named volume -> explicit, reusable, inspectable:
#   docker run -d --name api -v acme_data:/var/lib/acme-api acme-api:latest
# Bind mount -> host path, optionally read-only:
#   docker run -d --name api -v ./config:/app/config:ro acme-api:latest

# docker volume ls   # named + anonymous volumes on this host
```
> **Warning:** Order trap: changes made within the Dockerfile after a VOLUME declaration are discarded by the legacy builder — declare volumes after the files they must see. For explicit, reusable storage prefer named volumes (-v name:/path) or bind mounts over the anonymous volumes the instruction creates.


### Hands-on lab task (Module 2 style)

> **Task — Multi-stage Dockerfile for the Acme Python API:** Acme's production API image is bloated with build tooling. Author a multi-stage Dockerfile (builder + runtime stages) with a .dockerignore, build it, verify the runtime contract (exec-form ENTRYPOINT/CMD, ENV APP_ENV=production), and smoke-test via a published port.

```bash
mkdir -p acme-api && cd acme-api
cat > requirements.txt <<'EOF'
flask==3.0.0
EOF
cat > app.py <<'EOF'
import os
from flask import Flask, jsonify
app = Flask(__name__)

@app.route("/health")
def health():
    return jsonify(app=os.environ["APP_ENV"], status="ok")

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.environ.get("LISTEN_PORT", 8080)))
EOF
cat > .dockerignore <<'EOF'
.git
__pycache__/
*.pyc
venv/
EOF
cat > Dockerfile <<'EOF'
FROM python:3.12-slim AS builder
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir --prefix=/install -r requirements.txt
FROM python:3.12-slim AS runtime
WORKDIR /app
COPY --from=builder /install /usr/local
COPY app.py .
ENV APP_ENV=production LISTEN_PORT=8080
EXPOSE 8080
ENTRYPOINT ["python"]
CMD ["app.py"]
EOF
docker build -t acme-api:latest .
docker run -d --name api -p 8080:8080 acme-api:latest
curl -s localhost:8080/health
docker inspect api --format '{{.Config.Env}}'
docker rm -f api  # teardown: free host port 8080 before the 4.2 Compose lab
```

*Verification:* docker images acme-api shows a slim image (no build tooling in the runtime stage); curl localhost:8080/health returns status ok with APP_ENV=production; docker inspect api confirms the exec-form Entrypoint [python], Cmd [app.py], and Env APP_ENV=production.

### Practice questions (scenario-driven)

**D4-Q1.** *(Topic 4.1 · single-choice)* Which approach best reduces the final image size?

- A. Use RUN cd … && … instead of WORKDIR
- B. Add more RUN layers to the final image
- C. Use a multi-stage build: compile in a builder stage, copy only the artifact into a slim final image
- D. Remove .dockerignore

<details>
<summary>Answer & explanation</summary>
**C.** Multi-stage builds separate build from output — build tools/compilers live in the builder stage, and only the needed artifact is copied into a slim final image. More layers (B) grow the image; RUN cd (A) is an anti-pattern; removing .dockerignore (D) enlarges the build context.
</details>

**D4-Q2.** *(Topic 4.1 · multiple-answer)* Which are correct Dockerfile facts? (Select all that apply)

- A. .dockerignore adds files to the image
- B. WORKDIR should use absolute paths rather than RUN cd …
- C. CMD is overridden when you pass arguments at docker run
- D. ENTRYPOINT sets the image's main command; CMD supplies default flags/args

<details>
<summary>Answer & explanation</summary>
**B, C, D.** ENTRYPOINT = main command, CMD = default flags (overridden at run), WORKDIR = absolute paths. A is wrong — .dockerignore excludes files from the build context; it does not add anything to the image.
</details>

**D4-Q3.** *(Topic 4.1 · drag-and-drop)* Match each Dockerfile instruction to its purpose:

Options: execute a command in a new layer during the build · set the working directory for subsequent instructions · supply default flags/args (overridden at docker run) · set environment variables that control the application · set the image's main command

<details>
<summary>Answer & explanation</summary>
**RUN → execute a command in a new layer during the build; ENTRYPOINT → set the image's main command; CMD → supply default flags/args (overridden at docker run); WORKDIR → set the working directory for subsequent instructions; ENV → set environment variables that control the application.** RUN → execute a command in a new layer during the build; ENTRYPOINT → set the image's main command; CMD → supply default flags/args; WORKDIR → set the working directory; ENV → set environment variables.
</details>

**D4-Q4.** *(Topic 4.1 · matrix)* Tick the correct Dockerfile instruction for each need:

| Requirement | CMD | RUN | WORKDIR | ENV | VOLUME | ENTRYPOINT |
|---|---|---|---|---|---|---|
| Install a package during the build |  |  |  |  |  |  |
| Provide default flags overridden at run |  |  |  |  |  |  |
| Persist data outside the container layer |  |  |  |  |  |  |
| Set the container's main executable |  |  |  |  |  |  |
| Set the working directory for later instructions |  |  |  |  |  |  |

<details>
<summary>Answer & explanation</summary>
**Install a package during the build → RUN; Set the container's main executable → ENTRYPOINT; Provide default flags overridden at run → CMD; Set the working directory for later instructions → WORKDIR; Persist data outside the container layer → VOLUME.** Install package → RUN; main executable → ENTRYPOINT; default flags → CMD; working dir → WORKDIR; persist data → VOLUME.
</details>

**D4-Q11.** *(Topic 4.1 · single-choice)* What does the .dockerignore file do?

- A. Sets the container's entry point
- B. Excludes files/dirs from the build context so builds stay fast and caches stay stable (rooted patterns)
- C. Adds files to the build context
- D. Defines Compose networks

<details>
<summary>Answer & explanation</summary>
**B.** Excludes files/dirs from the build context (patterns rooted at the context root, like .gitignore but anchored) so builds stay fast and caches stable. It does NOT add files, set entry points, define networks, or by itself shrink the image.
</details>

> **Summary:** A Dockerfile is a layered recipe: RUN builds, ENTRYPOINT/CMD set the runtime contract, WORKDIR and ENV configure state, .dockerignore shrinks the context, and VOLUME persists data. Multi-stage builds keep build tooling out of the final image — the standard answer to image-size problems.

---

## Topic 4.2 — Package and deploy a solution by using Docker Compose

Mental model: compose.yaml is the single file that describes the whole stack — services define containers, networks isolate tiers, named volumes persist data — and Compose reconciles reality to that file on every up. down removes what it created but spares named volumes (and external networks) unless told otherwise.

Docker Compose defines and runs multi-container applications from a single declarative compose.yaml. v1.2 tests two things: deploying and managing containers (4.2.a — up/down/start/stop/logs/exec/scale, profiles) and defining the stack's anatomy (4.2.b — services, networks, volumes, links), including healthchecks and restart policies. Compose is how Acme ships its API + DB + telemetry stack with one command.

*Why it matters:* Module 1 items are single-choice (which command does what), drag-and-drop order (Compose bring-up sequence), and matrix (Compose element to need); Module 2 tasks are hands-on compose.yaml authorship and stack troubleshooting. Subtopics 4.2.a-b are each answer-key material.

### Key concepts

- **compose.yaml anatomy** — A Compose file has top-level sections — services, networks, volumes, and optionally configs, secrets, and name — plus per-service keys such as image, build, ports, environment, depends_on, healthcheck, restart, networks, volumes, and profiles. Each service key maps to a container backed by identically-created instances; the file is the single source of truth for the stack. *(tool: docker compose)*
- **4.2.a Deploy & manage containers** — docker compose up pulls missing images, creates networks and volumes, and starts services in dependency order; down removes containers, networks, and volumes (volumes only with --volumes). start/stop manage existing containers without recreation, logs streams service output, exec runs a command in a live container, and scale sets replica counts. *(tool: docker compose)*
- **depends_on vs links** — depends_on orders service startup and can gate on readiness with condition: service_healthy backed by a healthcheck. links adds hostname/alias reachability plus an implicit dependency between services on shared networks (implementation-specific, not required, cannot override network configuration; env-var injection belongs to deprecated Engine default-bridge --link); on user-defined networks, DNS by service name works without links, so links are rarely needed today. *(tool: docker compose)*
- **Custom bridge networks** — Declaring networks at the top level of the Compose file creates project-scoped bridge networks; services attached to the same network resolve each other by service name and alias, while services on different networks cannot reach each other — the standard isolation boundary between tiers. *(tool: docker compose)*
- **Named volumes** — A top-level volumes declaration makes Compose create and manage a named volume, prefixed with the project name, so DB data survives down/up cycles and stays inspectable with docker volume inspect. Container writable layers do not survive removal; volumes and host bind mounts persist outside it. *(tool: docker compose)*
- **Healthchecks & startup gating** — A healthcheck probe (test, interval, timeout, retries) reports container health; depends_on with condition: service_healthy waits for a healthy dependency before starting dependents, preventing crash-loops against a database that is still initializing. *(tool: docker compose)*
- **Restart policies** — restart: unless-stopped or always makes the daemon restart a crashed container automatically; combined with healthchecks it keeps the stack resilient across process failures and host reboots. *(tool: docker compose)*
- **Profiles** — profiles groups optional services that only start when explicitly enabled (COMPOSE_PROFILES=dev or docker compose --profile dev), keeping dev-only or observability tooling out of production brings. *(tool: docker compose)*
- **Ports & environment configuration** — ports publishes container ports to the host as host:container mappings (8080:8080); environment and env_file supply configuration variables like APP_ENV — the same variables the Dockerfile ENV contract expects. *(tool: docker compose)*
- **Compose YAML in 20 lines** — YAML indentation is structure. A mapping (key: value pairs) and a list (- item) can often express the same thing (networks: [backend] == networks: {backend: {}}). Quote values that look like numbers/booleans ("8080:8080", "no"). A bare key (db_data:) means null = use defaults. ${VAR:-default} interpolates from your shell/env file at compose time.

### Installation & setup — Docker Compose

1. **Install the Compose plugin from Docker's apt repository (Ubuntu/Debian)**

```bash
sudo apt-get update
sudo apt-get install docker-compose-plugin
```

*Assumes Docker Engine and the CLI are already installed (topic 4.1) with Docker's apt repository configured. Installs the docker-compose-plugin so the 'docker compose' subcommand resolves.*

2. **Install the Compose plugin from Docker's yum repository (RPM-based)**

```bash
sudo yum update
sudo yum install docker-compose-plugin
```

*Official method for RPM-based distributions; yum is a compatible frontend to dnf on modern RHEL-family releases.*

3. **Install the plugin manually (no repository)**

```bash
DOCKER_CONFIG=${DOCKER_CONFIG:-$HOME/.docker}
mkdir -p $DOCKER_CONFIG/cli-plugins
curl -SL https://github.com/docker/compose/releases/download/v5.6.0/docker-compose-linux-x86_64 -o $DOCKER_CONFIG/cli-plugins/docker-compose
chmod +x $DOCKER_CONFIG/cli-plugins/docker-compose
```

*Manual installs do not auto-update — prefer the repository method. For all users instead of one user, install to /usr/local/lib/docker/cli-plugins; substitute the version and architecture for other releases.*

4. **Verify**

```bash
docker compose version
```

*Confirms the v2 plugin loads and prints its version. The space-separated 'docker compose' invocation is the modern form; 'docker-compose' (hyphenated) is the legacy v1 command.*


### How Compose works: the file model and what up actually does

Docker Compose describes the desired end-state of a multi-container application in one compose.yaml: which images or builds to run, how they connect, what data persists, and when each service may start. docker compose up then reconciles that file with reality in a fixed order — validate and parse the file, pull any missing images, create the networks and named volumes the file declares, and launch containers respecting depends_on ordering. On user-defined networks the daemon's embedded DNS resolves each service by name, so services reach each other without links.
- services — the container definitions: image or build, ports, environment, depends_on, healthcheck, restart, networks, volumes, profiles.
- networks — top-level declarations of project-scoped bridge networks (or external references) that services attach to.
- volumes — top-level named-volume declarations that Compose creates and manages for persistence.
- name — the project name that prefixes generated network and volume names.
*compose.yaml skeleton — the four top-level sections* (yaml)

```yaml
name: acme
services:
  api:
    build: .                     # build from the Dockerfile in this directory
    ports: ["8080:8080"]         # host:container mapping (published port)
    depends_on:
      db:
        condition: service_healthy   # wait for a HEALTHY db, not just started
    networks: [backend]
    restart: unless-stopped
  db:
    image: postgres:16
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U acme"]
      interval: 5s
      retries: 5
    volumes: [db_data:/var/lib/postgresql/data]
    networks: [backend]
networks:
  backend:
    driver: bridge
volumes:
  db_data:
```
Order-type exam items follow this reconciliation sequence: read/validate the Compose file, pull missing images, create the network and volume, then launch containers in dependency order.
> **Tip:** docker compose config renders the fully merged, resolved file — the fastest way to spot interpolation mistakes before touching the daemon.

### Step-by-step: deploy & manage the stack (4.2.a)

The lifecycle commands (4.2.a) split into two families: those that create and remove (up/down) and those that manage existing containers (start/stop/logs/exec/scale). Knowing which family each command belongs to is the core of the command-role items.
1. Validate before deploying: docker compose config renders the merged file.
2. Bring the stack up detached: docker compose up -d creates everything and returns control to the shell.
3. Observe state: docker compose ps shows each container's state and health; docker compose logs -f tails combined output.
4. Interact with a live container: docker compose exec api <command> runs inside the running service.
5. Scale a stateless tier: # scale a port-less stateless tier (api publishes fixed 8080:8080 — scaling it
# fails with "port is already allocated"; drop the fixed port or scale another service):
docker compose --profile observability up -d --scale telegraf=2 starts additional identical instances.
6. Enable optional tiers: COMPOSE_PROFILES=observability docker compose --profile observability up -d.
7. Tear down: docker compose down removes containers and networks; add --volumes only when you truly want to delete persistent data.
**Command reference for single-choice items**

| Command | What it does | Deletes data? |
|---|---|---|
| up | create networks/volumes, pull images, start in dependency order | no |
| down | remove containers and networks IT created (external: true networks survive) | only with --volumes |
| start | start existing stopped containers | no |
| stop | stop containers without removing them | no |
| logs | stream service logs (-f to follow) | no |
| exec | run a command in a running container | no |
| scale | set replica count for a service | no |
| build | build or rebuild images referenced by build | no |
> **Warning:** docker compose down --volumes deletes named volumes — Acme's DB data would be gone. Production workflows use plain down; --volumes is the exam favorite 'data loss' trap.

### Code & configuration in practice: the Acme network-automation stack

Scenario: Acme's CTO wants one command to deploy the containerized API (built in topic 4.1) against Postgres, plus a telemetry tier (Telegraf + Grafana) that can be enabled on demand. One compose.yaml defines all of it: an internal backend network for the API/DB pair, a separate metrics network for the observability tier, named volumes for persistence, healthcheck-gated startup, restart policies for resilience, and profiles to keep the telemetry tier out of the base bring-up.
*compose.yaml — API + DB + telemetry collector stack* (yaml)

```yaml
name: acme-automation
services:
  api:
    build: .
    ports: ["8080:8080"]
    environment:
      APP_ENV: production
      DB_HOST: db
    depends_on:
      db:
        condition: service_healthy
    networks: [backend, metrics]
    restart: unless-stopped
    healthcheck:
      test: ["CMD", "python", "-c", "import urllib.request; urllib.request.urlopen('http://localhost:8080/health')"]
      interval: 10s
      retries: 3
  db:
    image: postgres:16
    environment:
      POSTGRES_USER: acme
      POSTGRES_PASSWORD: "${POSTGRES_PASSWORD:?set POSTGRES_PASSWORD in your shell or env file}"
    volumes:
      - db_data:/var/lib/postgresql/data
    networks: [backend]
    restart: unless-stopped
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U acme"]
      interval: 5s
      retries: 5
  telegraf:
    image: telegraf:1.30
    volumes:
      - ./telegraf.conf:/etc/telegraf/telegraf.conf:ro  # telegraf.conf MUST exist first - Docker creates a DIRECTORY if missing, and Telegraf then fails
    networks: [metrics]
    restart: unless-stopped
    profiles: ["observability"]
  grafana:
    image: grafana/grafana:11.1
    ports: ["3000:3000"]
    networks: [metrics]
    restart: unless-stopped
    profiles: ["observability"]
networks:
  backend:
    driver: bridge
  metrics:
    driver: bridge
volumes:
  db_data:
```
- depends_on with condition: service_healthy gates the API's startup on Postgres actually accepting connections — not merely 'started'.
- api attaches to both backend and metrics; db attaches only to backend — Grafana and Telegraf cannot reach the database. That is deliberate isolation (4.2.b).
- db_data is a named volume (top-level declaration) so DB data survives down/up cycles.
- telegraf and grafana carry profiles: [observability]; plain up skips them, COMPOSE_PROFILES=observability starts them.
- No links anywhere: user-defined networks already give DNS by service name (4.2.b), so links is unnecessary legacy.
*Deploy and verify* (bash)

```bash
docker compose config                        # validate the merged file
docker compose up -d                         # api + db only (profiles skipped)
COMPOSE_PROFILES=observability docker compose up -d   # full stack with telemetry
docker compose ps                            # states + health per service
docker compose exec api python -c "import socket; print(socket.gethostbyname('db'))"
```

### Common pitfalls & troubleshooting

- depends_on without condition — the API crash-loops because Postgres is still initializing; add a healthcheck and condition: service_healthy.
- Missing top-level volumes declaration (or anonymous volumes) — data is lost on down/up; declare named volumes explicitly.
- Host port already bound (8080 taken by another process) — Compose fails with 'address already in use'; free the port or change the host side of the mapping.
- Unset ${VAR} interpolation in environment values — empty configuration; export the variables or give defaults.
- links used where user-defined networks suffice — needless complexity; prefer networks on a shared bridge.
- Fixed host ports and container_name are the documented scale blockers beyond one replica; a named volume can be mounted into multiple containers (application-level sharing safety is separate).
> **Warning:** depends_on orders startup but does not wait for readiness. Only condition: service_healthy (backed by a healthcheck) gates on a ready dependency — plain depends_on guarantees 'started', not 'usable'.

### Exam tips

- Command-role matching is the core item: up = create+start, down = remove, start/stop = manage existing containers, logs = output, exec = command inside a live container.
- Know the bring-up order for order-type items: validate/parse the file, pull missing images, create networks and volumes, launch in dependency order.
- Element-to-need matrix: containers go to services; persistence across restarts goes to volumes; isolating groups goes to networks; reaching a service by name/alias goes to links (legacy) or a shared user-defined network.
- Read the business requirement first: 'data survives restarts' points to named volumes; 'one command deploys the stack' points to Compose; 'dev-only tooling' points to profiles.
<details>
<summary>Worked example: ordering the Compose bring-up</summary>

Scenario: an order-type item asks you to arrange what docker compose up does, from reading compose.yaml to the containers running.

- Step 1 — read and validate compose.yaml (services are parsed and merged).
- Step 2 — pull any images that are missing locally.
- Step 3 — create the networks and named volumes the file declares.
- Step 4 — launch containers in dependency order (respecting depends_on conditions).

Answer: validate, pull, create networks/volumes, launch in dependency order. Any option placing 'launch containers' before 'pull images' or 'create networks' is wrong.

</details>
<details>
<summary>Worked example: which Compose element for each need?</summary>

Scenario: a matrix item gives four needs — define containers, persist DB data, isolate groups, reach a service by name/alias — and four columns: services, networks, volumes, links.

- Define the app and DB containers -> services (each service maps to identically-created containers).
- Persist DB data across restarts -> volumes (top-level named-volume declaration).
- Isolate groups of containers -> networks (custom bridge networks).
- Reach a service by name/alias -> links (the legacy mechanism) — or, in modern Compose, a shared user-defined network.

Answer: services / volumes / networks / links. Remember that links is optional and legacy; the matrix still expects it as the 'reach by name/alias' answer.

</details>

### Key takeaways

- compose.yaml sections: services (containers), networks (isolation/DNS), volumes (persistence) — links is legacy; user-defined network DNS is the modern mechanism.
- up creates in dependency order (healthcheck-gated depends_on waits for readiness, not just start); plain down removes containers and created networks but preserves named volumes and external networks — only --volumes destroys data.
- --profile is a global flag (docker compose --profile observability up -d); never scale a service with a fixed host port (replicas collide on the port).
- Restart policies differ on manual stops: always restarts after a daemon restart even if manually stopped beforehand; unless-stopped restarts on daemon restart only if not manually stopped; quote 'no' in YAML or it parses as boolean false.

### Subtopic breakdown

#### 4.2.a — Deploy and manage containers

Compose lifecycle commands split into two families. The create/remove family: docker compose up pulls missing images, creates the networks and named volumes the file declares, and starts services in dependency order; docker compose down removes containers and networks — and named volumes only when given --volumes. The manage-existing family acts on containers that already exist without recreating them: start and stop manage stopped containers, logs streams service output (-f follows), exec runs a command inside a live container, scale sets replica counts, and build rebuilds images referenced by build. Knowing which family each command belongs to is the core of the command-role items.
The operational workflow follows the reconciliation order: validate with docker compose config, bring the stack up detached with up -d, observe with ps and logs, interact with exec, scale only stateless services, enable optional tiers through profiles (COMPOSE_PROFILES or --profile), and tear down with plain down. Production workflows never pass --volumes to down — the flag destroys persistent data. Order-type exam items follow the same sequence: validate and parse the file, pull missing images, create networks and volumes, launch containers in dependency order.
*Full lifecycle session: validate, up, observe, exec, scale, profiles, down* (bash)

```bash
# Validate the merged configuration before touching the daemon
docker compose config

# Create+start family: pull missing images, create networks/volumes, start in order
docker compose up -d

# Observe: per-service state + health, then follow the API's output
docker compose ps
docker compose logs -f api

# Manage-existing family: command inside a live container, scale a stateless tier
docker compose exec api python -c "import os; print(os.environ['APP_ENV'])"
# scale a port-less stateless tier (api publishes fixed 8080:8080 — scaling it
# fails with "port is already allocated"; drop the fixed port or scale another service):
docker compose --profile observability up -d --scale telegraf=2

# Optional tier via profile; stop/start act on existing containers without recreation
COMPOSE_PROFILES=observability docker compose up -d
docker compose stop api
docker compose start api

# Tear down WITHOUT --volumes: containers and networks removed, named volumes survive
docker compose down
```
<details>
<summary>Worked example: which command family for each need?</summary>

Scenario: ops asks for the commands that (1) remove the stack's containers and networks, (2) halt one container temporarily without removing it, and (3) run a diagnostic command inside a running container.

- Remove containers and networks -> down (create/remove family; volumes are removed only with --volumes).
- Halt temporarily without removal -> stop (manage-existing family; start brings the container back).
- Diagnostic inside a live container -> exec (manage-existing family; no recreation involved).
- Tempting wrong answer for (2): down — it removes containers, so state is lost.

Answer: down / stop / exec. The split is the tested fact: up and down create and remove; start, stop, logs, exec, and scale manage existing containers.

</details>
**Restart policies — the exam distinction**

| Policy | Restart behavior |
|---|---|
| "no" (quote it in YAML!) | never restart (default) — unquoted no parses as boolean false |
| always | restart after a daemon restart even if manually stopped beforehand (the policy is ignored while manually stopped until then), on daemon restart too |
| unless-stopped | restart on daemon restart ONLY if not manually stopped |
| on-failure[:max] | restart only on non-zero exit, at most max times |
depends_on conditions: plain depends_on waits only for container START. condition: service_healthy waits for the healthcheck; condition: service_completed_successfully waits for a one-shot job (migration/init container) to EXIT successfully — use it for init jobs, not long-running services.

#### 4.2.b — Define services, networks, volumes, and links

A compose.yaml has four anatomy sections. services defines the containers: each service key maps to identically-created instances, with per-service keys such as image or build, ports, environment, depends_on, healthcheck, restart, networks, volumes, and profiles. networks declares project-scoped bridge networks at the top level; services attached to the same network resolve each other by service name through the embedded DNS, while services on different networks cannot reach each other — the standard isolation boundary between tiers. volumes declares named volumes that Compose creates and manages, prefixed with the project name, so data survives down/up cycles. links is the legacy mechanism for defining extra hostnames and aliases by which one service reaches another — it is rarely needed because user-defined networks already provide DNS by service name.
Modern practice replaces links: put both services on a shared user-defined network and reach them by service name, or give a service extra names with network aliases (the networks.<net>.aliases key). Container writable layers never survive removal — volumes and host bind mounts persist outside it, which is why 'data survives restarts' points to a top-level named-volume declaration. The exam matrix still expects links as the 'reach a service by name/alias' answer; treat it as legacy-but-exam-valid.
*All four elements in one fragment: services, networks (+aliases), volumes, links* (yaml)

```yaml
services:
  api:
    build: .
    ports: ["8080:8080"]
    networks:
      backend:
        aliases: [api-svc]      # extra DNS names for api on this network
  worker:
    image: acme-worker:latest
    networks: [backend]         # simple list form — no aliases needed
  db:
    image: postgres:16
    networks: [backend]
    volumes:
      - db_data:/var/lib/postgresql/data
  legacy_client:
    image: alpine:3.20
    links:
      - "db:database"           # LEGACY: extra alias for db; modern equivalent is
                                # service-name DNS on a shared user-defined network
networks:
  backend:
    driver: bridge
volumes:
  db_data:                     # top-level declaration -> named volume (persists)
```
<details>
<summary>Worked example: isolating the database from a tier that must not reach it</summary>

Scenario: Acme's observability tier (telegraf and grafana) must scrape the API but must never reach the database. Which Compose element enforces that boundary?

- Network membership: db attaches to backend only; api attaches to backend and metrics; telegraf and grafana attach to metrics only.
- depends_on orders startup — it does not restrict connectivity.
- links injects hostnames/aliases — the opposite of isolation.
- A single shared default network would let every service resolve and reach every other service.

Answer: networks. Networks are the isolation boundary — containers on different networks cannot reach each other, so api bridging both tiers while db stays on backend-only enforces 'scrape yes, database no'.

</details>


### Hands-on lab task (Module 2 style)

> **Task — Bring up and verify the Acme stack:** Using the compose.yaml from the topic, bring up the api + db stack detached with healthcheck-gated startup and a named volume; verify state, logs, the named volume, the published port, and DNS by service name; then tear down and re-up to prove the data survives, and finally enable the observability tier with a profile.

```bash
# 1. Validate the merged configuration before touching the daemon
docker compose config
# 2. Bring up api + db detached: pull images, create networks and db_data
docker compose up -d
# 3. Confirm state: api Running, db healthy (healthcheck-gated startup)
docker compose ps
# 4. Confirm the named volume was created project-prefixed
docker volume ls
# 5. Watch the API log and smoke-test the published port
docker compose logs api --tail 5
curl -s localhost:8080/health
# 6. DNS by service name from inside api; Postgres reachable at host 'db'
docker compose exec api python -c "import socket; print(socket.gethostbyname('db'))"
# 7. Tear down WITHOUT --volumes, then re-up: DB data survives
docker compose down
docker compose up -d
# 8. Enable the optional observability tier
COMPOSE_PROFILES=observability docker compose up -d
docker compose ps
```

*Verification:* docker compose ps shows api Running and db healthy; docker volume ls lists the project-prefixed db_data named volume; curl localhost:8080/health returns 200 through the published port; gethostbyname('db') resolves inside api; DB data survives down/up because --volumes was not used; COMPOSE_PROFILES=observability adds telegraf and grafana.

### Practice questions (scenario-driven)

**D4-Q5.** *(Topic 4.2 · single-choice)* Which Compose command creates and starts all services in the stack?

- A. docker compose down
- B. docker compose up
- C. docker network prune
- D. docker build

<details>
<summary>Answer & explanation</summary>
**B.** docker compose up creates and starts all services (pulling missing images, creating networks and volumes, launching in dependency order). down removes them; build builds an image; network prune removes unused networks.
</details>

**D4-Q6.** *(Topic 4.2 · matrix)* Tick the correct Compose element for each need:

| Requirement | services | volumes | links | networks |
|---|---|---|---|---|
| Reach a service by name/alias on a shared network |  |  |  |  |
| Define the app and DB containers |  |  |  |  |
| Persist DB data across restarts |  |  |  |  |
| Isolate groups of containers |  |  |  |  |

<details>
<summary>Answer & explanation</summary>
**Define the app and DB containers → services; Persist DB data across restarts → volumes; Isolate groups of containers → networks; Reach a service by name/alias on a shared network → networks.** Define containers → services; persist data → volumes; isolate groups → networks; reach a service by name/alias on a SHARED user-defined network → networks (embedded DNS resolves service names). links is the legacy mechanism for this and is unnecessary on user-defined networks.
</details>

**D4-Q7.** *(Topic 4.2 · drag-and-drop)* Arrange the Compose bring-up WORKFLOW in logical order (Compose v2 may parallelize steps; validation-first is the safe habit):

```
[ ] Launch containers in dependency order
[ ] Pull any missing images
[ ] Read compose.yaml and validate the services
[ ] Create the network and volume
```

<details>
<summary>Answer & explanation</summary>
**Read compose.yaml and validate the services → Pull any missing images → Create the network and volume → Launch containers in dependency order.** Correct order: read/validate compose.yaml → pull missing images → create network and volume → launch containers in dependency order.
</details>

**D4-Q13.** *(Topic 4.2 · multiple-answer)* Which are correct Docker Compose facts? (Select all that apply)

- A. --profile is a global Compose flag placed before the subcommand (docker compose --profile observability up -d)
- B. depends_on with condition: service_healthy waits for the healthcheck, not merely container start
- C. docker compose down (no flags) removes containers and created networks but PRESERVES named volumes; external networks also survive
- D. docker compose down --volumes preserves the db_data volume (only containers are removed)

<details>
<summary>Answer & explanation</summary>
**A, B, C.** Plain down preserves named volumes (and external networks it did not create); --volumes is the destructive variant. --profile is global (before up). service_healthy gates on healthcheck success, preventing API crash-loops against a not-ready database.
</details>

> **Summary:** compose.yaml is the stack's single source of truth: services define containers, networks isolate tiers, named volumes persist data, depends_on + healthchecks gate startup, and profiles select optional tiers. up/down/start/stop/logs/exec/scale manage the lifecycle — and down --volumes destroys data.

---

## Topic 4.3 — Create, consume & troubleshoot a Docker host and bridge-based networks

Mental model: every Docker network driver is a different answer to one question — how isolated is the container, and how does traffic get in and out? Bridge isolates with NAT out and published ports in; embedded DNS resolves names only on user-defined bridges; EXPOSE alone publishes nothing.

Docker's network drivers decide how containers talk to each other, to the host, and to the outside world. v1.2 tests the bridge driver (the isolated default with NAT/masquerading and published ports), the host driver (no isolation, shared stack), the none driver, the network CLI (create/connect/disconnect/inspect/ls/prune), and integrating the stack with external networks — macvlan/overlay drivers, external: true networks, routing, and DNS resolution between containers via network aliases.

*Why it matters:* Module 1 items are single-choice (driver selection), multiple-answer (bridge facts), order (attach to an external network), and matrix (requirement to driver); Module 2 tasks are hands-on network construction and troubleshooting — unreachable networks, port conflicts, and DNS failures.

### Key concepts

- **bridge driver internals** — docker network create builds a software Linux bridge with its own subnet and gateway IP; each attached container gets a veth pair with one end in the container's network namespace and one end plugged into the bridge. The bridge gateway routes container traffic to the host, and iptables MASQUERADE (NAT) gives containers outbound internet access while DNAT rules implement published ports. *(tool: docker network)*
- **Network CLI lifecycle** — create makes a network; connect and disconnect attach or detach RUNNING containers without restarting them; inspect reveals driver, subnet, gateway, and attached endpoints; ls lists networks; prune removes all unused networks. These five verbs are the heart of 4.3's hands-on tasks. *(tool: docker network)*
- **Attached vs detached containers** — A container attaches at docker run --network <net>; containers started without the flag sit on the default bridge and get no name resolution there. docker network connect can attach a running container to one or more additional networks — but a container started with --network none cannot be connected while in none mode. *(tool: docker network)*
- **Published vs exposed ports** — EXPOSE documents the ports an image listens on but publishes nothing to the host. Only -p/--publish (host:container) creates the iptables DNAT rules that make a container port reachable from outside the host; without it, bridge containers are unreachable externally. *(tool: docker run)*
- **Embedded DNS & network aliases** — The daemon's embedded DNS server (127.0.0.11) resolves container names and network aliases, but only on user-defined networks — the default bridge has no name resolution. --network-alias and Compose networks.aliases give a container extra names on a shared network. *(tool: docker network)*
- **macvlan, overlay & bridge compared** — macvlan gives each container a MAC/IP directly on the physical LAN so external routers see it as a real host; overlay (VXLAN) spans containers across multiple daemon hosts; bridge stays host-local with NAT. Choose by requirement: LAN visibility means macvlan, cross-host means overlay, isolated host-local default means bridge. *(tool: docker network)*
- **External networks in Compose** — Declaring external: true tells Compose to attach services to a network that already exists on the host instead of creating one; if it is missing, Compose fails with 'network declared as external, but could not be found'. extra_hosts entries and the host-gateway special value map hostnames to host IPs for reaching services outside the stack. *(tool: docker compose)*
- **Troubleshooting workflows** — Symptom-driven diagnosis: unreachable internet means checking host routing and MASQUERADE rules; unreachable from outside means checking published-port mappings and host listeners; name-resolution failures mean confirming both containers share a user-defined network or alias; creation failures mean checking subnet overlap with the host or LAN. *(tool: docker network)*
- **Packet walk, netns, veth and iptables chains (60 seconds)** — A network namespace (netns) is an isolated network stack; each container gets one. A veth pair wires the container netns to a Linux bridge on the host. Outbound: container traffic is MASQUERADE-NATed (POSTROUTING) to the host IP. Inbound: -p publishes a port via DNAT in the DOCKER chain to the container IP. Embedded DNS (127.0.0.11) resolves names only on USER-DEFINED bridges — the default bridge (docker0) has none, and EXPOSE alone publishes nothing.

### Installation & setup — Docker Engine

1. **Use the Domain 4.1 Docker Engine install (identical — do not reinstall)**

```bash
# Same apt stanza + docker-group step as Domain 4.1.
# This topic also needs on the host: curl, iproute2 (ip/ss), iptables, bridge-utils (brctl, deprecated - prefer `ip link show type bridge`)
```

*4.3 assumes a LINUX host: macvlan parent networking, iptables and brctl do not work in Docker Desktop on macOS/Windows.*


### Installation & setup — Host inspection tooling (iproute2, bridge-utils, iptables)

1. **Install iproute2 (ip, ss)**

```bash
sudo apt install iproute2    # Ubuntu/Debian
sudo dnf install iproute2    # RHEL/Fedora/CentOS
```

*Provides ip (links, addresses, routes), ss (listeners/sockets), and tc. Most modern distributions ship iproute2 by default; ip and ss are the modern replacements for ifconfig and netstat.*

2. **Install bridge-utils (brctl)**

```bash
sudo apt install bridge-utils   # Ubuntu/Debian
sudo dnf install bridge-utils   # RHEL/Fedora/CentOS
```

*Provides brctl for inspecting Linux bridges and their attached ports. Deprecated in favor of iproute2's 'ip link'/'bridge' commands — still useful on hosts where the exam environment provides it.*

3. **Firewall visibility: Docker's iptables rules**

```bash
sudo iptables -t nat -L POSTROUTING -n | grep MASQUERADE
sudo iptables -t nat -L DOCKER -n
```

*Docker writes its NAT/DNAT rules with iptables. Docker Engine is compatible only with iptables-nft or iptables-legacy — rulesets created purely with nft are not supported. Put custom inbound filtering rules in the DOCKER-USER chain.*

4. **Verify host tooling**

```bash
ip link show type bridge   # Docker bridge devices (docker0, br-*)
ss -ltnp                    # published-port listeners on the host
```

*ip lists the bridge devices Docker creates; ss confirms published ports are listening. With bridge-utils installed, 'brctl show' prints the same bridges.*


### How bridge networking works: veth pairs, bridges, and NAT

When you create a bridge network, the daemon builds a software bridge on the host with its own subnet (for example 10.20.30.0/24) and a gateway address (.1). Every attached container receives a virtual Ethernet pair: one end lives inside the container's network namespace as eth0, the other end is plugged into the host bridge. Containers on the same bridge reach each other directly at layer 2; the bridge gateway provides the path to the host; and iptables MASQUERADE rewrites outbound container traffic to the host address so containers get internet access through NAT.
- bridge (default driver): host-local isolation; containers on the same network share a bridge; NAT/masquerade for outbound access; blocks access from containers on other networks and from outside the host unless ports are published.
- host: removes isolation entirely — the container shares the host's network stack (no NAT, no port mapping); Linux (or Docker Desktop 4.34+ opt-in host networking; Windows containers unsupported); trades away the security boundary.
- none: the container gets a loopback only — no external connectivity at all.
- overlay: VXLAN-based networking that spans multiple daemon hosts (Swarm); macvlan: containers own real MAC/IP addresses on the physical LAN.
*Create a bridge network and see what the daemon built* (bash)

```bash
docker network create --driver bridge --subnet 10.20.30.0/24 --gateway 10.20.30.1 acme-net
docker network inspect acme-net --format '{{.Driver}} {{range .IPAM.Config}}{{.Subnet}} gw {{.Gateway}}{{end}}'
# Outbound NAT rules Docker writes for containers (MASQUERADE):
sudo iptables -t nat -L POSTROUTING -n | grep MASQUERADE
# The DNAT rule created by '-p 8080:8080' (published port):
sudo iptables -t nat -L DOCKER -n | grep 8080
```

### Step-by-step: the network lifecycle

1. Create the network: docker network create with driver, subnet, and gateway (or accept defaults).
2. Attach containers at run time: docker run --network acme-net — attached containers get embedded DNS names on that network.
3. Attach a running container after the fact: docker network connect acme-net worker (works on running containers; never on --network none).
4. Consume: docker exec worker ping api-svc proves DNS resolution on the shared network.
5. Inspect and list: docker network inspect acme-net shows endpoints, subnet, and gateway; docker network ls lists all networks.
6. Detach: docker network disconnect acme-net worker removes the endpoint without restarting the container.
7. Clean up: docker network prune removes unused CUSTOM networks in one pass (built-in bridge/host/none are never pruned).
*Full lifecycle in one session* (bash)

```bash
docker network create acme-net
docker run -d --name api --network acme-net -p 8080:8080 acme-api:latest
docker run -d --name worker alpine:3.20 sleep 3600   # default bridge, no name resolution
docker network connect acme-net worker               # attach the RUNNING container
docker exec worker ping -c1 api                      # DNS resolves api on acme-net
docker network disconnect acme-net worker            # detach again
docker network ls && docker network prune -f         # list, then remove unused
```
Remove by name with docker network rm <name> (only when no containers are attached); docker network prune removes all unused CUSTOM networks at once (built-ins are never pruned) — different blast radius, know which the item asks for.

### Code & configuration in practice: networks, aliases, published ports

The scenario stack: Acme's API runs on a user-defined bridge with a published port and a network alias, and the compose file can attach to either a Compose-managed network or a network that already exists on the host (external: true). The table maps each driver to when the exam expects it.
**Network driver decision table**

| Driver | Isolation | External access | Use when | Outbound / inbound connectivity |
|---|---|---|---|---|
| bridge | full (host-local) | NAT + published ports | default isolated workloads on one host | Outbound via MASQUERADE NAT; inbound only via published ports (-p) |
| host | none (shares host stack) | direct, no NAT | latency-sensitive collectors; Linux (or Docker Desktop 4.34+ opt-in host networking; Windows containers unsupported) | Direct host IP/ports; no NAT |
| none | total | none | batch jobs with no network needs | Loopback only; no external interfaces (docker network connect rejected) |
| macvlan | LAN-visible | container owns real MAC/IP | external monitors/routers must see containers as hosts | Own MAC/IP on the physical LAN; reachable as a physical L2/L3 host |
| overlay | host-spanning | VXLAN-encapsulated | containers across multiple daemon hosts | VXLAN-encapsulated container-to-container traffic across daemon hosts |
*Aliases and network isolation in practice* (bash)

```bash
# Alias: the API is reachable as 'api' and as 'api-svc' on acme-net
docker run -d --name api --network acme-net --network-alias api-svc -p 8080:8080 acme-api:latest
# A container on a different network cannot resolve or reach the API:
docker network create other-net
docker run -d --name other --network other-net alpine:3.20 sleep 3600
docker exec other ping -c1 api-svc        # fails - networks isolate endpoints
# EXPOSE documents ports; only -p publishes them to the host
docker run -d --name docs --network acme-net -P acme-api:latest  # -P publishes all EXPOSEd ports
```

### Integrating with external networks: macvlan, overlay, external: true

Integrating the stack with external networks means letting containers appear on, or route through, networks that Docker did not create for them. Three mechanisms cover the exam's cases: macvlan (containers own real MAC/IP addresses on the physical LAN), overlay (VXLAN tunnels spanning multiple daemon hosts), and Compose external networks (attaching to a pre-existing bridge on the same host). Published ports are the simplest integration: a DNAT rule makes the container port reachable on the host's address.
*macvlan and overlay networks* (bash)

```bash
# PREREQUISITE: overlay networks require Swarm mode on this host:
#   docker swarm init        (once; teardown: docker swarm leave --force)
# --attachable lets STANDALONE containers join; without it only Swarm services can.
# macvlan: container gets a real address on the physical LAN
docker network create -d macvlan --subnet 192.168.10.0/24 --gateway 192.168.10.1 -o parent=eth0 lan_net
docker run -d --name collector --network lan_net --ip 192.168.10.50 acme-collector:latest
# overlay: spans multiple daemon hosts (Swarm)
docker network create -d overlay --attachable acme-overlay
```
*Compose: attach to a pre-existing network with aliases and host mappings* (yaml)

```yaml
services:
  collector:
    image: acme-collector:latest
    networks:
      lan_net:
        aliases: [collector.acme.internal]   # extra DNS name on this network
    extra_hosts:
      - "monitor.acme.internal:192.168.10.5" # custom host-to-IP mapping
      - "router:host-gateway"                 # host-gateway = the host as seen from INSIDE the container (bridge gateway IP, e.g. 172.x.1 — NOT the LAN router)'s gateway IP
networks:
  lan_net:
    external: true    # Compose attaches; it does NOT create this network
```
Routing notes: bridge containers exit through the host's NAT; macvlan containers appear as physical hosts, so external routers and monitors resolve them directly — but macvlan containers cannot communicate with the host directly (kernel restriction; add a second host interface/bridge workaround); published ports (-p) are what make a bridge container reachable from outside the host, while EXPOSE only documents listening ports. DNS between containers works by service name and alias only on shared user-defined networks.

### Troubleshooting workflows: unreachable, port conflicts, DNS failures

Three failure families dominate the troubleshooting items: unreachable networks, port conflicts, and DNS failures. Work symptom to cause to fix:
**Symptom-driven diagnosis**

| Symptom | Likely cause | Diagnosis & fix |
|---|---|---|
| Container cannot reach the internet | missing default route or NAT rules on the host | check host routing and iptables -t nat -L POSTROUTING (MASQUERADE); verify the bridge gateway |
| Outside client cannot reach the API | port not published or firewall blocking | confirm the -p 8080:8080 mapping and that no other process owns 8080 (ss -ltnp) |
| docker run fails: address already in use | host port conflict | find the conflicting listener (ss -ltnp), change the host side of the mapping |
| docker exec worker ping api fails | containers not on a shared user-defined network or no alias | docker network inspect both networks; attach with docker network connect or declare aliases |
| Compose fails: network declared as external, but could not be found | external: true but the network does not exist | create it first: docker network create <name> |
| docker network create fails with subnet overlap | chosen subnet overlaps the host or LAN | pick a non-overlapping subnet with --subnet |
> **Warning:** Two traps dominate: (1) EXPOSE publishes nothing — only -p makes a container reachable from outside the host; (2) containers on the default bridge cannot resolve each other by name — only user-defined networks provide embedded DNS, so 'ping api' failures usually mean the containers are on different networks.

### Exam tips

- Driver selection is the most-tested fact: bridge = isolated default with NAT/masquerading + published ports; host = no isolation, shared stack; none = no network; overlay = across hosts; macvlan = LAN-visible.
- Bridge facts to memorize: masquerading (NAT) for outbound access; published ports expose container ports to the host; bridge blocks access from other networks and from outside the host.
- Know the attach-to-external order: ensure the network exists (docker network create), declare external: true, attach the service. A missing network means a 'Network not found' failure.
- Distinguish EXPOSE (documentation) from -p (published port, DNAT rules); remember that DNS by name works only on user-defined networks.
<details>
<summary>Worked example: latency-sensitive collector — which driver?</summary>

Scenario: Acme's telemetry collector must avoid NAT overhead on a latency-sensitive gRPC dial-out stream; the rest of the stack stays isolated on bridge networks.

- bridge — keeps NAT and isolation; correct for the rest of the stack, but adds the NAT overhead the collector must avoid.
- host — shares the host's network stack with no NAT: removes isolation between container and host (Linux (or Docker Desktop 4.34+ opt-in host networking; Windows containers unsupported)).
- none — gives no network access at all; unusable for a collector that must stream data.
- overlay — spans hosts via VXLAN; solves cross-host placement, not host-stack sharing.

Answer: the host driver. It removes isolation and shares the host's network stack — the business requirement (latency) justifies the trade-off, and the exam caveat is that host mode is unsuitable for internet-facing workloads.

</details>
<details>
<summary>Worked example: which bridge-network facts are true?</summary>

Scenario: a multiple-answer item lists four statements about bridge networks; select all that apply.

- 'Bridge uses masquerading (NAT) to give containers external network access' — TRUE: outbound container traffic is source-NATed through the host.
- 'Published ports expose container ports to the Docker host' — TRUE: -p creates DNAT rules on the host.
- 'Bridge blocks access from containers in other networks and from outside the host' — TRUE: endpoints are isolated per network; external reachability requires published ports.
- 'Bridge containers are reachable from the internet without published ports' — FALSE: without -p there is no inbound path.

Answer: three statements are true and one is false. If an option claims bridge containers are reachable without published ports, reject it.

</details>

### Key takeaways

- Bridge is the isolated default: veth pairs to a host bridge, MASQUERADE NAT outbound, published ports (-p DNAT) inbound; EXPOSE alone publishes nothing.
- Embedded DNS (127.0.0.11) resolves names/aliases only on user-defined bridges — never on the default docker0 bridge.
- docker network connect/disconnect attaches running containers (a --network none container can never join another network); host and none remove isolation/connectivity entirely, macvlan gives a real LAN MAC/IP, overlay spans Swarm hosts (requires swarm init; --attachable for standalone containers).
- Compose external: true attaches to a pre-existing host network (Compose will not remove it on down); the network must exist before up.

### Subtopic breakdown

#### 4.3.bridge — Bridge driver internals: veth pairs, bridge, and NAT

docker network create builds a software Linux bridge on the host with its own subnet (for example 10.20.30.0/24) and gateway address (.1). Every attached container receives a virtual Ethernet pair: one end lives inside the container's network namespace as eth0, the other end is plugged into the host bridge. Containers on the same bridge reach each other directly at layer 2; the bridge gateway provides the path to the host; and iptables MASQUERADE rules source-NAT outbound container traffic to the host address so containers get internet access through NAT, while DNAT rules in the DOCKER chain implement published ports (-p). The daemon's embedded DNS server at 127.0.0.11 resolves container names and aliases — but only on user-defined networks.
Inspect the machinery on the host: ip link show type bridge lists the bridge devices Docker creates; brctl show (bridge-utils) prints bridges and their attached ports; iptables -t nat -L reveals the MASQUERADE and DNAT rules; docker network inspect reports the driver, subnet, gateway, and the attached endpoints map. These four views together answer multiple-answer items about bridge facts.
*Create the network, then inspect every layer of the machinery* (bash)

```bash
# Create a user-defined bridge network with an explicit subnet/gateway
docker network create --driver bridge --subnet 10.20.30.0/24 --gateway 10.20.30.1 acme-net

# Host-side machinery the daemon built:
ip link show type bridge                    # bridge devices (docker0, br-*)
sudo brctl show                             # bridges + attached ports (bridge-utils)
docker network inspect acme-net --format '{{.Driver}} {{range .IPAM.Config}}{{.Subnet}} gw {{.Gateway}}{{end}}'

# Run a container on the network and inspect the endpoint map
docker run -d --name api --network acme-net -p 8080:8080 acme-api:latest
docker network inspect acme-net --format '{{range $k,$v := .Containers}}{{$v.Name}} {{end}}'

# NAT machinery Docker writes for containers on bridge networks:
sudo iptables -t nat -L POSTROUTING -n | grep MASQUERADE   # outbound source-NAT
sudo iptables -t nat -L DOCKER -n                          # DNAT rules for published ports
```
> **Tip:** Bridge blocks access from containers in other networks and from outside the host unless ports are published — masquerading (NAT) covers outbound access only, never inbound reachability.

#### 4.3.attach — Container attach/detach: connect and disconnect of running containers

Containers attach to a network at run time with docker run --network <net>; containers started without the flag sit on the default bridge (docker0), where no name resolution exists. docker network connect attaches a RUNNING container to one or more additional networks without restarting it, and docker network disconnect removes that endpoint while the container keeps running on its other networks. A container may be attached to several networks at once — the standard pattern for a service bridging two tiers — and --network-alias (or connect's --alias) adds extra names. The hard constraint: a container started with --network none cannot be connected while in none mode to another network.
The lifecycle verbs are the heart of the hands-on tasks: create makes a network; connect and disconnect move running containers; inspect reveals endpoints, subnet, and gateway; ls lists networks; prune removes every unused network in one pass. Embedded DNS names — the container name plus its aliases — resolve only among containers sharing a user-defined network.
*Attach at run time, connect/disconnect a running container, the none constraint* (bash)

```bash
# Attach at run time with an alias; a container without --network sits on docker0
docker run -d --name api --network acme-net --network-alias api-svc -p 8080:8080 acme-api:latest
docker run -d --name worker alpine:3.20 sleep 3600

# Attach the RUNNING worker to acme-net without restarting anything
docker network connect acme-net worker

# Consume: embedded DNS resolves the container name and its alias on the shared network
docker exec worker ping -c1 api
docker exec worker ping -c1 api-svc

# Detach again — the container keeps running on its remaining networks
docker network disconnect acme-net worker

# A container started with --network none can NEVER be connected to another network
docker run -d --name isolated --network none alpine:3.20 sleep 3600
docker network connect acme-net isolated      # fails: none-mode containers cannot join networks
```
<details>
<summary>Worked example: can a --network none container be connected later?</summary>

Scenario: a single-choice item asks whether docker network connect can attach a container started with --network none to a bridge network.

- Yes — connect works on any running container.
- No — none mode fully isolates the container's network stack; it can never join another network.
- Only after restarting the container with --network acme-net.
- Only with --privileged and a bridge endpoint.

Answer: no. Containers in none mode stay isolated; connect applies to containers whose network stack can attach to networks. The daemon rejects connections for none-mode containers.

</details>

#### 4.3.external — Integrating with external networks: macvlan, overlay, external: true, and routing

Integrating the stack with external networks means letting containers appear on — or route through — networks Docker did not create for them. Three mechanisms cover the exam's cases. macvlan gives each container a real MAC and IP address directly on the physical LAN (created with -o parent=<iface> plus subnet and gateway), so external routers and monitors resolve containers as physical hosts. overlay uses VXLAN tunnels to span containers across multiple daemon hosts — Swarm networking, attachable to standalone containers only with --attachable, and on any Swarm-joined host (manager-only restrictions concern Swarm service management, not attachment to an attachable overlay). In Compose, a network declared external: true attaches services to a network that already exists on the host instead of creating one; extra_hosts adds custom hostname-to-IP mappings, and the host-gateway special value maps a hostname to the host's address. Routing differs by driver: bridge containers egress through the host's NAT, while macvlan containers appear as physical hosts.
Published ports are the simplest integration: -p creates DNAT rules that make a container port reachable on the host's address, while EXPOSE only documents listening ports. Integration order matters: create the network first (docker network create), then declare external: true — a missing network fails Compose with 'network declared as external, but could not be found'. Services sharing one external network resolve each other by service name, just like services within a single project.
*Compose attaches to a pre-existing network with aliases and host mappings* (yaml)

```yaml
# Create the shared network once, BEFORE any project references it:
#   docker network create inter-project
services:
  api:
    image: acme-api:latest
    networks:
      shared:
        aliases: [api.acme.internal]        # extra DNS name on the shared network
    extra_hosts:
      - "monitor.acme.internal:192.168.10.5"   # custom host-to-IP mapping
      - "router:host-gateway"                  # host-gateway = the host's address
networks:
  shared:
    external: true             # Compose attaches; it does NOT create this network
    name: inter-project        # the actual pre-existing network name
```
*macvlan and overlay networks on the host* (bash)

```bash
# PREREQUISITE: overlay networks require Swarm mode on this host:
#   docker swarm init        (once; teardown: docker swarm leave --force)
# --attachable lets STANDALONE containers join; without it only Swarm services can.
# macvlan: the container owns a real MAC/IP address on the physical LAN
docker network create -d macvlan \
  --subnet 192.168.10.0/24 --gateway 192.168.10.1 -o parent=eth0 lan_net
docker run -d --name collector --network lan_net --ip 192.168.10.50 acme-collector:latest

# Verify the attached endpoint on the LAN-visible network
docker network inspect lan_net --format '{{range $k,$v := .Containers}}{{$v.Name}} {{end}}'

# overlay: VXLAN networks spanning multiple daemon hosts (Swarm); attachable to standalone containers only with --attachable, and on any Swarm-joined host (manager-only restrictions concern Swarm service management, not attachment to an attachable overlay)
docker network create -d overlay --attachable acme-overlay
docker network inspect acme-overlay --format '{{.Driver}}'
```
> **Warning:** Order trap: the external network must exist before docker compose up — Compose fails with 'network declared as external, but could not be found' if it does not. Create it first with docker network create.
Compose integration verbs for 4.3: network_mode: host shares the host namespace, network_mode: "service:<svc>" shares another service's namespace, and networks.<name>.internal: true creates a bridge with no external access. ipam: configures subnets at create time (the Compose equivalent of docker network create --subnet).
*Compose network_mode + internal network* (yaml)

```yaml
services:
  collector:
    image: telegraf:1.30
    network_mode: host   # share host netns (Linux only)
  api:
    image: acme-api:latest
    networks: [backend]
networks:
  backend:
    driver: bridge
    internal: true     # no outbound NAT for members
```

#### 4.3.troubleshoot — Troubleshooting workflows: unreachable networks, port conflicts, and DNS failures

Symptom-driven diagnosis covers the three failure families the exam tests. A container cannot reach the internet: check the host's default route and the MASQUERADE rules iptables -t nat -L POSTROUTING writes, and confirm the bridge gateway exists — missing NAT or routing breaks outbound access. An outside client cannot reach the API: confirm the -p host:container mapping exists (EXPOSE publishes nothing), that no other process owns the host port, and that firewalls allow the published port. docker run fails with 'address already in use': a host port conflict — find the conflicting listener and change the host side of the mapping. A name fails to resolve: confirm both containers share a user-defined network or alias — the default bridge has no embedded DNS. Network creation fails: the chosen subnet overlaps the host or LAN.
Work symptom to cause to fix with evidence commands: docker network inspect for membership and subnet, ss -ltnp for host listeners, docker compose port for mapping lookup, and getent or ping inside a container for live resolution. Each exam item gives a symptom; the accepted answer is the diagnosis that matches the cause — not a generic 'restart Docker'.
*Symptom-driven evidence gathering for the three failure families* (bash)

```bash
# Symptom: container cannot reach the internet -> NAT/routing evidence
sudo iptables -t nat -L POSTROUTING -n | grep MASQUERADE   # outbound source-NAT present?
ip route                                    # host default route present?

# Symptom: published port unreachable / "address already in use" -> listener evidence
ss -ltnp | grep 8080                        # which process owns host port 8080?
docker inspect api --format '{{range $p,$conf := .NetworkSettings.Ports}}{{$p}} {{end}}'

# Symptom: DNS failure -> network-membership evidence
docker network inspect acme-net --format '{{range $k,$v := .Containers}}{{$v.Name}} {{end}}'
docker exec worker getent hosts api-svc     # resolves only on shared user-defined nets

# Fix the DNS case by attaching the missing container — no restart needed
docker network connect acme-net worker
```
<details>
<summary>Worked example: worker cannot ping api — what is the cause?</summary>

Scenario: api and worker are both running; docker exec worker ping api fails with 'bad host'. The chat asks for the most likely cause and fix.

- api lacks a healthcheck — irrelevant to name resolution.
- worker started without --network and sits on the default bridge, where no name resolution exists; api is on a user-defined network — they share no network.
- The embedded DNS server (127.0.0.11) only resolves names on user-defined networks.
- Fix: docker network connect acme-net worker, or start both with --network acme-net.

Answer: the containers are not on a shared user-defined network. Attach worker with docker network connect — no restart of either container is required.

</details>


### Hands-on lab task (Module 2 style)

> **Task — Bridge network lifecycle + external integration:** Create a user-defined bridge network with an explicit subnet, run the API on it with a published port and an alias, attach a second container after it starts, verify DNS by alias and external reachability, then disconnect, inspect, and prune. Finally show the Compose external-network declaration for attaching to the pre-existing network.

```bash
# 1. Create a user-defined bridge network with an explicit subnet/gateway
docker network create --driver bridge --subnet 10.20.30.0/24 --gateway 10.20.30.1 acme-net
# 2. Start the API attached at run time, with a network alias and published port
docker run -d --name api --network acme-net --network-alias api-svc -p 8080:8080 acme-api:latest
# 3. Start a worker on the DEFAULT bridge (no --network flag)
docker run -d --name worker alpine:3.20 sleep 3600
# 4. Attach the RUNNING worker to acme-net (connect works on running containers)
docker network connect acme-net worker
# 5. Embedded DNS resolves the alias on the user-defined network
docker exec worker ping -c1 api-svc
# 6. Inspect the network: endpoints, subnet, gateway
docker network inspect acme-net --format '{{range $k,$v := .Containers}}{{$v.Name}} {{end}}'
# 7. Published port reachable from the host
curl -s localhost:8080/health
# 8. Detach the worker without restarting the API
docker network disconnect acme-net worker
# 9. Compose attaches to the pre-existing network instead of creating one
printf 'services:\n  api:\n    image: acme-api:latest\n    networks: [acme-net]\nnetworks:\n  acme-net:\n    external: true\n' > compose-ext.yaml
docker compose -f compose-ext.yaml up -d
# 10. Housekeeping: list networks, prune unused ones
docker network ls
docker network prune -f
```

*Verification:* docker network inspect acme-net shows subnet 10.20.30.0/24, gateway .1, and api attached (worker while connected); ping api-svc succeeds from worker via embedded DNS; curl localhost:8080/health returns 200 through the published port; disconnect detaches worker without restarting api; the compose service attaches to acme-net without error because the network already exists.

### Practice questions (scenario-driven)

**D4-Q8.** *(Topic 4.3 · single-choice)* Which network driver removes isolation between container and host?

- A. overlay
- B. bridge
- C. none
- D. host

<details>
<summary>Answer & explanation</summary>
**D.** The host driver removes isolation and shares the host's network stack (no NAT) — useful for latency-sensitive workloads but trades away isolation. Bridge (B) is the isolated default with masquerading; none (C) gives no network; overlay (A) spans hosts.
</details>

**D4-Q9.** *(Topic 4.3 · multiple-answer)* Which are correct bridge-network facts? (Select all that apply)

- A. Bridge uses masquerading (NAT) to give containers external network access
- B. Published ports expose container ports to the Docker host
- C. Bridge blocks access from containers in other networks and from outside the host
- D. Bridge containers are reachable from the internet without published ports

<details>
<summary>Answer & explanation</summary>
**A, B, C.** Bridge uses masquerading for external access, published ports expose container ports, and it blocks access from other networks/outside. D is wrong — without published ports, bridge containers are not reachable from outside.
</details>

**D4-Q10.** *(Topic 4.3 · drag-and-drop)* Arrange the steps to attach a Compose service to an existing external network in correct order:

```
[ ] Declare the network with external: true
[ ] Attach the service to that network
[ ] Ensure the network already exists on the host (docker network create)
```

<details>
<summary>Answer & explanation</summary>
**Ensure the network already exists on the host (docker network create) → Declare the network with external: true → Attach the service to that network.** The network must EXIST before docker compose up runs against it. Declaring external:true and attaching the service are file edits that can happen any time before up — the hard requirement is creation-before-up, shown here in logical order.
</details>

**D4-Q12.** *(Topic 4.3 · matrix)* Tick the correct Docker network driver for each requirement:

| Requirement | bridge | host | none | overlay | macvlan |
|---|---|---|---|---|---|
| Container-to-container traffic across multiple Docker hosts (Swarm) |  |  |  |  |  |
| No network access at all (loopback only) |  |  |  |  |  |
| Isolated default with NAT for external access |  |  |  |  |  |
| Container appears as a physical host with its own MAC/IP on the LAN |  |  |  |  |  |
| Share the host network stack directly (no isolation, no NAT) |  |  |  |  |  |

<details>
<summary>Answer & explanation</summary>
**Isolated default with NAT for external access → bridge; Share the host network stack directly (no isolation, no NAT) → host; No network access at all (loopback only) → none; Container appears as a physical host with its own MAC/IP on the LAN → macvlan; Container-to-container traffic across multiple Docker hosts (Swarm) → overlay.** Isolated NAT default → bridge; share host stack → host; loopback only → none; own MAC/IP on the physical LAN → macvlan; multi-host (Swarm) → overlay. (external:true is a Compose attachment to an existing network, not a driver.)
</details>

> **Summary:** Bridge networks isolate containers on a host-local software bridge with NAT for outbound access and published ports for inbound reachability; host/none/overlay/macvlan trade isolation differently. The lifecycle (create/connect/disconnect/inspect/ls/prune), DNS by service name and alias on user-defined networks, and external-network integration are the hands-on core.

---
