FROM node:24-alpine
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY app ./app
COPY lib ./lib
COPY next.config.mjs tsconfig.json ./
RUN npm run build
EXPOSE 3000
CMD ["npm", "start"]
