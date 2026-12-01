# Changelog

Todas as alterações relevantes deste projeto serão documentadas neste arquivo.

O formato segue as recomendações do [Keep a Changelog](https://keepachangelog.com/pt-BR/).

## [Unreleased]

### Added

- Adicionado o comando `/skipto` para pular direto para uma posição da fila, descartando as próximas anteriores.
- Adicionado o comando `/removedups` para remover das próximas as músicas repetidas, comparadas pela URL e, na ausência dela, pelo `id`.
- Adicionado o comando `/replay` para reiniciar a música atual do começo.
- Adicionado o comando `/firstplay` para inserir uma música no topo da fila com `query` e `source`.
- Adicionado o comando `/nowplaying` com barra de progresso `elapsed/duration`, volume, repetição, filtro, velocidade e estado da reprodução.
- Adicionado o comando `/grab` para enviar a música atual por direct message, tratando DMs bloqueadas.
- Adicionados os comandos `/seek` (`mm:ss`, `hh:mm:ss` ou segundos), `/forward` e `/rewind` (segundos opcionais, padrão `10`).
- Adicionados os presets de áudio `karaoke`, `lofi`, `slowmode`, `chipmunk` e `earrape`, além de `speed` com velocidade entre `0.5x` e `2.0x`.
- Adicionada a opção numérica `velocidade` ao `/filter`, combinável com qualquer preset.
- Adicionada a busca por entrada do FFmpeg (`-ss` antes de `-i`) e o rastreamento da posição de reprodução em `Player.getPlaybackPositionMs()`.
- Adicionado o parser de tempo `parseSeekTime()` e o gerador de barra de progresso em `src/utils/time.js`.
- Adicionado o comando `/autoplay` para completar a fila com uma recomendação do YouTube (`<artista/título> mix`, sem repetir o histórico recente) quando a fila termina naturalmente.
- Adicionado o comando administrativo `/247` para manter o bot na call sem o timer de inatividade.
- Adicionado o comando `/sleeptimer` (`minutos` de `1` a `480`; `0` cancela) que encerra a reprodução no horário pedido.
- Adicionado o comando administrativo `/announce` (`ativo`) para ligar ou desligar o embed automático de "tocando agora".
- Adicionado o comando administrativo `/restrictchannels` (`adicionar`, `remover`, `listar`, `limpar`) para restringir os comandos de música e fila a canais de texto específicos.
- Adicionado o comando `/musicpanel` com os botões de pausar/retomar, pular, parar, repetir e embaralhar, atualizados via `interaction.update()`.
- Adicionadas as configurações por guild `twentyFourSeven`, `autoplay`, `announceNowPlaying` e `allowedTextChannelIds` em `src/storage/settings.js`.

### Changed

- O listener de fila vazia passa a distinguir o fim natural da fila de um `/stop`, para o autoplay não reabrir uma sessão encerrada por comando.
- Os botões do `/musicpanel` reutilizam as operações da sessão e só aceitam os cliques de quem abriu o painel.

### Changed

- Aplicado o filtro imediatamente na posição atual da faixa, sem voltar a música para o começo.
- Exibido o rótulo do filtro com o multiplicador de velocidade quando diferente de `1x`.
- Visibilizados `/skipto`, `/removedups`, `/replay`, `/firstplay`, `/nowplaying`, `/grab`, `/seek`, `/forward` e `/rewind` no `/help`.

### Fixed

- Corrigida a leitura de `velocidade` em `/filter`, usando `getNumber('velocidade')` em vez de `getInteger` (opção numérica / tipo `10` do Discord).
- Corrigido o `/autoplay` em `QUEUE_EMPTY`: a última faixa tocada é guardada na sessão (com fallback para o último item do histórico) e `buildRecommendationQuery(song)` retorna `null` sem lançar `TypeError` quando não há faixa de referência.
- Corrigido `/restrictchannels`: em `adicionar`, `canal` omitido usa `interaction.channel` (validando `isTextBased()`); em `listar`, lista vazia responde com mensagem efêmera informativa em vez de lançar `RESTRICTED_CHANNELS_EMPTY` no `logger.error`.
- Corrigido o fecho intencional do FFmpeg (`intentionalClose`/`destroyed`), eliminando `ERROR FFmpeg process failed (SIGKILL)` em `/seek`, `/forward`, `/rewind`, `/filter` e `/skipto`; `Player.getPlaybackPositionMs()` soma o tempo real decorrido do recurso atual (`playbackDuration`) ao `seekSeconds` base sem consumir o stream.

## [1.0.0] - 2026-12-01

### Added

- Criada a base inicial do projeto Node.js.
- Definido uso de ES Modules através de `"type": "module"`.
- Definido projeto como privado através de `"private": true`.
- Definidas versões mínimas suportadas:

  - Node.js `>=22.0.0`.
  - pnpm `>=10.0.0`.

- Criada configuração inicial de gerenciamento de dependências utilizando pnpm.

### Architecture

- Definida arquitetura modular do bot.
- Definido princípio de responsabilidade única (**Single Responsibility Principle**).
- Definido que cada módulo possui estado privado.
- Definido que comunicação entre módulos ocorre exclusivamente através da API pública de cada módulo.
- Definido que nenhuma camada pode ignorar o fluxo arquitetural.
- Definido que a estrutura de diretórios é imutável após o início do desenvolvimento.
- Definido que alterações estruturais devem ser decididas antes da implementação.

### Added — Development Environment

- Inicializado controle de versão com Git.
- Criado `.gitignore`.
- Configurados arquivos ignorados:

  - `node_modules`.
  - arquivos de ambiente.
  - logs.
  - arquivos temporários.
  - arquivos de build.
  - arquivos de cobertura.
  - arquivos específicos de IDE.

### Added — EditorConfig

- Criado `.editorconfig`.
- Definidos padrões globais:

  - Charset UTF-8.
  - Final de linha LF.
  - Inserção obrigatória de quebra de linha final.
  - Remoção de espaços extras no final das linhas.
  - Indentação utilizando espaços.
  - Indentação definida em 2 espaços.

### Added — ESLint

- Instalado ESLint.
- Configurado ESLint utilizando Flat Config.
- Adicionado suporte ao ambiente Node.js.
- Configurado suporte a ES Modules.
- Adicionadas regras de qualidade de código:

  - Proibição de variáveis não utilizadas.
  - Permissão para ignorar parâmetros prefixados com `_`.
  - Obrigatoriedade de igualdade estrita.
  - Proibição do uso de `var`.
  - Obrigatoriedade de utilização de `const` quando possível.
  - Obrigatoriedade de chaves em estruturas condicionais.
  - Controle de múltiplas linhas vazias.
  - Proibição de espaços no final das linhas.
  - Proibição de condições constantes acidentais.
  - Proibição de imports duplicados.
  - Obrigatoriedade de shorthand em objetos.
  - Obrigatoriedade de template strings quando aplicável.
  - Preferência por arrow functions em callbacks.
  - Proibição de código inalcançável.
  - Proibição de shadowing de variáveis.
  - Aviso para casos específicos de destructuring.

### Added — Logging Rules

- Definida proibição do uso direto de:

  - `console.log`.
  - `console.error`.
  - `console.warn`.
  - `console.info`.

- Definido que todos os logs deverão utilizar o módulo próprio de logging.

### Added — Prettier

- Instalado Prettier.

- Instalado `eslint-config-prettier`.

- Configurada integração entre ESLint e Prettier.

- Criado `.prettierignore`.

- Definidas regras de formatação:

  - Largura máxima de linha: 100 caracteres.
  - Indentação: 2 espaços.
  - Sem utilização de tabs.
  - Uso obrigatório de ponto e vírgula.
  - Uso de aspas simples.
  - Vírgulas finais habilitadas.
  - Espaçamento interno de objetos habilitado.
  - Parênteses obrigatórios em arrow functions.
  - Final de linha LF.

### Added — VS Code Configuration

- Criada configuração específica para VS Code.

- Adicionados arquivos:

  - `.vscode/settings.json`.
  - `.vscode/extensions.json`.

- Configurado:

  - Formatação ao salvar.
  - Correção automática pelo ESLint.
  - Validação de arquivos JavaScript.
  - Final de linha LF.
  - Inserção automática de quebra de linha final.
  - Remoção de espaços extras.

### Added — Project Scripts

Definidos scripts planejados para o `package.json`:

- `start`

  - Inicialização da aplicação.

- `dev`

  - Execução em modo desenvolvimento utilizando watcher nativo do Node.js.

- `lint`

  - Verificação de qualidade pelo ESLint.

- `lint:fix`

  - Correção automática pelo ESLint.

- `format`

  - Formatação utilizando Prettier.

- `format:check`

  - Verificação de formatação.

- `check`

  - Execução das validações principais do projeto.

### Added — Technical Decisions

- Definida abstração para a camada de obtenção de músicas.
- Definido que o restante do sistema não terá conhecimento da ferramenta utilizada para download ou reprodução.
- Definido fluxo:

```
Sistema
    ↓
Downloader Interface
    ↓
Implementação concreta
```

- Definido que a implementação do downloader poderá ser substituída futuramente sem alterar os demais módulos.

### Architecture — Boot Foundation

- Definida a sequência de inicialização: configuração, logger, cliente Discord, eventos, comandos e login.
- Definido carregamento dinâmico de eventos e comandos a partir de `src/events/` e `src/commands/` via API pública dos módulos.
- Definido registro de Slash Commands no evento `clientReady`, sem criar Players, Filas ou conexões de voz no boot.

### Added — Configuration and Logging

- Criado `src/config.js` com validação obrigatória de `DISCORD_TOKEN` e parsing seguro de variáveis numéricas opcionais.
- Criada a API pública `get()`, `has()` e `reload()` para acesso às configurações.
- Finalizado `src/utils/logger.js` com instância reutilizável do Pino integrada a `.pino-prettyrc`.
- Centralizadas constantes de configuração, mensagens de erro e comandos em `src/constants/`.

### Added — Discord Client and Commands

- Criado `src/client/discord-client.js` com `Client` e intents `Guilds`, `GuildVoiceStates` e `GuildMessages`.
- Implementados `src/client/event-loader.js` e `src/client/command-loader.js` para descoberta dinâmica de módulos.
- Adicionados eventos `clientReady` e `interactionCreate` com roteamento de interações para os comandos registrados.
- Adicionado comando `/ping` em `src/commands/utility/ping.js` para validar o fluxo end-to-end.

### Changed — Development Scripts

- Ajustado o script `dev` para executar `src/app.js` com `--watch`, substituindo `src/utils/logger.js`.

### Fixed — Boot Entry Point

- Corrigido `src/app.js` para iniciar a aplicação via `pnpm start` e `pnpm run dev`.
- Corrigida a configuração do Pino para utilizar `transport` com `pino-pretty`.
- Removidos os logs de demonstração e o child logger temporário de `src/utils/logger.js`.

### Architecture — Music Sessions

- Definido o isolamento por servidor com relacionamento de 1 Guild para 1 Player, 1 Queue e 1 conexão de voz.
- Definida a criação sob demanda de Players, Filas e conexões de voz, sem estado de música no boot.
- Definido o ciclo de vida do Player com estados explícitos, avanço automático no evento `Idle`, timer de inatividade e auto-leave.
- Definida a separação entre comandos, serviços, validadores, voice, sources, downloader, models, Queue e Player.

### Added — Domain Models and Validators

- Implementadas as entidades `Guild`, `Song` e `Queue` com APIs públicas e estado privado.
- Implementado o registro de sessões por guild em `src/models/guild.js`, com criação e destruição sob demanda.
- Implementados validadores de comando, URL, canal de voz e permissões do bot.
- Adicionada a classe `ValidationError` com códigos de erro reutilizáveis pelos serviços.

### Added — Audio and Voice

- Implementado `src/audio/player.js` com reprodução, pausa, retomada, skip, stop, volume, loop, shuffle e destruição.
- Implementados `src/audio/dispatcher.js`, `src/audio/connection.js`, `src/audio/queue.js` e `src/audio/volume.js` com responsabilidades isoladas.
- Implementada a conversão de streams com FFmpeg e aplicação de volume via filtro de áudio.
- Implementados `src/voice/join.js`, `src/voice/leave.js` e `src/voice/state.js` com conexão por `guildId`, timeout, reconexão e limpeza de estado.

### Added — Sources and Downloader

- Implementados os adaptadores de YouTube, SoundCloud, Spotify e URL direta de áudio em `src/sources/`.
- Implementada a resolução de metadados e streams via `yt-dlp` em `src/download/`.
- Adicionado cache temporário de streams com expiração e API de limpeza.
- Definido que URLs do Spotify ainda não são suportadas e são rejeitadas na validação.

### Added — Music Commands

- Adicionados os comandos `/play`, `/pause`, `/resume`, `/skip`, `/stop` e `/queue`.
- Implementado `src/services/music-service.js` com todo o fluxo de negócio e padronização de resultados.
- Implementado `src/services/queue-service.js` com operações de fila isoladas por servidor.
- Adicionado o evento `voiceStateUpdate` para encerrar sessões quando o canal de voz ficar vazio.
- Centralizada a formatação das respostas de música em `src/commands/music/response.js`.

### Added — Queue and Playback Controls

- Adicionados os comandos `/remove`, `/clear` e `/shuffle` para gerenciamento das próximas músicas da fila.
- Adicionados os comandos `/loop`, `/volume`, `/join` e `/leave` para controle de reprodução e voz.
- Implementada a remoção por posição 1-based em `src/services/queue-service.js` com validação de intervalo em `src/validators/command.js`.
- Implementada a limpeza exclusiva das próximas músicas em `src/models/queue.js`, preservando a faixa atual.
- Adicionados os modos de repetição `OFF`, `SONG` e `QUEUE` ao Player e à Queue.
- Implementado o controle de volume em tempo real com `inlineVolume` e `resource.volume.setVolumeLogarithmic`, mantendo o valor na sessão.
- Adicionada a criação de sessão sem reprodução via `/join` e o encerramento completo da sessão via `/leave`.
- Padronizadas as respostas de sucesso e erro dos novos comandos em `src/commands/music/response.js`.

### Added — Sources and Playlists

- Implementado o roteamento automático de fontes em `src/sources/index.js` para YouTube, SoundCloud, Spotify, arquivos locais e busca por texto.
- Implementada busca por texto no YouTube via `ytsearch5`, com validação sequencial dos candidatos até encontrar o primeiro vídeo acessível, retornando `Song` com `streamUrl` nulo.
- Implementadas playlists públicas do YouTube e SoundCloud via `--flat-playlist`, com limite configurável em `MAX_PLAYLIST_ITEMS`.
- Implementada a resolução de metadados do Spotify pela página pública de embed, preservando título, autor e thumbnail originais e resolvendo a reprodução pelo YouTube.
- Implementado suporte a arquivos locais com validação de extensão de áudio, existência do arquivo e confinamento ao diretório configurado.
- Adicionado enfileiramento em lote de playlists no `music-service` com respeito ao limite `MAX_QUEUE_SIZE`.
- Adicionadas as variáveis `LOCAL_MUSIC_ENABLED` e `LOCAL_MUSIC_PATH` à configuração.
- Padronizadas as respostas de playlist com o nome da coleção e a quantidade de faixas enfileiradas.

### Changed — Source Routing

- Simplificada a validação de entrada do `/play` para delegar a seleção de fonte ao roteador de sources.
- Atualizado o comando `/play` para aceitar playlists, álbuns e sets além de faixas individuais.
- Adicionada validação sequencial dos candidatos do YouTube, ignorando vídeos com restrição de idade ou bloqueados.
- Adicionado fallback automático para o SoundCloud quando a resolução de uma faixa do Spotify falha no YouTube.

### Changed — yt-dlp Authentication

- Adicionada a variável opcional `YT_DLP_COOKIES_FILE` à configuração; quando o arquivo informado existe, os argumentos base do `yt-dlp` passam a incluir `--cookies <caminho>`.

### Added — Search Experience

- Adicionado o comando `/search` com `query` obrigatória e `source` opcional (`YouTube` ou `SoundCloud`), retornando os 5 primeiros resultados de `ytsearch5`/`scsearch5` em um embed numerado.
- Adicionado `StringSelectMenuBuilder` em `ActionRowBuilder` ao `/search`, com seleção restrita ao autor do comando, expiração de 60 segundos e menu desativado após a escolha.
- A faixa escolhida no `/search` é enfileirada e iniciada pelo mesmo fluxo de validação de voz e reprodução do `/play` (`musicService.playSong()`).
- Adicionada a opção `source` ao `/play` (`Automático`, `YouTube`, `SoundCloud`, `Spotify`, `Local`), que força a plataforma apenas para termos de busca; URLs coladas mantêm a fonte original.
- Adicionados `searchMany()` aos sources do YouTube e SoundCloud e `searchMany`/`resolveSearchSource` ao roteador de fontes.

### Fixed — Search and Spotify Playback

- Corrigido o payload do `/search` e do menu de confirmação: `label`, `description` e `value` são truncados em 100 caracteres e nunca ficam vazios, evitando rejeição do Discord por 40005.
- Adicionado `formatText()` em `src/utils/format.js` como ponto único de segurança para textos enviados em componentes e campos de embed.
- Corrigido o embed de resultados do Spotify, que exibia `Título desconhecido`/"Desconhecido" por ler `title`/`author` na raiz do resultado em vez da faixa; campos de embed também passaram a respeitar o limite de 1024 caracteres.
- Adicionado fallback para o endpoint oficial `https://open.spotify.com/oembed` quando o parse de `__NEXT_DATA__` da página de embed falha ou muda de estrutura; título, capa e duração de `music:duration` são lidos das meta tags e o artista é sincronizado pelo vídeo do YouTube.
- Adicionada ordem dos resultados do YouTube pela página oficial de buscas, já que o `ytsearch5` com `--flat-playlist` devolvia vídeos fora da ordem exibida (o primeiro resultado oficial não era o primeiro candidato).
- Normalizadas as URLs de vídeo do YouTube para `https://www.youtube.com/watch?v=<id>` ao buscar, carregar metadados e resolver playlists.
- Adicionado `fallbackUrls` à `Song` e retentativa no Downloader: se o vídeo preferido falhar no `yt-dlp` (restrição de idade, vídeo indisponível), o stream passa para o próximo candidato do YouTube antes de desistir do Spotify para o SoundCloud.
- Corrigido o menu do `/search` para exibir os 5 resultados com seus títulos reais e abrir a confirmação de vídeo, permitindo trocar o vídeo antes de adicionar à fila.
- Isoladas falhas da busca e da seleção com `logger.error` em `search.js`, `search-select.js` e `interaction-create.js`, mantendo respostas efêmeras curtas para menus e botões.

### Fixed — Streaming and Search Interaction

- Ajustado o pipeline de streaming `yt-dlp` → FFmpeg para formatos progressivos compatíveis com `pipe:0`, com `--no-part --hls-use-mpegts`, preservando 100% dos bytes desde o byte 0 durante a detecção de saúde do candidato em `downloader.resolve()`.
- Adicionados `-analyzeduration 10000000 -probesize 10000000` antes de `-i pipe:0` no FFmpeg e registrados logs de falha com argumentos executados e prévia hex dos primeiros 32 bytes do input.
- Aumentado o limite de stdout JSON do `yt-dlp` para 16 MB (`YT_DLP_JSON_MAX_BUFFER_BYTES`), evitando falhas em metadados extensos.
- Corrigido o fluxo de componentes do `/search` para diferir atualizações antes de operações assíncronas, responder por `editReply()`/`followUp()` e evitar payloads vazios em falhas/expiração (`components: []` com conteúdo de fallback).
- Removidas as escolhas `Spotify` e `Local` da opção `source` do `/play` para buscas textuais, mantendo `Automático`, `YouTube` e `SoundCloud`; URLs do Spotify coladas continuam com detecção automática.
- Alterado o `/search` para enfileirar diretamente resultados do YouTube, atualizando a mensagem efêmera com confirmação sem a etapa redundante de escolha de versão.

### Added — Persistence, History, Playlists and Settings

- Implementada a entidade `Playlist` e a camada de persistência JSON assíncrona em `data/` com escrita atômica, isolamento por `guildId` e módulos dedicados para histórico, playlists, configurações e cache.
- Implementados os serviços de histórico e playlists, com registro automático da faixa iniciada no player e operações de criação, listagem, renomeação, remoção, adição/remoção de músicas e carregamento em lote na fila.
- Adicionados os comandos `/history` (`ver`, `limpar`), `/playlist` (`criar`, `deletar`, `renomear`, `adicionar`, `remover`, `listar`, `ver`, `tocar`) e `/settings` (`ver`, `volume`, `idle`), com respostas efêmeras e validação administrativa para alterações de configuração.
- Persistidas configurações por guild (`defaultVolume`, `idleTimeoutMs`) e aplicadas automaticamente na criação do `Player`.

### Added — Help Command

- Criado o comando `/help` com listagem dinâmica dos comandos ativos, agrupada por categoria e com detalhes de subcomandos e opções.
- Adicionada a opção `comando` ao `/help` para consultar a descrição, a categoria e o uso de um comando específico em resposta efêmera.

### Added — Interaction Logging

- Adicionados logs `logger.info` para comandos slash recebidos, incluindo comando, subcomando, opções serializadas, guild, canal e usuário.
- Adicionados logs `logger.info` para componentes de busca (`StringSelectMenu`/botão), incluindo tipo, `customId`, valores, guild, canal e usuário.
- Enriquecidos logs `logger.error` de roteamento de comandos e seleção do `/search` com contexto de interação (`command`/`options`/`customId`/`values`/`guildId`/`userId`).

### Fixed — Administrative Permissions

- Ampliada a validação administrativa do `/settings` para aceitar o dono da guild e membros com `Administrator` ou `ManageGuild`, com fallback de permissões do membro.
- Ajustado o tratamento de `ValidationError` no `/settings` e no roteador de interações para responder em português com `logger.warn`, sem registrar falha fatal.

### Added — Player Domain Events and Guild Cleanup

- Definidos os eventos de domínio do `Player` em `PLAYER_EVENTS` (`SONG_STARTED`, `SONG_FINISHED`, `QUEUE_EMPTY`, `PLAYER_DESTROYED`), com `src/audio/player.js` estendendo `EventEmitter`.
- Emitido `SONG_STARTED` ao entrar em `PLAYING` com a `Song` atual, `SONG_FINISHED` ao concluir, pular ou interromper a faixa, `QUEUE_EMPTY` quando a fila esvazia sem próximas músicas e `PLAYER_DESTROYED` ao destruir a sessão.
- Desacopladas as reações de `src/services/music-service.js` em listeners: registro no histórico via `history-service`, embed discreto `Tocando agora` no último canal de texto da sessão e limpeza do estado da guild em `PLAYER_DESTROYED`.
- Armazenado o último canal de texto da sessão (`textChannelId`) no estado da guild (`src/models/guild.js`) e atualizado a cada interação que reaproveita o player.
- Criado `src/events/guild/guild-delete.js` (`Events.GuildDelete`) chamando `musicService.destroySession(guildId)` para destruir o `Player`, desconectar da call e remover a guild da memória com `logger.info`.
- Documentado o carregamento automático das subpastas de `src/events/` pelo `event-loader` e adicionado o arquivo de origem ao log de registro de eventos.

### Fixed — Player Event Lifecycle and Process Cleanup

- Adicionado `playedAt` ao histórico (`historyService.add`), usando o `startedAt` do `SONG_STARTED` como data de reprodução.
- Silenciadas falhas de envio do embed `Tocando agora` (permissão, canal removido) com `logger.warn`, sem interromper a reprodução, e anúncio limitado a uma vez por sessão.
- Evitada a emissão duplicada de `QUEUE_EMPTY` para o mesmo esvaziamento e garantido que `PLAYER_DESTROYED` seja emitido uma única vez.
- Corrigido o vazamento do processo FFmpeg ao destruir o recurso: o processo filho agora é encerrado com `FFMPEG_TERMINATION_SIGNAL` (`SIGKILL`), já que um FFmpeg bloqueado em `pipe:0` ignora `SIGTERM`.
- Movido o encerramento do processo `yt-dlp` para antes do registro do handler `close` do stream, garantindo que o fechamento do consumidor encerre o processo.

### Added — Playlists from the Queue

- Adicionado o subcomando `/playlist salvar` (`nome` obrigatório e `sobrescrever` opcional) que grava a música atual e as próximas da fila em uma playlist, com resposta em embed efêmero mostrando o total de faixas.
- Implementado `saveFromQueue()` em `src/services/playlist-service.js`: sem `sobrescrever` as faixas são anexadas à playlist existente (respeitando `MAX_PLAYLIST_SONGS`), com `sobrescrever` o conteúdo é substituído, e uma playlist inexistente é criada.
- Rejeitada a operação com `EMPTY_QUEUE` quando não há faixas na sessão, sem exigir que o usuário esteja no canal de voz.

### Added — Metadata and Audio Cache

- Criado o cache persistente de metadados e buscas em `data/cache/` (`src/storage/cache.js`) com TTL (`METADATA_CACHE_TTL_MS`), arquivo por chave nomeado por hash e escritas atômicas, reutilizando o resultado do `yt-dlp` antes de acioná-lo novamente.
- Adicionado cache opcional de arquivos de áudio locais em `data/cache/audio/` com TTL e limpeza LRU pelo tamanho máximo (`AUDIO_CACHE_TTL_MS`, `AUDIO_CACHE_MAX_BYTES`), servindo a cópia nas reproduções seguintes.
- Ignoradas fontes locais no cache de metadados (o arquivo muda no disco) e mantido o comportamento de falha segura: erros de cache são registrados no logger e nunca impedem a reprodução.

### Added — Audio Filters

- Definidos os presets FFmpeg em `src/audio/filters.js` (`off`, `bassboost`, `nightcore`, `vaporwave`, `8d`) e composta a cadeia `-af` com o filtro de volume em `src/utils/ffmpeg.js`.
- Adicionado `setFilter()`/`getFilter()` ao `Player`: a faixa em reprodução é reiniciada para aplicar o novo preset e as próximas já tocam com ele.
- Criado o comando `/filter` com as escolhas dos presets e resposta efêmera confirmando o filtro ativo.

### Added — Queue Extras and Diagnostics

- Adicionado `/move` (`origem` e `destino` base-1) com validação das duas posições contra as próximas músicas.
- Adicionado `/previous`, que recoloca a última faixa do histórico da sessão na posição atual e a reproduz, mantendo a faixa interrompida no topo das próximas; sem histórico responde com `PREVIOUS_SONG_UNAVAILABLE`.
- Adicionado `/stats` (categoria `developer`), com embed efêmero de uptime, memória RSS/heap, guilds conectadas, players ativos e versões detectadas de `node`, `yt-dlp` e `ffmpeg`.

### Added — Tests, Container and Documentation

- Configurado `pnpm test` (`node --test`) com suíte em `tests/` cobrindo `Queue` (loop `OFF`/`SONG`/`QUEUE`, shuffle, move, previous), estados e transições do `Player`, filtros de áudio, cache de metadados/áudio e persistência (`database`, `playlists`, `settings`) em diretórios temporários.
- Criado `Dockerfile` (Node 22 slim + FFmpeg + Python 3 + yt-dlp, usuário não-root e volume `/app/data`) e `.dockerignore`.
- Adicionada a variável `DATA_DIR` para apontar o diretório de dados, incluindo o `.env.example`.
- Preenchido o `README.md` com arquitetura, variáveis de ambiente, comandos, execução local/Docker, dados persistidos e solução de problemas.

### Fixed — Queue History and Playback Restarts

- Corrigido `Queue.remove()` para comparar a faixa pela identidade: antes uma faixa com o mesmo `id` da atual podia ser removida por engano.
- Corrigido `Queue.clear()` para substituir o histórico em vez de esvaziar a referência compartilhada.
- Separado o histórico da sessão da seleção automática: o Player registra cada faixa iniciada com `Queue.remember()`, fazendo `/previous` voltar para a faixa anterior mesmo com loop de fila ou de música.
- Corrigido o anúncio de `QUEUE_EMPTY` quando a faixa que esvaziava a fila era a última a iniciar.
- Corrigido o cancelamento de um avanço em andamento quando o Player reiniciava a faixa (filtro ou `/previous`), evitando consumir uma segunda música.
- Corrigido o encerramento do FFmpeg do cache de áudio: erros do `createReadStream` da origem agora são propagados para o destino, sem derrubar o processo quando o arquivo não existe.

### Changed — Play Feedback

- Substituída a resposta textual de `PLAY_ADDED` por um embed com título completo, autor/canal, duração formatada, fonte (`YouTube`, `SoundCloud`, `Spotify`, `Local`) e thumbnail.
- Ignoradas thumbnails e URLs que não sejam `http(s)` no embed, cobrindo arquivos locais com caminhos de disco.
- Centralizados `SEARCH_RESULTS_LIMIT`, `SEARCH_MENU_TIMEOUT_MS`, `SEARCH_MENU_ID_PREFIX` e os textos do menu/embed de busca em `src/constants/`.

### Changed — Configuration and Command Loading

- Adicionadas as variáveis opcionais `YT_DLP_PATH` e `FFMPEG_PATH` à configuração.
- Ajustado `src/client/command-loader.js` para ignorar módulos auxiliares que não exportam comandos Slash.

### Fixed — Discord Interactions

- Corrigido o timeout do comando `/play` com `deferReply()` antes da busca e da resolução de streams.
- Corrigido o envio de mensagens vazias em `replyWithResult()` com fallback de texto padrão.
- Ajustadas as respostas de interações adiadas para utilizar `editReply()` quando aplicável.
- Corrigida a resposta de falha em `src/events/interaction/interaction-create.js` para tratar interações adiadas, respondidas e tokens expirados.
- Substituído `ephemeral: true` por `flags: MessageFlags.Ephemeral` nas respostas de interação.

### Fixed — Music Error Reporting

- Corrigido `toFailure()` em `src/services/music-service.js` para registrar sempre o erro real com `logger.error`, incluindo a cadeia de `cause`.
- Adicionado o detalhe da causa às respostas efêmeras de falha, formatado em `src/commands/music/response.js` com limite de tamanho.
- Ajustado `src/download/yt-dlp.js` para não tratar avisos no `stderr` como falha quando o código de saída é `0`.
- Adicionado `await` às chamadas do music service nos comandos de música, garantindo a conclusão da operação antes da resposta.

### Changed — yt-dlp and Voice Dependencies

- Adicionado `--no-warnings` aos argumentos base do `yt-dlp` e migrada a execução para `spawn`, com verificação explícita do código de saída.
- Adicionados timeout e limite de tamanho de saída ao wrapper do `yt-dlp`, com mensagens de erro específicas.
- Adicionada a dependência `@discordjs/opus` e aprovado seu script de build em `pnpm-workspace.yaml` para suporte a codificação Opus no `@discordjs/voice`.

### Fixed — Music Session Lifecycle

- Corrigido o auto-leave em `src/events/voice/voice-state.js` para ignorar atualizações do próprio bot mesmo quando `newState.member` não está em cache.
- Ajustada a detecção de canal vazio para usar `guild.voiceStates.cache`, evitando o uso indevido de `channel.members`.
- Registrado `logger.error` nas falhas de reconexão de voz e encapsulado o handler de `voiceStateUpdate` com log de erro.
- Corrigida a ordem de limpeza em `src/voice/state.js` para preservar a conexão até a sessão ser encerrada, evitando estado órfão.
- Ajustado `music-service.disconnect()` para registrar falhas de destruição e sempre remover a sessão da guild.
- Corrigida a transição do Player para `PLAYING` após o início real da reprodução.

### Changed — FFmpeg Diagnostics

- Capturado o `stderr` do FFmpeg com log em nível `error` e propagação da falha para o stream de áudio.
- Confirmados os argumentos de reconexão HTTP (`-reconnect`, `-reconnect_streamed`, `-reconnect_delay_max`) antes de `-i` e a assinatura do player antes de `play()`.

### Changed — Audio Stream Pipeline

- Definido `FFMPEG_PATH=/usr/bin/ffmpeg` no ambiente local para usar a versão funcional do FFmpeg.
- Substituídas as URLs temporárias do `googlevideo.com` por um pipe direto da saída do `yt-dlp` para o FFmpeg em YouTube e SoundCloud.
- Mantidas URLs HTTP diretas apenas para fontes `local`.
- Adicionado suporte a entrada `pipe:0` no wrapper do FFmpeg, sem os argumentos de reconexão HTTP nesse modo, com tratamento de `EPIPE`, sinais de encerramento e limpeza dos processos filhos.
- Adicionado ao wrapper de streaming do `yt-dlp` limite de `stderr`, timeout até o primeiro chunk, verificação do código de saída e encerramento do processo quando o consumidor fecha o stream.
- Validado o fluxo ponta a ponta com `https://www.youtube.com/watch?v=uaEEMeuujTs`, confirmando chunks `ogg/opus` no `PassThrough` sem `403 Forbidden`.

### Fixed — Player Subscription and Stop

- Armazenada a `PlayerSubscription` retornada por `connection.subscribe(player)` no Player da guild.
- Corrigido `/stop` para chamar `subscription.unsubscribe()` em vez do inexistente `connection.unsubscribe()`.
- Tornada a limpeza do Player atômica com `try/finally`, parada forçada do áudio, destruição do stream atual, limpeza da fila e reset de estado mesmo com falha na camada de voz.
- Garantido que o `music-service.stop()` sempre encerre a sessão da guild, mesmo quando a parada do Player falhar.
- Adicionado o código `PLAYBACK_FAILED` como fallback para erros internos de reprodução sem código conhecido, evitando respostas incorretas de `SOURCE_FAILED`.
- Validado o fluxo `/play` → `PLAYING` → `/stop` → novo `/play`, com a segunda música iniciando normalmente.

### Fixed — Stability and Concurrency

- Serializadas as operações de `/play` por guild em `src/services/music-service.js`, impedindo a criação concorrente de Players e a sobreposição de reproduções.
- Centralizado o avanço da fila em `src/audio/player.js` com tokens de geração, cancelamento de resoluções obsoletas e descarte seguro do stream quando a faixa é interrompida.
- Garantida a destruição do `AudioResource` e o encerramento em cascata dos processos `ffmpeg` e `yt-dlp` em falhas, `skip` e `stop`.
- Adicionado avanço automático para a próxima faixa em falhas consecutivas, com limite de tentativas antes da limpeza da fila.
- Cancelado o `Idle Timer` no início de `/play` e `/resume` e rearmado quando a operação falha antes de iniciar a reprodução.
- Impedido o acúmulo de listeners de conexão de voz e adicionada limpeza da sessão no estado `Destroyed`.
- Tratado o deslocamento e a remoção do bot do canal de voz por moderadores, atualizando o canal armazenado ou encerrando a sessão.
- Adicionado tratamento de erros do `client`, de rejeições não tratadas e de exceções não capturadas em `src/app.js` e `src/client/discord-client.js`.
- Adicionado listener de erro no `stdout` do FFmpeg e propagação de falhas do stream de entrada.

---

## [0.1.0] - Em desenvolvimento

### Status

Preparação do ambiente concluída.

Concluído:

- Estrutura inicial do projeto.
- Configuração do ambiente.
- Padronização de código.
- Configuração de qualidade.
- Configuração de formatação.
- Configuração da IDE.
- Definições arquiteturais iniciais.

Próximo marco:

- Implementação da infraestrutura base da aplicação.
- Desenvolvimento do módulo `config.js`.
