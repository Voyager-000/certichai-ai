FROM node:20-slim
WORKDIR /app
RUN apt-get update && apt-get install -y chromium --no-install-recommends && rm -rf /var/lib/apt/lists/*
COPY package*.json ./
RUN npm ci --only=production
COPY . .
RUN npm run build 2>/dev/null || true
ENV CHROME_PATH=/usr/bin/chromium
EXPOSE 5000
CMD ["node", "dist/index.js"]
