# Cambia la etiqueta por un digest (node:26-alpine@sha256:…) para fijarla del todo
FROM node:26-alpine AS dependencias
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts

FROM node:26-alpine
ENV NODE_ENV=production
WORKDIR /app
COPY --from=dependencias /app/node_modules ./node_modules
COPY package.json servidor.mjs ./
# Copia solo lo necesario: nada de "COPY . ." con tu .env dentro
USER node
EXPOSE 3000
CMD ["node", "servidor.mjs"]

# Ejecútalo sin privilegios:
# docker run --read-only --cap-drop=ALL --security-opt=no-new-privileges \
#   --tmpfs /tmp -p 127.0.0.1:3000:3000 mi-app
