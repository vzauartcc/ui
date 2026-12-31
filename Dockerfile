# Step 1: BUILD
FROM node:26-alpine AS builder

WORKDIR /usr/src/app

ARG APP_VERSION

# Install dependencies (leveraging Docker layer caching)
COPY package*.json ./
RUN npm ci

# Copy rest of source code and build
COPY . .

ENV APP_VERSION=${APP_VERSION}
RUN npm run build

# Step 2: PRODUCTION/SERVE
FROM nginx:alpine AS production

# Copy built app from builder
COPY --from=builder /usr/src/app/dist /usr/share/nginx/html

COPY nginx.conf.template /etc/nginx/conf.d/default.conf.template

COPY docker-entrypoint.sh /docker-entrypoint.d/40-otel-config.sh
RUN chmod +x /docker-entrypoint.d/40-otel-config.sh

# Expose default port for documentation
EXPOSE 80
