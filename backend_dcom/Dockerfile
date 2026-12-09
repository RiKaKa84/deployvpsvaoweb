# ---- Build stage ----
FROM node:18-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

# ---- Production stage ----
FROM node:18-alpine AS production
WORKDIR /app
ENV NODE_ENV=production \
    LOG_DIR=/app/logs
COPY package*.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY --from=builder /app/dist ./dist
# Chạy bằng user không phải root (nguyên tắc đặc quyền tối thiểu)
RUN mkdir -p /app/logs && chown -R node:node /app/logs
USER node
EXPOSE 8000
HEALTHCHECK --interval=30s --timeout=5s --start-period=40s --retries=3 \
  CMD wget -qO- http://127.0.0.1:8000/health || exit 1
CMD ["node", "dist/main"]
