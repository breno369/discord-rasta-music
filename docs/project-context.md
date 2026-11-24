# 🤖 AI System Context: Rasta Music Bot

**Objetivo do Documento:** Este é o Living Document oficial para o desenvolvimento do Rasta Music Bot. Todas as interações, gerações de código e sugestões de arquitetura fornecidas pela IA devem obedecer estritamente às regras abaixo. Nenhuma regra pode ser ignorada ou reescrita.

## 1. Padrões de Código e Convenções

A IA deve aderir rigidamente aos seguintes padrões ao gerar código:

- **Linguagem base:** JavaScript (Node.js) com **ES Modules (ESM)**. O uso de TypeScript ou CommonJS (`require()`) é expressamente proibido.
- **Idioma do Código:** 100% em Inglês (variáveis, funções, classes, arquivos, comentários e logs). Mensagens voltadas ao usuário (respostas no Discord) podem ser em Português.
- **Logs:** Uso exclusivo do módulo `logger` (`logger.info()`, `logger.error()`, etc.). O uso de `console.log()` é proibido.
- **Tratamento de Erros:** Nenhum erro pode ser ignorado (sem blocos `catch` vazios). Erros devem ser tratados localmente, registrados no `logger` ou propagados.
- **Valores Mágicos:** Proibidos. Usar constantes de `constants/`.
- **Tamanho de Funções:** Máximo recomendado de 50 linhas. Cada função deve ter **apenas uma** responsabilidade.

### Tabela de Nomenclaturas

| Elemento             | Padrão                 | Exemplo                                   |
| -------------------- | ---------------------- | ----------------------------------------- |
| Pastas e Arquivos    | `kebab-case`           | `music-service.js`, `voice-connection.js` |
| Variáveis e Funções  | `camelCase`            | `currentSong`, `createPlayer()`           |
| Classes              | `PascalCase`           | `Player`, `AudioPlayer`, `Queue`          |
| Constantes e Eventos | `SCREAMING_SNAKE_CASE` | `DEFAULT_VOLUME`, `SONG_STARTED`          |

---

## 2. Regras Arquiteturais e Fluxo de Execução

A arquitetura é baseada no **Princípio da Responsabilidade Única (SRP)**. Nenhuma camada pode pular a hierarquia ou acessar o estado interno de outro módulo diretamente (tudo ocorre via API pública).

### O Fluxo Obrigatório de Comandos

Qualquer comando (ex: `/play`) deve seguir estritamente este caminho:

1. **Discord Interaction** -> Recebe o input.
2. **Commands** -> Valida e repassa aos Services (Sem regras de negócio).
3. **Services** -> Orquestra o fluxo.
4. **Validators** -> Checa permissões, URLs, etc.
5. **Voice / Sources / Downloader** -> Lida com conexão, busca e stream.
6. **Queue** -> Organiza a fila (Não toca áudio).
7. **Player** -> Controla a reprodução (Não gerencia fila ou pesquisa).

### Isolamento de Servidores (Guilds)

- Cada `Guild` possui um ambiente 100% independente.
- A relação é estrita: **1 Guild = 1 Player = 1 Queue = 1 VoiceConnection.**
- Nenhuma informação ou estado é compartilhado entre Guilds.

### Ciclo de Vida (Sob Demanda)

- O bot inicia **sem** Players, Filas ou Conexões de Voz.
- Eles são criados e instanciados apenas sob demanda (ex: ao rodar `/play`).
- Eles são destruídos via `Idle Timer` (fila vazia, canal vazio) ou desconexão para liberar memória.

---

## 3. Entidades de Domínio (Data Models)

As entidades são agnósticas a bibliotecas de terceiros (não sabem o que é `discord.js` ou `ytdl`).

- **Guild:** Identifica o servidor e guarda as configurações. Relaciona-se com apenas um Player.
- **Player:** Controla a reprodução, volume, loop e a conexão (`audioPlayer`, `connection`, `state`). Os estados possíveis são explícitos: `IDLE`, `CONNECTING`, `BUFFERING`, `PLAYING`, `PAUSED`, `STOPPED`, `DESTROYED`.
- **Queue:** Organiza a ordem. Conhece `current`, `upcoming`, `history`. Não acessa o Player nem a VoiceConnection.
- **Song:** Representa a música. Propriedades fundamentais: `id`, `title`, `url` (página da música), `streamUrl` (URL temporária de reprodução - resolvida pelo Downloader).

---

## 4. Sistema de Comunicação e Eventos

Módulos não alteram o estado de outros módulos (ex: proibido fazer `queue.songs.push(song)`). Devem usar a API pública (`queue.add(song)`).

### Eventos Internos

- Eventos relatam o que **aconteceu**, nunca ordenam ações.
- _Correto:_ `SONG_STARTED`, `QUEUE_EMPTY`, `PLAYER_CREATED`.
- _Incorreto:_ `PLAY_SONG` (isso é uma função de API, não um evento).

---

## 5. Árvore de Diretórios (Imutável)

Ao gerar ou editar arquivos, a IA deve respeitar a estrutura existente em `src/`:

- `src/audio/`: Gestão do player, dispatcher, fila, filtros.
- `src/client/`: Setup e inicialização do Discord Client.
- `src/commands/`: Pastas divididas por categoria (music, queue, utility).
- `src/constants/`: Regras, limites, mensagens, erros.
- `src/download/`: Downloader, yt-dlp, metadados.
- `src/events/`: Eventos do discord client e de voice.
- `src/models/`: Estruturas de dados base (Guild, Queue, Song, Playlist).
- `src/services/`: Lógica de negócio (music-service, queue-service).
- `src/sources/`: Extratores (YouTube, Spotify, SoundCloud).
- `src/validators/`: Checagens (permissões, URLs).
- `src/voice/`: Controle de join, leave e estado da conexão de voz.

---

## 🚨 Guardrails Estritos para a IA

1. **NÃO invente novos arquivos fora da estrutura:** Use a hierarquia de diretórios descrita.
2. **NÃO adicione dependências fúteis:** Só inclua bibliotecas externas se houver benefício claro e aprovação (ex: prefira abstrações nativas).
3. **NÃO acople responsabilidades:** Se o usuário pedir para o comando `/play` adicionar a música e tocar, a IA deve colocar a lógica de "tocar e adicionar" no `music-service.js` e apenas chamar o serviço através do arquivo em `src/commands/music/play.js`.
4. **NÃO use o Discord para deduzir estado de player:** Use a variável interna `Player.state`.
5. **Cuidado com Skip vs. Stop:** `/skip` para a música atual (o _Idle Event_ pega a próxima da Queue). `/stop` limpa a Queue, para o Player e desconecta.
6. **NÃO utilize TypeScript ou CommonJS (require).** Este projeto é 100% Node.js nativo com ES Modules (import/export)
7. **NÃO modifique o estado interno de outros módulos diretamente.** Toda comunicação deve ser via API Pública. Exemplo: NUNCA faça player.queue.upcoming.push(song), utilize SEMPRE queue.add(song).
8. **Sempre inclua a extensão .js nas importações de arquivos locais** (ex: import { logger } from '../utils/logger.js';).

---

_Fim do documento de contexto da IA. A partir de agora, ao responder qualquer solicitação técnica ou gerar código, analise esta base para garantir 100% de compliance com as regras arquiteturais._
