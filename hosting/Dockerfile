FROM node:22-bookworm-slim@sha256:c88745c2d38bc82ba20d2bdfdb18423b1d2b8968dbcfc6dbae140044ed14b31e
RUN npm install -g pnpm@10.33.0 --no-audit --no-fund
WORKDIR /workspace
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY infra/prepare.mjs ./infra/prepare.mjs
COPY patches ./patches
COPY packages/brewing/package.json ./packages/brewing/
COPY apps/api/package.json ./apps/api/
COPY apps/web/package.json ./apps/web/
RUN pnpm --filter @meadcorner/web... install --frozen-lockfile --ignore-scripts
COPY packages/brewing ./packages/brewing
COPY apps/api ./apps/api
RUN pnpm --filter @meadcorner/api build
COPY apps/web ./apps/web
COPY hosting/index.html ./apps/web/index.html
# These are browser settings. Server credentials never enter the build.
ARG VITE_FIREBASE_API_KEY
ARG VITE_FIREBASE_AUTH_DOMAIN
ARG VITE_FIREBASE_PROJECT_ID
ARG VITE_FIREBASE_STORAGE_BUCKET
ARG VITE_FIREBASE_MESSAGING_SENDER_ID
ARG VITE_FIREBASE_APP_ID
ARG VITE_SUPPORT_EMAIL
RUN VITE_API_BASE_URL=/api VITE_INDEPENDENT=1 pnpm --filter @meadcorner/web exec vite build
COPY hosting/start.mjs sandbox/seed.sql ./apps/api/
WORKDIR /workspace/apps/api
USER node
CMD ["node","--conditions=meadcorner-compiled","start.mjs"]
