# syntax=docker/dockerfile:1
# Se construye desde la raíz del repo (el lockfile de pnpm es compartido):
#   docker build -f landing/Dockerfile -t pulsso-landing .

FROM node:22-alpine AS build
ENV PNPM_HOME=/pnpm \
    PATH=/pnpm:$PATH \
    COREPACK_ENABLE_DOWNLOAD_PROMPT=0 \
    ASTRO_TELEMETRY_DISABLED=1
RUN corepack enable
WORKDIR /repo
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./
COPY landing/package.json landing/
COPY packages/ui/package.json packages/ui/
RUN --mount=type=cache,id=pnpm,target=/pnpm/store \
    pnpm install --frozen-lockfile --filter @pulsso/landing --filter @pulsso/ui
COPY packages/ui/ packages/ui/
COPY landing/ landing/
# Adónde lleva el botón «Entrar»
ARG PUBLIC_APP_URL=https://calendar.pulsso.online
ENV PUBLIC_APP_URL=$PUBLIC_APP_URL
RUN pnpm --filter @pulsso/landing build

FROM nginx:1.29-alpine AS runtime
COPY landing/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /repo/landing/dist /usr/share/nginx/html
EXPOSE 80
HEALTHCHECK --interval=30s --timeout=5s --retries=3 \
  CMD wget -qO- http://127.0.0.1/ >/dev/null || exit 1
