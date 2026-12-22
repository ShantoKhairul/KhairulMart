
# ==========================================
# UDF v1.0 - Universal Dockerfile
# ==========================================

# Global configuration
ARG NODE_VERSION=22-alpine


# ==========================================
# Stage 1: Builder
# ==========================================

FROM node:${NODE_VERSION} AS builder

ARG APP_DIR=applications/node-app

WORKDIR /app

# Copy application dependency manifests
COPY ${APP_DIR}/package*.json ./

# Install dependencies
RUN npm ci

# Copy application source
COPY ${APP_DIR}/ ./

# Build application
RUN npm run build


# ==========================================
# Stage 2: Runtime
# ==========================================

FROM node:${NODE_VERSION} AS runtime

ARG APP_PORT=3000

WORKDIR /app

# Runtime configuration
ENV NODE_ENV=production
ENV PORT=${APP_PORT}

# Copy dependency manifests from builder
COPY --from=builder /app/package*.json ./

# Install production dependencies
RUN npm ci --omit=dev && npm cache clean --force

# Copy build artifacts
COPY --from=builder /app/dist ./dist

# Application port
EXPOSE ${APP_PORT}

# Start application
CMD ["npm", "start"]

