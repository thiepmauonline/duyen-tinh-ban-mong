FROM node:22-alpine AS builder
WORKDIR /game
RUN npm install -g pnpm@12.18.0
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile
COPY . .
RUN pnpm build
FROM nginx:alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /game/dist /usr/share/nginx/html
HEALTHCHECK --interval=30s --timeout=4s CMD wget -q -O - http://127.0.0.1/health || exit 1
