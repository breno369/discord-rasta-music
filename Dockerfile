# Imagem base oficial do Node 22 (LTS) em variante slim.
FROM node:22-slim

# yt-dlp é publicado no PyPI; o ffmpeg e o python3 vêm dos repositórios Debian.
ENV DEBIAN_FRONTEND=noninteractive \
    PNPM_HOME=/pnpm \
    PATH=/pnpm:$PATH \
    DATA_DIR=/app/data \
    NODE_ENV=production

RUN apt-get update \
    && apt-get install -y --no-install-recommends \
      ca-certificates \
      ffmpeg \
      python3 \
      python3-pip \
    && rm -rf /var/lib/apt/lists/*

# `--break-system-packages` é exigido pelo Python gerenciado do Debian (PEP 668);
# o yt-dlp fica no PATH global para ser chamado pelo bot.
RUN python3 -m pip install --no-cache-dir --break-system-packages --upgrade yt-dlp \
    && yt-dlp --version \
    && ffmpeg -version

RUN corepack enable && corepack prepare pnpm@10 --activate

WORKDIR /app

# As dependências são copiadas antes do código para aproveitar o cache de camadas.
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --prod --frozen-lockfile

COPY src ./src
COPY .env.example ./
COPY .pino-prettyrc ./

# O usuário não-root roda o bot; `data/` guarda cache, playlists e histórico.
RUN mkdir -p /app/data /app/logs \
    && chown -R node:node /app

USER node

VOLUME ["/app/data"]
EXPOSE 3000

CMD ["node", "--env-file-if-exists=.env", "src/app.js"]
