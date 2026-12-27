FROM mcr.microsoft.com/playwright:v1.56.1-noble

WORKDIR /workspace/tests/e2e
COPY tests/e2e/package.json tests/e2e/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY tests/e2e ./

CMD ["npm", "test"]
