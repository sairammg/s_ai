# ── build ──────────────────────────────────────────────────────────
FROM node:20-slim AS build
WORKDIR /srv

# Las NEXT_PUBLIC_* se hornean en el bundle durante el build, no en runtime.
# Por eso viajan como ARG y hay que declararlas en Coolify como Build Variables.
ARG NEXT_PUBLIC_SUPABASE_URL
ARG NEXT_PUBLIC_SUPABASE_ANON_KEY
ENV NEXT_PUBLIC_SUPABASE_URL=$NEXT_PUBLIC_SUPABASE_URL
ENV NEXT_PUBLIC_SUPABASE_ANON_KEY=$NEXT_PUBLIC_SUPABASE_ANON_KEY
ENV NEXT_TELEMETRY_DISABLED=1

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

# ── runtime ────────────────────────────────────────────────────────
FROM node:20-slim AS runtime
WORKDIR /srv

ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0

RUN useradd -u 10001 -m sai

# El output standalone trae su propio server.js con solo las dependencias vivas.
COPY --from=build --chown=sai:sai /srv/.next/standalone ./
COPY --from=build --chown=sai:sai /srv/.next/static ./.next/static
COPY --from=build --chown=sai:sai /srv/public ./public
# El banco de contenido: vive fuera de /public a propósito, para que solo se
# entregue a través de /api/contenido y nunca por descarga directa.
COPY --from=build --chown=sai:sai /srv/data ./data

USER sai
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=3s --start-period=15s --retries=3 \
  CMD node -e "require('http').get('http://127.0.0.1:3000/',r=>process.exit(r.statusCode<500?0:1)).on('error',()=>process.exit(1))"

CMD ["node", "server.js"]
