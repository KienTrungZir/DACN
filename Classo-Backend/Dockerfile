# ==============================================================================
# Classo-Backend Production Dockerfile (Multi-Stage · Node 20 Alpine · Non-root)
# Build context: Monorepo root (d:\MyProject\Classo)
# ==============================================================================
FROM node:20-alpine AS builder

RUN apk add --no-cache openssl libc6-compat && corepack enable
WORKDIR /app

# 1. Copy workspace manifests for optimal Docker layer caching
COPY pnpm-workspace.yaml package.json pnpm-lock.yaml* ./
COPY Classo-Backend/package.json ./Classo-Backend/package.json

RUN pnpm install --filter classo-backend... --frozen-lockfile || pnpm install --filter classo-backend...

# 2. Copy Prisma schema & Backend source
COPY Classo-Backend/prisma ./Classo-Backend/prisma
COPY Classo-Backend/tsconfig*.json Classo-Backend/nest-cli.json ./Classo-Backend/
COPY Classo-Backend/src ./Classo-Backend/src

# 3. Generate Prisma Client & build NestJS production bundle
WORKDIR /app/Classo-Backend
RUN pnpm prisma:generate && pnpm build

# ==============================================================================
# Stage 2: Minimal Production Runtime
# ==============================================================================
FROM node:20-alpine AS runner

RUN apk add --no-cache openssl curl && corepack enable
ENV NODE_ENV=production
ENV PORT=4100
WORKDIR /app

# Create non-root system user
RUN addgroup --system --gid 1001 nodejs && adduser --system --uid 1001 classo

COPY --from=builder --chown=classo:nodejs /app/node_modules ./node_modules
COPY --from=builder --chown=classo:nodejs /app/Classo-Backend/node_modules ./Classo-Backend/node_modules
COPY --from=builder --chown=classo:nodejs /app/Classo-Backend/package.json ./Classo-Backend/package.json
COPY --from=builder --chown=classo:nodejs /app/Classo-Backend/prisma ./Classo-Backend/prisma
COPY --from=builder --chown=classo:nodejs /app/Classo-Backend/dist ./Classo-Backend/dist

WORKDIR /app/Classo-Backend
USER classo
EXPOSE 4100

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD curl -fsS http://localhost:4100/api/v1/health || exit 1

CMD ["sh", "-c", "npx prisma migrate deploy && node dist/main.js"]
