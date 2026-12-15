# syntax=docker/dockerfile:1
# Production image for the DeskFlow Next.js 15 frontend (App Router + BFF).
FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM node:22-alpine AS builder
WORKDIR /app
# Server-side backend URL used by the BFF proxy, Server Actions and /pricing ISR.
ARG BACKEND_URL=http://backend:3000
ARG JWT_ACCESS_SECRET=deskflow_access_secret_change_in_prod
ENV BACKEND_URL=$BACKEND_URL \
    JWT_ACCESS_SECRET=$JWT_ACCESS_SECRET \
    NEXT_TELEMETRY_DISABLED=1
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3001
COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/package-lock.json ./package-lock.json
COPY --from=builder /app/next.config.ts ./next.config.ts
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/.next ./.next
EXPOSE 3001
CMD ["node", "node_modules/next/dist/bin/next", "start", "-p", "3001"]
