# Underfolk authoritative simulation service (Cloud Run).
FROM node:22-slim AS build
RUN corepack enable
WORKDIR /repo
COPY pnpm-workspace.yaml package.json pnpm-lock.yaml ./
COPY packages ./packages
COPY apps/simulation ./apps/simulation
RUN pnpm install --frozen-lockfile --filter @underfolk/simulation...
RUN pnpm --filter @underfolk/simulation build

FROM node:22-slim
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /repo/apps/simulation/dist/index.js ./index.js
COPY --from=build /repo/apps/simulation/package.json ./package.json
RUN npm install --omit=dev ws@^8.18.0 zod@^3.24.1
EXPOSE 8080
CMD ["node", "index.js"]
