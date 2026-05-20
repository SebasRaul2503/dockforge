# DockForge

> A modern visual Docker Compose builder. Configure services interactively, validate inputs in real time, and generate clean `docker-compose.yaml` — all in your browser.

DockForge is a fully client-side Angular 20 application. There is no backend: everything runs locally, your data never leaves your machine.

---

## Features (in progress)

DockForge is being built in iterative phases. The current build delivers:

- Angular 20 standalone application shell
- Dark, polished, responsive UI built with TailwindCSS v4
- Top navbar, left sidebar, and right YAML preview placeholders
- Strict TypeScript with path aliases (`@core`, `@shared`, `@features`, …)
- ESLint v9 (flat config) + Prettier
- Routing scaffold with lazy-loaded feature page

Upcoming phases will add:

- Service catalog, drag-in service cards, search
- Editable service configuration panels (ports, env, volumes, healthcheck, …)
- Live YAML generation and preview with copy/download
- Stack templates (NestJS + Postgres, MERN, reverse proxy, …)
- Local storage persistence and reset
- YAML import with validation and friendly errors
- Dependency visualization
- Automated tests for validators, YAML generator, and parser

## Tech stack

- [Angular 20](https://angular.dev) (standalone components, signals)
- TypeScript (strict, no `any`)
- [TailwindCSS v4](https://tailwindcss.com)
- ESLint v9 + Prettier

## Getting started

```bash
npm install
npm start          # dev server on http://localhost:4200
npm run build      # production build
npm test           # unit tests (headless Chrome)
npm run lint       # eslint
npm run format     # prettier --write
```

## Project structure

```
src/
└── app/
    ├── core/         # singletons, app-wide configuration
    ├── features/     # feature modules (lazy-loaded pages)
    ├── models/       # typed domain models
    ├── services/     # stateful services / signal stores
    ├── shared/       # reusable components, directives, pipes
    ├── utils/        # pure helpers
    └── validators/   # input validation
```

## License

MIT
