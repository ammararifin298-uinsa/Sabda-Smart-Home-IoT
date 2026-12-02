# Build context = root repo (lihat docker-compose.yml), supaya @sabda/contracts ikut tersalin.
FROM node:20-alpine
WORKDIR /app/services/relay-command-service

# @sabda/contracts di-resolve lewat tsconfig "paths" (tsx), bukan dari npm.
COPY services/relay-command-service/package.json ./
RUN node -e "const fs=require('fs');const p=JSON.parse(fs.readFileSync('package.json','utf8'));delete p.devDependencies['@sabda/contracts'];fs.writeFileSync('package.json',JSON.stringify(p,null,2))" \
 && npm install --no-audit --no-fund

COPY tsconfig.base.json /app/tsconfig.base.json
COPY packages/contracts/src /app/packages/contracts/src
COPY services/relay-command-service/tsconfig.json ./
COPY services/relay-command-service/src ./src

ENV PORT=4002
EXPOSE 4002
CMD ["npx","tsx","src/index.ts"]
