# Mock Exam — Domain 4.0 Containers (10%)

A scenario-driven question bank mirroring the real CCIE Automation Module 1 item types:
**single-choice, multiple-answer, drag-and-drop, and matrix decision tables.** Attempt all questions
first (no going back, as in the real exam), then check the answer key at the bottom. Each question
references the topic it covers so you can jump back to the course for review.

> **Shared scenario (Domain 4):** *Acme Corp containers its network-automation tooling. A CTO email
> and chat transcripts evolve question-by-question: a multi-stage Dockerfile for a Python API, a
> Docker Compose stack (app + DB + telemetry collector), and bridge networks integrating the stack
> with external networks. Several answer options will look plausible — resolve them by combining the
> scenario with the business and technical requirements, not by recall.*

---

### Questions

**D4-Q1.** *(Topic 4.1 · single-choice)* Which approach best reduces the final image size?
- A. Add more `RUN` layers to the final image
- B. Use a multi-stage build: compile in a `builder` stage, copy only the artifact into a slim final image
- C. Use `RUN cd … && …` instead of `WORKDIR`
- D. Remove `.dockerignore`

**D4-Q2.** *(Topic 4.1 · multiple-answer)* Which are correct Dockerfile facts? *(Select all that apply)*
- A. `ENTRYPOINT` sets the image's main command; `CMD` supplies default flags/args
- B. `CMD` is overridden when you pass arguments at `docker run`
- C. `WORKDIR` should use absolute paths rather than `RUN cd …`
- D. `.dockerignore` adds files to the image

**D4-Q3.** *(Topic 4.1 · drag-and-drop)* Match each Dockerfile instruction to its purpose:

| Instruction | Purpose |
|---|---|
| RUN | (match) |
| ENTRYPOINT | (match) |
| CMD | (match) |
| WORKDIR | (match) |
| ENV | (match) |

Options: *execute a command in a new layer during the build · set the image's main command · supply
default flags/args (overridden at docker run) · set the working directory for subsequent instructions ·
set environment variables that control the application*

**D4-Q4.** *(Topic 4.1 · matrix)* Tick the correct Dockerfile instruction for each need:

| Need | RUN | ENTRYPOINT | CMD | WORKDIR | ENV | VOLUME |
|---|---|---|---|---|---|---|
| Install a package during the build | | | | | | |
| Set the container's main executable | | | | | | |
| Provide default flags overridden at run | | | | | | |
| Set the working directory for later instructions | | | | | | |
| Persist data outside the container layer | | | | | | |

**D4-Q5.** *(Topic 4.2 · single-choice)* Which Compose command creates and starts all services in the
stack?
- A. `docker compose up`
- B. `docker compose down`
- C. `docker build`
- D. `docker network prune`

**D4-Q6.** *(Topic 4.2 · matrix)* Tick the correct Compose element for each need:

| Need | services | networks | volumes | links |
|---|---|---|---|---|
| Define the app and DB containers | | | | |
| Persist DB data across restarts | | | | |
| Isolate groups of containers | | | | |
| Reach a service by name/alias on a shared network | | | | |

**D4-Q7.** *(Topic 4.2 · drag-and-drop)* Arrange the Compose bring-up steps in correct order:
```
[ ] Launch containers in dependency order
[ ] Pull any missing images
[ ] Create the network and volume
[ ] Read compose.yaml and validate the services
```

**D4-Q8.** *(Topic 4.3 · single-choice)* Which network driver removes isolation between container and
host?
- A. bridge
- B. host
- C. none
- D. overlay

**D4-Q9.** *(Topic 4.3 · multiple-answer)* Which are correct bridge-network facts? *(Select all that
apply)*
- A. Bridge uses masquerading (NAT) to give containers external network access
- B. Published ports expose container ports to the Docker host
- C. Bridge blocks access from containers in other networks and from outside the host
- D. Bridge containers are reachable from the internet without published ports

**D4-Q10.** *(Topic 4.3 · drag-and-drop)* Arrange the steps to attach a Compose service to an existing
external network in correct order:
```
[ ] Declare the network with external: true
[ ] Attach the service to that network
[ ] Ensure the network already exists on the host (docker network create)
```

**D4-Q11.** *(Topic 4.1 · single-choice)* What does the `.dockerignore` file do?
- A. Adds files to the build context
- B. Excludes files/dirs from the build context so images stay small and builds fast
- C. Sets the container's entry point
- D. Defines Compose networks

**D4-Q12.** *(Topic 4.3 · matrix)* Tick the correct Docker network driver for each requirement:

| Requirement | bridge | host | none | external (Compose) |
|---|---|---|---|---|
| Isolated default with NAT for external access | | | | |
| Latency-sensitive: share the host's network stack | | | | |
| No network access at all | | | | |
| Attach to an existing network on the host | | | | |

---

## Answer Key

| Q | Type | Answer | Topic | Explanation |
|---|---|---|---|---|
| D4-Q1 | single | **B** | 4.1 | Multi-stage builds separate build from output — build tools/compilers live in the `builder` stage, and only the needed artifact is copied into a slim final image. More layers (A) grow the image; `RUN cd` (C) is an anti-pattern; removing `.dockerignore` (D) enlarges the build context. |
| D4-Q2 | multi | **A, B, C** | 4.1 | `ENTRYPOINT` = main command, `CMD` = default flags (overridden at run), `WORKDIR` = absolute paths. D is wrong — `.dockerignore` *excludes* files from the build context; it does not add anything to the image. |
| D4-Q3 | drag | RUN → execute a command in a new layer during the build; ENTRYPOINT → set the image's main command; CMD → supply default flags/args (overridden at run); WORKDIR → set the working directory; ENV → set environment variables | 4.1 | This mapping is the heart of topic 4.1 and a common drag-and-drop/match item. |
| D4-Q4 | matrix | Install package → RUN; main executable → ENTRYPOINT; default flags → CMD; working dir → WORKDIR; persist data → VOLUME | 4.1 | Each Dockerfile instruction addresses one need: RUN builds, ENTRYPOINT sets the executable, CMD gives default flags, WORKDIR sets dirs, VOLUME persists data. |
| D4-Q5 | single | **A** | 4.2 | `docker compose up` creates and starts all services (pulling missing images, creating networks and volumes, launching in dependency order). `down` removes them; `build` builds an image; `network prune` removes unused networks. |
| D4-Q6 | matrix | Define containers → services; persist data → volumes; isolate groups → networks; reach by name/alias → links | 4.2 | `services` defines containers, `volumes` persist data, `networks` isolate groups, `links` (or shared default network) reach by name/alias. |
| D4-Q7 | drag | **Read compose.yaml and validate services → Pull missing images → Create network and volume → Launch containers in dependency order** | 4.2 | Compose reads/validates the file first, then pulls images, creates networks/volumes, and launches containers in dependency order. |
| D4-Q8 | single | **B** | 4.3 | The **host** driver removes isolation and shares the host's network stack (no NAT) — useful for latency-sensitive workloads but trades away isolation. Bridge (A) is the isolated default with masquerading; none (C) gives no network; overlay (D) spans hosts. |
| D4-Q9 | multi | **A, B, C** | 4.3 | Bridge uses masquerading for external access, published ports expose container ports, and it blocks access from other networks/outside. D is wrong — without published ports, bridge containers are not reachable from outside. |
| D4-Q10 | drag | **Ensure the network exists → Declare it with external: true → Attach the service to it** | 4.3 | If the network doesn't exist, Compose fails with a `Network not found` error; declare it external, then attach the service. |
| D4-Q11 | single | **B** | 4.1 | `.dockerignore` excludes files/dirs from the build context (same syntax as `.gitignore`) so images stay small and builds fast. It does not add files, set entry points, or define networks. |
| D4-Q12 | matrix | Isolated default with NAT → bridge; latency-sensitive host stack → host; no network → none; attach to existing → external (Compose) | 4.3 | Bridge = isolated default with masquerading; host = no isolation (latency-sensitive); none = no network; external = attach to an existing host network. |