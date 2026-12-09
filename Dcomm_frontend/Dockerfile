# ---- Build stage ----
FROM node:18-alpine AS builder
WORKDIR /app

ARG API_HOST=http://localhost:8000
ENV API_HOST=$API_HOST
ENV NODE_OPTIONS=--openssl-legacy-provider

COPY package*.json yarn.lock ./
RUN yarn install --frozen-lockfile
COPY . .
RUN yarn generate

# ---- Production stage ----
FROM node:18-alpine AS production
WORKDIR /app
RUN npm install -g serve
COPY --from=builder /app/dist ./dist
EXPOSE 3000
CMD ["serve", "-s", "dist", "-l", "3000"]
