# TALAGO — production image (Render Docker deploy alternative).
# Build:  docker build -t talago .
# Run:    docker run -p 3000:3000 -e DATABASE_URL=... -e APP_SECRET=... talago
FROM node:22-bookworm-slim

ENV PNPM_HOME=/pnpm
ENV PATH=$PNPM_HOME:$PATH
ENV NEXT_TELEMETRY_DISABLED=1
ENV NODE_ENV=production

RUN corepack enable && corepack prepare pnpm@12.22.0 --activate

WORKDIR /app

COPY . .

RUN pnpm install --frozen-lockfile \
  && pnpm build

EXPOSE 3000

CMD ["node", "scripts/render-start.mjs"]