# DockForge

> A modern visual Docker Compose builder. Configure services interactively, validate inputs in real time, import existing files, and generate clean `docker-compose.yaml` — all in your browser.

DockForge is a fully client-side Angular 20 application. There is no backend: everything runs locally, your data never leaves your machine, and your work is automatically persisted to `localStorage` so it survives a refresh.

---

## Highlights

- **Visual builder.** Pick services from a curated catalog (Node, NestJS, Angular, PostgreSQL, Redis, MongoDB, Nginx) and configure them with inline forms that mirror the compose model.
- **Live YAML preview.** Every keystroke regenerates a clean, deterministically-formatted `docker-compose.yaml` with syntax highlighting, one-click copy, and one-click download.
- **Stack templates.** Five curated starter stacks (NestJS + PostgreSQL, Angular + API, MERN, Redis cache, reverse proxy) with pre-wired `depends_on` and starter environment variables.
- **YAML import.** Drop in or paste an existing compose file; DockForge maps the known fields, surfaces warnings for anything unsupported, and never crashes on malformed input.
- **Dependency map.** A compact, color-coded view of all `depends_on` edges with first-class detection of cycles and references to missing services.
- **Inline validation.** Service names, ports (range, integer, duplicates), env-var keys, and volume mappings are validated as you type.
- **Persistence.** The full workspace is serialized to `localStorage` behind a schema version and is robust against corruption, partial restores, and disabled storage.
- **Dark-first UI.** Polished, responsive shell built on TailwindCSS v4 with a hand-rolled token system.

## Tech stack

- [Angular 20](https://angular.dev) (standalone components, Angular Signals)
- TypeScript (`strict`, `noUnusedLocals`, `noPropertyAccessFromIndexSignature`, no `any`)
- [TailwindCSS v4](https://tailwindcss.com) (PostCSS)
- [js-yaml](https://github.com/nodeca/js-yaml) for YAML parsing only — the emitter is purpose-built in-tree
- ESLint v9 flat config (`typescript-eslint` + `angular-eslint`) and Prettier
- Karma + Jasmine for headless unit testing

## Getting started

```bash
npm install
npm start          # dev server on http://localhost:4200
npm run build      # production build
npm test           # unit tests (Headless Chrome)
npm run lint       # eslint
npm run format     # prettier --write
```

## Architecture

```
src/app/
├── core/
│   ├── catalog/        # SERVICE_CATALOG — typed catalog entries with defaults
│   └── templates/      # STACK_TEMPLATES — curated multi-service presets
├── features/
│   ├── builder/        # main workspace page (lazy-loaded)
│   ├── service-config/ # editable service configuration card
│   ├── templates/      # template picker modal
│   ├── import/         # YAML import dialog
│   └── dependency/     # dependency map view
├── models/             # ComposeStack, DockerService, PortMapping, ...
├── services/
│   ├── compose-state.service.ts   # signal store; computed derivations
│   ├── persistence.service.ts     # localStorage round-trip with hardening
│   ├── workspace-ui.service.ts    # modal/dialog state
│   └── yaml-export.service.ts     # clipboard + Blob download
├── shared/components/  # navbar, sidebar, yaml-preview, service-icon
├── utils/
│   ├── compose-yaml.generator.ts  # in-tree deterministic emitter
│   ├── compose-yaml.parser.ts     # tolerant compose parser
│   ├── dependency-graph.util.ts   # edges, cycles, missing
│   ├── yaml-highlight.util.ts     # pure-TS YAML syntax highlighter
│   ├── service-factory.ts         # catalog → DockerService instances
│   └── id.util.ts                 # short, stable ids
└── validators/         # ports, env vars, service names, volumes
```

### State management

A single `ComposeStateService` provided in root owns the compose stack as a `signal<ComposeStack>`. Components read computed projections (`services`, `serviceCount`, `isEmpty`, `serviceNames`) and call mutators (`addServiceFromCatalog`, `updateService`, `removeService`, `loadStack`, `reset`). An `effect()` mirrors every change into `localStorage` via the `PersistenceService`, which is hardened against private-mode, quota, and corrupted payloads.

### YAML generation

The emitter (`utils/compose-yaml.generator.ts`) is hand-written for deterministic output. It:

- Emits exactly the sections that are non-empty (no `ports:` when there are no ports).
- Quotes scalars that would otherwise change meaning under YAML 1.1 (`yes/no/null`, numeric-looking strings, values containing `:`, `#`, `*`, etc.).
- Normalizes healthchecks into `CMD-SHELL` / `CMD` array forms with quoted arguments.
- Collects bare-name volumes into a top-level `volumes:` block while leaving `./bind-mount` paths alone.

### YAML import

`js-yaml` handles parsing; `utils/compose-yaml.parser.ts` walks the result and maps known fields into our domain. Anything we don't model (e.g. `build`, `networks`) becomes a warning rather than an error. Malformed YAML never reaches the rest of the app.

## Testing

```bash
npm test            # one-shot headless run
npm run test:watch  # watch mode (manual Chrome)
```

The test suite covers:

- Validators (service names, ports, env vars, volumes) with edge cases
- YAML generation (omitting empty sections, scalar quoting, healthcheck arrays, named volumes)
- YAML import (env as map vs list, port short/long form, malformed input, unsupported fields)
- Dependency graph (edges, cycles in linear and ring topologies, missing targets)
- Stack templates (every template builds, round-trips, only depends on its own services)
- Persistence (round trip, malformed JSON, partial-service tolerance, clear)

## Roadmap

- Networks: top-level `networks:` definitions and per-service membership
- `build:` context support in both import and generation
- Per-service `profiles`
- Multi-stack workspaces (saved presets, switch between)
- Drag-and-drop reordering of services
- Export to ZIP with `.env` and supporting files

## Known limitations

- The catalog covers seven core services; additional images can be edited freely but won't carry curated defaults.
- The YAML emitter targets Compose `version: "3.9"` — newer top-level keys (`secrets`, `configs`) are not yet generated.
- The import parser surfaces warnings for `build`, `networks`, `secrets`, `configs`, `deploy`, and similar fields; they are not yet round-tripped.
- The sidebar and YAML preview are hidden below `md` and `lg` breakpoints respectively; the main canvas is responsive.

## License

MIT
