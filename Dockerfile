# The game's production image (docs/deploy.md in the Flagstone repository).
# docker build -t last-day-of-calder .   then   docker run -p 3000:3000 -v last-day-of-calder-data:/game/data last-day-of-calder
FROM node:26-slim AS build
WORKDIR /game
COPY . .
RUN npm ci --no-audit --no-fund \
 && npx flagstone build \
 && npm prune --omit=dev --no-audit --no-fund

FROM node:26-slim
ENV NODE_ENV=production
# A 128 MB old-space heap trims the 20-player peak from 375 to 309 MB (#65, docs/engine-notes.md).
ENV NODE_OPTIONS=--max-old-space-size=128
# Gives blocks of 1 MB and up back to the system when they are freed. Without it glibc keeps
# about 80 MB of password-hashing buffers after players log in (#65).
ENV MALLOC_MMAP_THRESHOLD_=1048576
WORKDIR /game
COPY --from=build --chown=node:node /game /game
RUN mkdir -p /game/data && chown node:node /game/data
USER node
EXPOSE 3000
VOLUME ["/game/data"]
HEALTHCHECK --interval=10s --timeout=3s --start-period=20s \
  CMD ["node", "-e", "fetch('http://127.0.0.1:3000/health').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
STOPSIGNAL SIGTERM
CMD ["node", "node_modules/@flagstone-engine/cli/dist/bin.js", "start", "--host", "0.0.0.0", "--port", "3000", "--json"]
