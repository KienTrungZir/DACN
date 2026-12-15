# ==============================================================================
# Classo-Frontend Production Dockerfile (Next.js 14 Standalone · Non-root)
# Build context: Monorepo root (d:\MyProject\Classo)
# ==============================================================================
FROM node:20-alpine AS builder

RUN apk add --no-cache libc6-compat && corepack enable
WORKDIR /app

ARG NEXT_PUBLIC_API_URL=http://localhost:4100/api/v1
ENV NEXT_PUBLIC_API_URL=${NEXT_PUBLIC_API_URL}
ENV NEXT_OUTPUT=standalone
ENV NEXT_TELEMETRY_DISABLED=1

COPY pnpm-workspace.yaml package.json pnpm-lock.yaml* ./
COPY Classo-Frontend/package.json ./Classo-Frontend/package.json

RUN pnpm install --filter classo-frontend... --frozen-lockfile || pnpm install --filter classo-frontend...

COPY Classo-Frontend ./Classo-Frontend

WORKDIR /app/Classo-Frontend
RUN pnpm build

# ==============================================================================
# Stage 2: Minimal Standalone Runtime
# ==============================================================================
FROM node:20-alpine AS runner

RUN apk add --no-cache curl
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3100
ENV HOSTNAME=0.0.0.0
WORKDIR /app

RUN addgroup --system --gid 1001 nodejs && adduser --system --uid 1001 nextjs

COPY --from=builder --chown=nextjs:nodejs /app/Classo-Frontend/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/Classo-Frontend/.next/static ./Classo-Frontend/.next/static
COPY --from=builder --chown=nextjs:nodejs /app/Classo-Frontend/public ./Classo-Frontend/public

USER nextjs
EXPOSE 3100

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD curl -fsS http://localhost:3100/login || exit 1

CMD ["node", "Classo-Frontend/server.js"]
