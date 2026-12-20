FROM node:22-bookworm-slim@sha256:c88745c2d38bc82ba20d2bdfdb18423b1d2b8968dbcfc6dbae140044ed14b31e AS base
RUN npm install -g pnpm@10.33.0 --no-audit --no-fund
WORKDIR /workspace
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY infra/prepare.mjs ./infra/prepare.mjs
COPY packages/brewing/package.json ./packages/brewing/
COPY patches ./patches
COPY apps/api/package.json ./apps/api/
COPY apps/web/package.json ./apps/web/
RUN pnpm --filter @meadcorner/api --filter @meadcorner/web... install --frozen-lockfile --ignore-scripts
COPY --chown=node:node packages/brewing ./packages/brewing
COPY --chown=node:node apps/api ./apps/api
COPY sandbox/prepare.mjs ./sandbox/prepare.mjs
RUN node sandbox/prepare.mjs --sandbox-image
COPY --chown=node:node apps/web ./apps/web
COPY sandbox/vite.config.ts ./apps/web/
COPY sandbox/firebase.ts ./apps/web/src/firebase.ts
COPY sandbox/index.html ./apps/web/index.html
COPY sandbox/start.mjs sandbox/seed.sql ./apps/api/
ENV VITE_API_BASE_URL=http://127.0.0.1:5180/api

FROM base AS development
COPY sandbox/dev.mjs ./apps/web/
RUN mkdir -p apps/web/node_modules/.vite apps/web/node_modules/.vite-temp && chown node:node apps/web/node_modules/.vite*
USER node
WORKDIR /workspace/apps/api
CMD ["node","../web/dev.mjs"]

FROM base AS compiled
RUN pnpm --filter @meadcorner/api build
RUN pnpm --filter @meadcorner/web exec vite build
USER node
WORKDIR /workspace/apps/api
CMD ["node","--conditions=meadcorner-compiled","start.mjs"]
