# ---------- Stage 1: build the React app ----------
FROM node:22-alpine AS build
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .

# Build-time settings (public values only – they end up in the JavaScript bundle).
ARG VITE_API_URL=""
ARG VITE_DEMO_ADMIN_EMAIL=""
ARG VITE_DEMO_ADMIN_PASSWORD=""
ARG VITE_DEMO_EMPLOYEE_EMAIL=""
ARG VITE_DEMO_EMPLOYEE_PASSWORD=""
ENV VITE_API_URL=$VITE_API_URL \
    VITE_DEMO_ADMIN_EMAIL=$VITE_DEMO_ADMIN_EMAIL \
    VITE_DEMO_ADMIN_PASSWORD=$VITE_DEMO_ADMIN_PASSWORD \
    VITE_DEMO_EMPLOYEE_EMAIL=$VITE_DEMO_EMPLOYEE_EMAIL \
    VITE_DEMO_EMPLOYEE_PASSWORD=$VITE_DEMO_EMPLOYEE_PASSWORD
RUN npm run build

# ---------- Stage 2: serve the static files with NGINX ----------
FROM nginx:1.27-alpine
COPY nginx/default.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
HEALTHCHECK --interval=10s --timeout=3s --retries=5 CMD wget -qO- http://127.0.0.1/ >/dev/null || exit 1
