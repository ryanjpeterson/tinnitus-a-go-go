# syntax=docker/dockerfile:1.6
# Built from the repo root: the API (app/) uses packages/shared.
FROM node:22-bookworm-slim AS deps
WORKDIR /repo/cms
COPY cms/package.json cms/package-lock.json ./
RUN npm ci --no-audit --no-fund

FROM deps AS prod-deps
RUN npm prune --omit=dev

FROM deps AS build
COPY cms/config config
COPY cms/src src
# Only for the admin build; the real secret comes from the environment at run time.
RUN SESSION_SECRET=build-only-placeholder-build-only-placeholder DATABASE_URL=postgres://build@localhost/build \
    NODE_ENV=production npx strapi build
# After the admin build, so a change to the API rebuilds in seconds.
COPY packages/shared ../packages/shared
COPY cms/app app
RUN npm run build:app && rm -rf node_modules

FROM node:22-bookworm-slim
ENV NODE_ENV=production TZ=UTC STRAPI_TELEMETRY_DISABLED=true
WORKDIR /cms
COPY --from=prod-deps /repo/cms/node_modules node_modules
COPY --from=build /repo/cms ./
RUN mkdir -p public/uploads
EXPOSE 1337
HEALTHCHECK --interval=5s --timeout=5s --start-period=120s --retries=12 \
  CMD node -e "fetch('http://127.0.0.1:1337/api/health').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"
CMD ["sh", "-c", "node src/storage/prepare.js && exec node_modules/.bin/strapi start"]
