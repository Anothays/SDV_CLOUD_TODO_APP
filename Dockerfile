# ── Stage 1 : build ───────────────────────────────────────────────────────────
FROM node:22-alpine AS builder

WORKDIR /app

# Installer les dépendances en premier (layer cache)
COPY package*.json ./
RUN npm ci

# Copier les sources
COPY . .

# VITE_API_BASE_URL est résolu au moment du build (Vite inline les variables)
# Passer via --build-arg en production : ex. https://todo-api.azurewebsites.net/api
ARG VITE_API_BASE_URL=/api
ENV VITE_API_BASE_URL=${VITE_API_BASE_URL}

RUN npm run build

# ── Stage 2 : serve ───────────────────────────────────────────────────────────
FROM nginx:alpine AS runner

# Config nginx personnalisée (SPA fallback + cache assets)
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Copier uniquement le build statique depuis le stage précédent
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
