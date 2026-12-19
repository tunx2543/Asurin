FROM node:24-alpine AS builder
WORKDIR /app
RUN npm install --global bun@1.4.5
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile
COPY . .
RUN bun run build

FROM node:24-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production
RUN npm install --global bun@1.4.5
COPY package.json bun.lock ./
RUN bun install --production --frozen-lockfile
COPY --from=builder /app/server.js ./server.js
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/src/server/effects_dat ./src/server/effects_dat
COPY --from=builder /app/src/server/db.ts ./src/server/db.ts
COPY --from=builder /app/src/server/importJsonToNeon.ts ./src/server/importJsonToNeon.ts
ENV PORT=3000
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 CMD ["node", "-e", "fetch('http://127.0.0.1:' + (process.env.PORT || 3000) + '/api/health').then((r) => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"]
CMD ["node", "server.js"]
