FROM node:24.22.2-bookworm-slim AS web-build
WORKDIR /build

COPY package.json package-lock.json ./
RUN --mount=type=secret,id=npm_ca \
    if [ -s /run/secrets/npm_ca ]; then export NODE_EXTRA_CA_CERTS=/run/secrets/npm_ca; fi \
    && npm ci --no-audit --no-fund

COPY index.html vite.config.js ./
COPY public ./public
COPY src ./src
ENV VITE_STORAGE_BACKUPS=true
RUN npm run build

# Pruebas unitarias (node:test). Solo se ejecuta con --target unit-test o unit-report: la imagen
# final no depende de estas etapas y BuildKit las omite en una compilación normal.
# Imprime el detalle en la consola (spec) y deja un reporte JUnit que leen Jenkins y los CI en la nube.
FROM web-build AS unit-test
COPY scripts/register-test-loader.mjs scripts/test-loader.mjs scripts/junit-suites.mjs ./scripts/
RUN node --import ./scripts/register-test-loader.mjs --test \
      --test-reporter=spec --test-reporter-destination=stdout \
      --test-reporter=junit --test-reporter-destination=/build/junit.xml \
      "src/**/*.test.js" \
    && node scripts/junit-suites.mjs /build/junit.xml

# Solo el reporte: docker build --target unit-report --output type=local,dest=reports .
FROM scratch AS unit-report
COPY --from=unit-test /build/junit.xml /unit-tests.xml

FROM node:24.22.2-bookworm-slim
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=8080
COPY app/package.json app/package-lock.json ./
RUN --mount=type=secret,id=npm_ca \
    if [ -s /run/secrets/npm_ca ]; then export NODE_EXTRA_CA_CERTS=/run/secrets/npm_ca; fi \
    && npm ci --omit=dev --no-audit --no-fund

COPY app/*.mjs ./
COPY --from=web-build /build/dist ./public

USER node
EXPOSE 8080
CMD ["node", "server.mjs"]
