# Build context = root repo (lihat docker-compose.yml), supaya @sabda/contracts ikut tersalin.
FROM node:20-alpine
WORKDIR /app/services/gateway

# @sabda/contracts di-resolve lewat tsconfig "paths" (tsx), bukan dari npm.
COPY services/gateway/package.json ./
RUN node -e "const fs=require('fs');const p=JSON.parse(fs.readFileSync('package.json','utf8'));delete p.devDependencies['@sabda/contracts'];fs.writeFileSync('package.json',JSON.stringify(p,null,2))" \
 && npm install --no-audit --no-fund

COPY tsconfig.base.json /app/tsconfig.base.json
COPY packages/contracts/src /app/packages/contracts/src
COPY services/gateway/tsconfig.json ./
COPY services/gateway/src ./src

ENV PORT=4000
EXPOSE 4000
CMD ["npx","tsx","src/index.ts"]
