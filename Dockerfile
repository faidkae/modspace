FROM node:20-slim
WORKDIR /app
COPY package.json ./
COPY server.js ./
COPY public ./public
ENV NODE_ENV=production
ENV PORT=7860
ENV HOST=0.0.0.0
EXPOSE 7860
CMD ["node", "server.js"]
