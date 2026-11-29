# FisheryTrade — Storefront Web (:4001) + Admin Panel (:4000)
# Pola build mengikuti Employr: 1 deps stage, 1 build stage, 2 slim runtime target.

FROM node:20-slim AS base
RUN npm install -g pnpm@11.8.0
# Prisma membutuhkan OpenSSL agar engine Linux terdeteksi dengan benar.
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /app

FROM base AS deps
COPY . .
RUN pnpm install --frozen-lockfile --filter @fisherytrade/web... --filter @fisherytrade/admin...

FROM deps AS build
# Placeholder saat next build agar inisialisasi modul tidak gagal jika DB tidak aktif saat build.
ENV DATABASE_URL="postgresql://build:build@localhost:5432/build"
ENV NEXT_TELEMETRY_DISABLED="1"

# Next.js meng-inline NEXT_PUBLIC_* saat build time.
ARG NEXT_PUBLIC_SITE_URL="https://fisherytrade.com"
ARG NEXT_PUBLIC_WEB_URL="https://fisherytrade.com"
ARG NEXT_PUBLIC_ADMIN_URL=""
ARG NEXT_PUBLIC_WHATSAPP_NUMBER="6282241114959"
ARG NEXT_PUBLIC_COMPANY_LEGAL_NAME=""
ARG NEXT_PUBLIC_CONTACT_EMAIL=""
ARG NEXT_PUBLIC_CONTACT_PHONE=""
ARG NEXT_PUBLIC_COMPANY_ADDRESS=""
ARG NEXT_PUBLIC_LINKEDIN_URL=""

ENV NEXT_PUBLIC_SITE_URL=$NEXT_PUBLIC_SITE_URL
ENV NEXT_PUBLIC_WEB_URL=$NEXT_PUBLIC_WEB_URL
ENV NEXT_PUBLIC_ADMIN_URL=$NEXT_PUBLIC_ADMIN_URL
ENV NEXT_PUBLIC_WHATSAPP_NUMBER=$NEXT_PUBLIC_WHATSAPP_NUMBER
ENV NEXT_PUBLIC_COMPANY_LEGAL_NAME=$NEXT_PUBLIC_COMPANY_LEGAL_NAME
ENV NEXT_PUBLIC_CONTACT_EMAIL=$NEXT_PUBLIC_CONTACT_EMAIL
ENV NEXT_PUBLIC_CONTACT_PHONE=$NEXT_PUBLIC_CONTACT_PHONE
ENV NEXT_PUBLIC_COMPANY_ADDRESS=$NEXT_PUBLIC_COMPANY_ADDRESS
ENV NEXT_PUBLIC_LINKEDIN_URL=$NEXT_PUBLIC_LINKEDIN_URL

RUN pnpm --filter @fisherytrade/db exec prisma generate
RUN pnpm --filter @fisherytrade/web build
RUN pnpm --filter @fisherytrade/admin build

FROM base AS runtime-base
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED="1"
WORKDIR /app

FROM runtime-base AS web
COPY --chown=node:node --from=build /app/node_modules ./node_modules
COPY --chown=node:node --from=build /app/apps/web ./apps/web
COPY --chown=node:node --from=build /app/packages ./packages
WORKDIR /app/apps/web
EXPOSE 4001
HEALTHCHECK --interval=30s --timeout=5s --start-period=40s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:4001/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
USER node
CMD ["node", "node_modules/next/dist/bin/next", "start", "-H", "0.0.0.0", "-p", "4001"]

FROM runtime-base AS admin
COPY --chown=node:node --from=build /app/node_modules ./node_modules
COPY --chown=node:node --from=build /app/apps/admin ./apps/admin
COPY --chown=node:node --from=build /app/packages ./packages
WORKDIR /app/apps/admin
EXPOSE 4000
HEALTHCHECK --interval=30s --timeout=5s --start-period=40s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:4000/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
USER node
CMD ["node", "node_modules/next/dist/bin/next", "start", "-H", "0.0.0.0", "-p", "4000"]
