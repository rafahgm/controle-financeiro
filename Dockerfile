# syntax=docker/dockerfile:1

# Imagem de produção do build Nitro (preset node-server).
# Multi-stage: instala com lockfile, constrói e copia apenas `.output`.

ARG NODE_VERSION=24-alpine

FROM node:${NODE_VERSION} AS base
ENV PNPM_HOME=/pnpm
ENV PATH=$PNPM_HOME:$PATH
RUN corepack enable
WORKDIR /app

FROM base AS build
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN --mount=type=cache,id=pnpm,target=/pnpm/store pnpm install --frozen-lockfile
COPY . .
ARG APP_VERSION=dev
ENV APP_VERSION=${APP_VERSION}
RUN pnpm build

FROM node:${NODE_VERSION} AS runtime
ARG APP_VERSION=dev
ENV NODE_ENV=production
ENV APP_VERSION=${APP_VERSION}
ENV PORT=3000
ENV HOST=0.0.0.0

LABEL org.opencontainers.image.title="controle-financeiro"
LABEL org.opencontainers.image.version="${APP_VERSION}"

WORKDIR /app

# `node` já existe na imagem oficial e não é root.
COPY --from=build --chown=node:node /app/.output ./.output

USER node
EXPOSE 3000

# O readiness do orquestrador deve apontar para /api/health/ready.
CMD ["node", ".output/server/index.mjs"]
