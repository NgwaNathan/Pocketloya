FROM node:22-alpine AS base

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .

# ---------- dev stage ----------
FROM base AS dev

EXPOSE 3000

CMD ["npm", "run", "dev"]

# ---------- prod stage ----------
FROM base AS prod

RUN npm run build

EXPOSE 3000

CMD ["npm", "start"]
