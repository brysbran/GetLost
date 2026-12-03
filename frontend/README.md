# GetLost frontend

A React and TypeScript single-page app built with Vite. Use Node.js 20.19+ or 22.12+.

```sh
npm ci
npm run dev
```

Open http://localhost:3100. By default, the browser calls the FastAPI server at http://localhost:8100/api/v1. Copy `.env.example` to `.env.local` to set a different `VITE_API_URL`. Use a browser-reachable URL and include the frontend origin in the API's `CORS_ORIGINS`.

```sh
npm run lint
npm run typecheck
npm run build
npm run preview
```

The production build is in `dist/`. Serve it with an SPA fallback to `index.html` so direct links like `/places/<slug>` load. The frontend Docker image includes this routing. `VITE_API_URL` is a public build-time value. Set it before building or pass it as a Docker build argument.
