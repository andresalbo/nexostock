FROM node:24-alpine AS build
WORKDIR /app
ENV DATABASE_URL=postgresql://nexostock:nexostock@postgres:5432/nexostock?schema=public

COPY package*.json ./
COPY apps/api/package*.json apps/api/
COPY apps/web/package*.json apps/web/
COPY packages/api-contract/package*.json packages/api-contract/
RUN npm ci

COPY apps/api apps/api
COPY packages packages
RUN npm run db:generate -w api && npm run build -w api

FROM node:24-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production

COPY --from=build /app/package*.json ./
COPY --from=build /app/apps/api/package*.json apps/api/
COPY --from=build /app/apps/api/dist apps/api/dist
COPY --from=build /app/apps/api/src/generated apps/api/src/generated
COPY --from=build /app/apps/api/prisma apps/api/prisma
COPY --from=build /app/apps/api/prisma.config.ts apps/api/prisma.config.ts
COPY --from=build /app/apps/api/scripts apps/api/scripts
COPY --from=build /app/packages packages
COPY --from=build /app/node_modules node_modules

EXPOSE 3000
CMD ["sh", "-c", "cd apps/api && npx prisma migrate deploy && node scripts/ensure-seed.mjs && cd ../.. && node apps/api/dist/main.js"]
