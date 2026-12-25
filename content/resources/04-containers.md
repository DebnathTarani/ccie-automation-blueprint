# Domain 4.0 — Containers (10%)

Learning resources gathered for the Domain 4 topics. These are research aids for going deeper; the
course itself is in `../course/04-containers.md`. Domain 4 is 10% of the exam and covers Docker image
construction (multi-stage Dockerfiles), Docker Compose packaging/deployment, and Docker host/bridge
networking.

## Topic coverage

- **4.1** Create a Docker image (including Multi-stage Dockerfile)
  - 4.1.a Run commands during image builds (`RUN`)
  - 4.1.b Manipulate entry point and initial commands (`ENTRYPOINT` / `CMD`)
  - 4.1.c Establish working directories (`WORKDIR`)
  - 4.1.d Environment variables as part of a definition to control an application (`ENV`)
  - 4.1.e Docker ignore file (`.dockerignore`)
  - 4.1.f Volumes (`VOLUME` / bind mounts)
- **4.2** Package and deploy a solution by using Docker Compose
  - 4.2.a Deploy and manage containers (`docker compose up/down`, lifecycle)
  - 4.2.b Define services, networks, volumes, and links
- **4.3** Create, consume, and troubleshoot a Docker host and bridge-based networks and integrate
  them with external networks

---

## 4.1 — Create a Docker image (multi-stage Dockerfile)

The Dockerfile instructions the exam targets map directly to the subtopics:

- **RUN** (4.1.a) — execute a command in a new layer during the build (install packages, compile).
- **ENTRYPOINT / CMD** (4.1.b) — `ENTRYPOINT` sets the image's main command (run as an executable);
  `CMD` supplies default flags/arguments and is overridden at `docker run`. Use the exec form
  (`ENTRYPOINT ["s3cmd"]`, `CMD ["--help"]`).
- **WORKDIR** (4.1.c) — set the working directory for subsequent instructions; always use absolute
  paths instead of `RUN cd … && …`.
- **ENV** (4.1.d) — set environment variables that control the application at runtime.
- **.dockerignore** (4.1.e) — exclude files/dirs from the build context so images stay small and
  builds fast (same syntax as `.gitignore`).
- **VOLUME** (4.1.f) — create mount points for external storage; persist data outside the container
  layer.

### Multi-stage builds
Multi-stage builds reduce final image size by separating build from output: build tools/compilers live
in a `builder` stage, and only the needed artifacts are copied into the final slim image.

```dockerfile
# Build stage
FROM golang:1.16-alpine AS builder
WORKDIR /app
COPY . .
RUN go build -o myapp

# Final image
FROM alpine:latest
WORKDIR /app
COPY --from=builder /app/myapp .
CMD ["./myapp"]
```

### Best practices
- Use the smallest base image possible; minimize layers.
- Use multi-stage builds to keep the final image clean.
- Use absolute `WORKDIR` paths.
- Use `.dockerignore` to shrink the build context.
- Use exec form for `CMD`/`ENTRYPOINT` so the app receives Unix signals (PID 1).

Sources:
- Docker building best practices: https://docs.docker.com/build/building/best-practices/
- Dockerfile reference: https://docs.docker.com/reference/dockerfile/
- Multi-stage builds: https://docs.docker.com/build/building/multi-stage/
- Dockerfile best practices (dev.to): https://dev.to/idsulik/dockerfile-best-practices-how-to-create-efficient-containers-4p8o
- Multi-stage build tutorial (iximiuz): https://labs.iximiuz.com/tutorials/docker-multi-stage-builds

---

## 4.2 — Package and deploy with Docker Compose

Docker Compose defines and runs **multi-container applications** from a single `compose.yaml`:

- **4.2.a Deploy/manage containers:** `docker compose up` (create+start), `docker compose down`
  (remove), `docker compose ps/logs` — lifecycle management.
- **4.2.b Define services, networks, volumes, links:**
  - `services` — each service is backed by containers created identically.
  - `networks` — services reach each other by service name on a shared network; custom networks
    isolate groups.
  - `volumes` — top-level declaration so Compose creates/manages them (persist data).
  - `links` — link service containers to services in another service (with optional alias); not
    required for communication when services share the default network.

```yaml
services:
  web:
    image: nginx:latest
    ports: ["80:80"]
    depends_on: [db]
  db:
    image: postgres:16
    environment:
      POSTGRES_PASSWORD: examplepassword
    volumes:
      - db_data:/var/lib/postgresql/data

volumes:
  db_data:
```

Sources:
- Define services in Docker Compose: https://docs.docker.com/reference/compose-file/services/
- Compose networks: https://docs.docker.com/compose/how-tos/networking/
- Compose tutorial (contabo): https://contabo.com/blog/docker-compose-contabo-vps/
- Compose basics (serverkueche): https://serverkueche.de/en/tutorials/docker-compose-basics/

---

## 4.3 — Docker host & bridge-based networks

Network drivers and integration with external networks:

- **bridge** — default driver; containers on the same daemon connect via a software bridge; uses
  **masquerading** (NAT) for external access; published ports expose container ports to the host.
  Blocks access from containers in other networks and from outside the host.
- **host** — removes isolation between container and host (shares the host's network stack; no NAT).
  Linux-only; trades away isolation (avoid for internet-facing workloads).
- **none** — no network access.
- **ipvlan/overlay** — connect containers to external VLANs / across hosts (Swarm).
- **External networks (Compose):** declare `external: true` to attach Compose services to an existing
  network; `extra_hosts` for custom DNS; `host-gateway` resolves to the host's IP.

### Troubleshooting
- Bridge conflicts with host network (subnet overlap) — check `docker network inspect`.
- Containers can't reach internet on bridge — check the host's default route / masquerade rules.
- Published ports not reachable from outside — verify the port mapping and firewall.

Sources:
- Docker networking overview: https://docs.docker.com/engine/network/
- Bridge network driver: https://docs.docker.com/engine/network/drivers/bridge/
- Docker networking all types (video): https://www.youtube.com/watch?v=5grbXvV_DSk
- Compose networking (external networks): https://docs.docker.com/compose/how-tos/networking/

---

## Domain 4 exam-weight note

Domain 4 is **10% of the exam** — the smallest domain. It is **brand-new in v1.2** (the v1.1
"Containers/Kubernetes" deployment topic was reworked into pure Docker/Compose/bridge networking;
Kubernetes deployment tasks were removed). Expect scenario-driven items on Dockerfile instruction
purpose, Compose service/network/volume definition, and bridge-vs-host networking choices.