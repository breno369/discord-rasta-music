# 🎵 Rasta Music Bot

Bot de música para Discord escrito em **Node.js 22** e **ES Modules**, com reprodução
de YouTube, SoundCloud, Spotify e arquivos locais através de `yt-dlp` + FFmpeg.

- Uma sessão independente por servidor (**1 Guild = 1 Player = 1 Queue = 1 VoiceConnection**).
- Ciclo de vida sob demanda: sem Players ou conexões até o primeiro `/play`, com
  timeout por inatividade e limpeza automática quando o bot sai do servidor.
- Fila com loop, shuffle, mover, voltar, histórico e playlists salvas.
- Filtros de áudio (`bassboost`, `nightcore`, `vaporwave`, `8d`), persistência em JSON
  e cache de metadados/áudio.

## Arquitetura

O fluxo de comando nunca pula camadas:

```text
Interaction → Commands → Services → Validators → Sources/Downloader → Queue → Player
```

```text
src/
├── app.js                 # Bootstrap: eventos, comandos e login
├── config.js              # Variáveis de ambiente tipadas
├── audio/                 # Player, fila, filtros, volume, dispatcher
├── client/                # Discord Client, carregadores de comandos e eventos
├── commands/              # Slash commands por categoria (music, queue, admin, developer, utility)
├── constants/             # Textos, erros, limites, presets e códigos
├── download/              # yt-dlp, downloader, metadados e cache de áudio
├── events/                # Eventos do client, interação, guild e voz
├── models/                # Guild, Player, Queue, Song e Playlist
├── services/              # Regras de negócio (music, queue, playlist, history, stats)
├── sources/               # YouTube, SoundCloud, Spotify e arquivos locais
├── storage/               # Persistência JSON atômica por guild e cache persistente
├── utils/                 # Logger, FFmpeg, formatação e helpers
├── validators/            # Permissões, canais, URLs e parâmetros
└── voice/                 # Conexão, desconexão e estado da voz
```

Regras essenciais:

- Módulos se comunicam apenas pela API pública; nenhum acesso a estado interno.
- O `Player` não conhece Discord, histórico ou playlists: os efeitos colaterais são
  listeners de eventos de domínio (`SONG_STARTED`, `SONG_FINISHED`, `QUEUE_EMPTY`,
  `PLAYER_DESTROYED`).
- Logs passam exclusivamente pelo `logger` (pino).

## Requisitos

| Ferramenta | Versão                                         |
| ---------- | ---------------------------------------------- |
| Node.js    | `>= 22`                                        |
| pnpm       | `>= 10`                                        |
| FFmpeg     | instalado                                      |
| yt-dlp     | instalado                                      |
| Python 3   | necessário só para instalar o `yt-dlp` via pip |

## Configuração de ambiente

Copie o exemplo e preencha o token:

```bash
cp .env.example .env
```

| Variável              | Obrigatória | Descrição                                                                 |
| --------------------- | ----------- | ------------------------------------------------------------------------- |
| `DISCORD_TOKEN`       | sim         | Token do bot no Discord Developer Portal.                                 |
| `CLIENT_ID`           | recomendada | Application ID usado para registrar os slash commands.                    |
| `LOG_LEVEL`           | não         | Nível do logger (`debug`, `info`, `warn`, `error`).                       |
| `DATA_DIR`            | não         | Diretório de dados (padrão `./data`); no container é `/app/data`.         |
| `YT_DLP_PATH`         | não         | Caminho do yt-dlp (padrão `yt-dlp` no `PATH`).                            |
| `YT_DLP_COOKIES_FILE` | não         | Arquivo de cookies para conteúdos restritos.                              |
| `FFMPEG_PATH`         | não         | Caminho do FFmpeg (padrão `ffmpeg` no `PATH`).                            |
| `LOCAL_MUSIC_ENABLED` | não         | Habilita a fonte local (padrão `true`).                                   |
| `LOCAL_MUSIC_PATH`    | não         | Diretório de músicas locais (padrão `data/music`).                        |
| `TARGET_USER_IDS`     | não         | Lista de usuários extras com permissão administrativa (separada por `,`). |
| `TARGET_CHANNEL_IDS`  | não         | Lista de canais adicionais considerados (separada por `,`).               |
| `OWNER_ID`            | não         | Dono do bot.                                                              |
| `TIMEZONE`            | não         | Fuso usado nas exibições (`America/Sao_Paulo`).                           |

Nunca versione o `.env`: ele já está no `.gitignore` e no `.dockerignore`.

## Comandos

| Categoria        | Comandos                                                                                                    |
| ---------------- | ----------------------------------------------------------------------------------------------------------- |
| 🎶 Música        | `/play`, `/search`, `/pause`, `/resume`, `/skip`, `/stop`, `/loop`, `/volume`, `/filter`, `/join`, `/leave` |
| 📋 Fila          | `/queue`, `/remove`, `/clear`, `/shuffle`, `/move`, `/previous`, `/history`, `/playlist`                    |
| 🛠️ Desenvolvedor | `/stats`                                                                                                    |
| 🔒 Admin         | `/settings`                                                                                                 |
| 🧰 Utilidades    | `/ping`, `/help`                                                                                            |

Exemplos:

```text
/play query:never gonna give you up source:YouTube
/play query:https://open.spotify.com/track/...
/filter preset:bassboost
/move origem:3 destino:1
/previous
/playlist salvar nome:favoritas sobrescrever:false
/stats
```

Nenhum comando exige cargo de DJ: a permissão é validada por canal de voz — o usuário
precisa estar conectado ao mesmo canal do bot.

## Execução local

```bash
pnpm install
pnpm start        # execução normal (carrega o .env se existir)
pnpm dev          # execução com --watch
```

Qualidade de código:

```bash
pnpm test         # suíte de testes unitários (node --test)
pnpm check        # Prettier + ESLint
```

Os testes usam diretórios temporários (`os.tmpdir()`), nunca o `data/` real.

## Execução com Docker

A imagem inclui Node 22 slim, FFmpeg, Python 3 e yt-dlp. O cache, playlists e
histórico ficam no volume `/app/data`.

```bash
docker build -t rasta-music .

docker run --rm -it \
  --env-file .env \
  -e DATA_DIR=/app/data \
  -v "$PWD/data:/app/data" \
  --name rasta-music \
  rasta-music
```

Sem `-v`, o volume é anônimo e os dados persistidos apenas enquanto o container existir.
Para escutar áudio, não é necessário expor portas: o bot usa a gateway do Discord.

## Dados persistidos

```text
data/
├── cache/     # metadados com TTL e arquivos de áudio cacheados (LRU por tamanho)
├── history/   # histórico por servidor
├── playlists/ # playlists salvas por servidor
└── settings/  # volume padrão e timeout de inatividade por servidor
```

As escritas são atômicas (arquivo temporário + `rename`) e serializadas por arquivo.

## Solução de problemas

- **`DISCORD_TOKEN is required`** — o `.env` não foi carregado ou o token está vazio.
- **Sem áudio / erro do FFmpeg** — confirme `ffmpeg -version` e, se necessário,
  defina `FFMPEG_PATH`.
- **Falha ao resolver a música** — atualize o `yt-dlp` (`python3 -m pip install -U yt-dlp`).

## Licença

Projeto privado.
