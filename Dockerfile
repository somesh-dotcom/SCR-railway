FROM node:22-slim

WORKDIR /app

COPY package.json ./
COPY server.js db.js report_exporter.js xlsx_builder.js ./
COPY src ./src
COPY public ./public

ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=8000
ENV DATABASE_PATH=/data/trdsc.db

EXPOSE 8000

CMD ["node", "server.js"]
