FROM node:24-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:24-alpine
WORKDIR /app
COPY --from=build /app/dist ./dist
COPY server ./server
COPY courses ./courses
ENV NODE_ENV=production PORT=4173
USER node
EXPOSE 4173
CMD ["node", "server/index.mjs"]
