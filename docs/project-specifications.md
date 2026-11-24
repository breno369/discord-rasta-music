# Music Bot - Arquitetura e Ciclo de Vida

Este documento descreve como o bot funciona internamente. Antes de qualquer implementação, toda a arquitetura e o fluxo de execução devem estar definidos e permanecer inalterados durante o desenvolvimento.

---

# Inicialização

Ao iniciar, o bot deve executar exatamente a seguinte sequência:

```
.env
    │
    ▼
config.js
    │
    ▼
Logger
    │
    ▼
Discord Client
    │
    ▼
Carregar Events
    │
    ▼
Carregar Commands
    │
    ▼
Login no Discord
    │
    ▼
Bot Online
```

Nesta etapa **não** devem existir:

- Players
- Filas
- Conexões de voz

Tudo será criado sob demanda.

---

# Guild

Cada servidor possui um ambiente completamente independente.

```
Guild A
├── Player
├── Queue
└── Voice Connection

Guild B
├── Player
├── Queue
└── Voice Connection

Guild C
├── Player
├── Queue
└── Voice Connection
```

Nenhuma informação deve ser compartilhada entre servidores.

Cada Guild possui:

- um Player
- uma Queue
- uma VoiceConnection
- configurações próprias

---

# Ciclo de Vida do Player

O Player não existe quando o bot inicia.

Ele é criado apenas quando necessário.

```
/play

↓

Existe Player?

↓

Não

↓

Criar Player

↓

Entrar no canal

↓

Começar reprodução
```

O Player permanece ativo enquanto existir atividade.

Ele pode ser destruído quando:

- fila permanecer vazia por determinado tempo;
- bot for desconectado do canal;
- bot for removido do servidor;
- ocorrer erro fatal.

---

# Estrutura do Player

Cada Player representa um servidor.

Ele deve possuir internamente:

- Guild
- VoiceConnection
- AudioPlayer
- Queue
- Música atual
- Volume
- Loop
- Shuffle
- Estado
- Idle Timer

O Player é responsável apenas pela reprodução.

---

# Song

Toda música deve ser representada por um objeto.

Exemplo:

```text
Song
├── id
├── title
├── author
├── duration
├── url
├── streamUrl
├── thumbnail
├── source
├── requestedBy
└── addedAt
```

Importante:

**url**

Página da música.

**streamUrl**

Endereço temporário utilizado para reprodução.

São informações diferentes.

---

# Queue

A Queue é responsável apenas pela organização.

Ela não toca músicas.

Ela conhece apenas:

```
Atual

Próximas

Histórico (opcional)
```

Exemplo:

```
Atual
└── Queen

Próximas
├── AC/DC
├── Metallica
└── Linkin Park
```

---

# Voice Connection

Responsável apenas pela conexão de voz.

Funções:

- conectar
- reconectar
- desconectar

Nada relacionado à fila deve existir aqui.

---

# Audio Player

O AudioPlayer é responsável exclusivamente pela reprodução.

Ele não sabe:

- YouTube
- Spotify
- Playlists
- Queue

Ele recebe apenas um stream de áudio.

```
Readable Stream

↓

AudioPlayer.play()
```

---

# Source

O Source identifica qual música o usuário deseja reproduzir.

Entrada:

```
Queen Bohemian Rhapsody
```

Saída:

```
Título

Autor

URL

Thumbnail

Duração

ID

Plataforma
```

Nenhum download acontece nesta etapa.

---

# Downloader

Após existir uma Song, o Downloader obtém o áudio.

Entrada:

```
Song
```

Saída:

```
Readable Stream
```

ou

```
streamUrl
```

Dependendo da implementação utilizada.

---

# Fluxo do comando /play

Todo comando `/play` deve seguir exatamente esta sequência.

```
Command

↓

Music Service

↓

Validators

↓

Voice

↓

Source

↓

Downloader

↓

Criar Song

↓

Adicionar na Queue

↓

Player.play()
```

Cada etapa possui apenas uma responsabilidade.

---

# Início da Reprodução

Quando chega a vez da música:

```
Queue

↓

Current Song

↓

Downloader

↓

FFmpeg

↓

Audio Resource

↓

AudioPlayer.play()
```

Neste momento:

- Current recebe a música.
- Ela deixa de fazer parte da lista de próximas.

---

# Quando uma música termina

Ao finalizar a reprodução:

```
AudioPlayer

↓

Idle Event

↓

Queue

↓

Existe próxima música?
```

Se existir:

```
Próxima música

↓

Player.play()
```

Caso contrário:

```
Fila vazia

↓

Idle Timer
```

---

# Loop

## Sem Loop

```
Música termina

↓

Próxima música
```

## Loop Song

```
Música termina

↓

Mesma música novamente
```

## Loop Queue

```
Música termina

↓

Vai para o final da fila

↓

Próxima música
```

---

# Idle Timer

Quando não existir mais nenhuma música:

```
Queue vazia

↓

Iniciar Timer
```

Exemplo:

```
5 minutos

↓

Desconectar

↓

Destroy Player
```

Isso evita permanecer em canais vazios.

---

# Estados do Player

O estado do Player deve ser explícito.

Estados recomendados:

```
IDLE

CONNECTING

BUFFERING

PLAYING

PAUSED

STOPPED

DESTROYED
```

Nunca deduzir estado apenas observando o Discord.

---

# Buffering

Existe diferença entre:

```
BUFFERING
```

e

```
PLAYING
```

Durante BUFFERING podem ocorrer:

- download;
- criação do stream;
- inicialização do FFmpeg;
- preparação do AudioResource.

Somente após isso o estado muda para PLAYING.

---

# Skip

O comando `/skip` não escolhe a próxima música.

Ele apenas interrompe a reprodução atual.

```
AudioPlayer.stop()

↓

Idle Event

↓

Queue escolhe próxima

↓

Player.play()
```

Toda lógica de avanço pertence à Queue.

---

# Pause

```
AudioPlayer.pause()

↓

Estado = PAUSED
```

A música continua sendo a atual.

A fila permanece inalterada.

---

# Resume

```
AudioPlayer.unpause()

↓

Estado = PLAYING
```

---

# Stop

Stop é diferente de Skip.

Fluxo:

```
Limpar Queue

↓

Parar Player

↓

Idle

↓

Desconectar
```

---

# Disconnect

Ao desconectar:

```
Destroy Player

↓

Destroy VoiceConnection

↓

Limpar Queue

↓

Liberar memória
```

Nenhuma referência ao servidor deve permanecer ativa.

---

# Ordem das Responsabilidades

```
Discord

↓

Commands

↓

Services

↓

Validators

↓

Voice

↓

Sources

↓

Downloader

↓

Models

↓

Queue

↓

Player

↓

@discordjs/voice

↓

Canal de Voz
```

Cada camada possui uma única responsabilidade.

Nenhuma camada deve acessar diretamente outra ignorando o fluxo estabelecido.

---

# Princípios da Arquitetura

- Cada Guild é independente.
- Cada Guild possui apenas um Player.
- O Player nasce sob demanda.
- A Queue nunca reproduz áudio.
- O AudioPlayer nunca gerencia filas.
- Commands não possuem regras de negócio.
- Services coordenam todo o fluxo.
- Sources apenas localizam músicas.
- Downloader apenas obtém o áudio.
- Models representam dados.
- Cada módulo possui uma única responsabilidade (Single Responsibility).
- A estrutura do projeto não deve ser modificada após o início do desenvolvimento.
- Todo estado é privado ao módulo que o gerencia.
- Toda comunicação ocorre pela API pública.
- Nenhuma camada pode ignorar o fluxo arquitetural.

# estrutura do projeto

```
discord-rasta-music/
├── bin/
├── data/
│   ├── cache/
│   ├── history/
│   ├── playlists/
│   └── settings/
├── dev-only/
├── docs/
│   └── project-specifications.md <-- você está aqui
├── logs/
├── node_modules/
├── src/
│   ├── app.js
│   ├── audio/
│   │   ├── connection.js
│   │   ├── dispatcher.js
│   │   ├── filters.js
│   │   ├── player.js
│   │   ├── queue.js
│   │   └── volume.js
│   ├── client/
│   │   ├── command-loader.js
│   │   ├── discord-client.js
│   │   └── event-loader.js
│   ├── commands/
│   │   ├── admin/
│   │   ├── developer/
│   │   ├── music/
│   │   ├── queue/
│   │   └── utility/
│   ├── config.js
│   ├── constants/
│   │   ├── commands.js
│   │   ├── errors.js
│   │   └── permissions.js
│   ├── download/
│   │   ├── cache.js
│   │   ├── downloader.js
│   │   ├── metadata.js
│   │   └── yt-dlp.js
│   ├── events/
│   │   ├── client/
│   │   ├── guild/
│   │   ├── interaction/
│   │   └── voice/
│   ├── models/
│   │   ├── guild.js
│   │   ├── playlist.js
│   │   ├── queue.js
│   │   └── song.js
│   ├── services/
│   │   ├── history-service.js
│   │   ├── music-service.js
│   │   ├── playlist-service.js
│   │   └── queue-service.js
│   ├── sources/
│   │   ├── index.js
│   │   ├── local.js
│   │   ├── soundcloud.js
│   │   ├── spotify.js
│   │   └── youtube.js
│   ├── storage/
│   │   ├── cache.js
│   │   ├── database.js
│   │   ├── playlists.js
│   │   └── settings.js
│   ├── utils/
│   │   ├── ffmpeg.js
│   │   ├── format.js
│   │   ├── helpers.js
│   │   ├── logger.js
│   │   └── time.js
│   ├── validators/
│   │   ├── channel.js
│   │   ├── command.js
│   │   ├── permissions.js
│   │   └── url.js
│   └── voice/
│       ├── join.js
│       ├── leave.js
│       └── state.js
├── temp/
├── .vscode/
│   ├── extensions.json
│   └── settings.json
├── .editorconfig
├── .env
├── eslint.config.js
├── .gitignore
├── package.json
├── pnpm-lock.yaml
├── .prettierignore
├── .prettierrc.json
└── README.md
```

---

# 1 - Standards

Este documento define todas as convenções de desenvolvimento do projeto. Todas as regras aqui descritas são permanentes e devem ser seguidas durante todo o ciclo de vida do bot.

---

# Princípios Fundamentais

Toda decisão de desenvolvimento deve respeitar os seguintes princípios:

1. Cada módulo possui uma única responsabilidade (Single Responsibility).
2. Todo estado é privado ao módulo que o gerencia.
3. Toda comunicação ocorre exclusivamente através da API pública de cada módulo.
4. Nenhuma camada pode ignorar o fluxo arquitetural definido pelo projeto.
5. A estrutura de diretórios é imutável após o início do desenvolvimento.

---

# Linguagem

O projeto será desenvolvido utilizando:

- JavaScript (Node.js)
- ES Modules (ESM)

TypeScript não será utilizado.

---

# Idioma

Todo o código deve ser escrito em inglês.

Isso inclui:

- nomes de arquivos;
- nomes de pastas;
- funções;
- classes;
- variáveis;
- propriedades;
- comentários;
- logs;
- constantes;
- interfaces públicas dos módulos.

Mensagens enviadas ao usuário poderão estar em português.

---

# Sistema de Módulos

Sempre utilizar ES Modules.

Exemplo:

```js
import fs from 'node:fs/promises';
```

Nunca utilizar CommonJS.

---

# Nomenclatura

## Pastas

Sempre utilizar:

```
kebab-case
```

Exemplos:

```
audio/
voice/
download/
services/
validators/
```

---

## Arquivos

Sempre utilizar:

```
kebab-case
```

Exemplos:

```
music-service.js
queue-service.js
discord-client.js
youtube-source.js
voice-connection.js
```

Nunca utilizar:

```
MusicService.js
musicService.js
music_service.js
```

---

## Variáveis

Sempre utilizar:

```
camelCase
```

Exemplos:

```js
currentSong;
voiceConnection;
guildPlayer;
requestedBy;
```

---

## Funções

Sempre utilizar:

```
camelCase
```

Exemplos:

```js
createPlayer();
joinVoiceChannel();
loadCommands();
resolveSong();
```

---

## Classes

Sempre utilizar:

```
PascalCase
```

Exemplos:

```js
Player;
Queue;
Song;
Guild;
```

---

## Constantes

Sempre utilizar:

```
SCREAMING_SNAKE_CASE
```

Exemplos:

```js
DEFAULT_VOLUME;
MAX_QUEUE_SIZE;
IDLE_TIMEOUT;
```

---

# Imports

Os imports devem seguir sempre a mesma ordem.

1. Módulos nativos do Node.js.
2. Dependências externas.
3. Arquivos internos do projeto.

Exemplo:

```js
import fs from 'node:fs/promises';

import { Client } from 'discord.js';

import config from '../config.js';
import { logger } from '../utils/logger.js';
```

---

# Exports

Dar preferência para exports nomeados.

Exemplos:

```js
export function play() {}
```

```js
export class Player {}
```

Evitar `export default`, exceto quando existir uma única entidade principal no arquivo e isso tornar a API mais clara (como `config.js`).

---

# Formatação

## Aspas

Sempre utilizar aspas simples.

```js
const name = 'Music Bot';
```

---

## Ponto e vírgula

Sempre utilizar.

```js
const volume = 100;
```

---

## Chaves

Sempre utilizar abertura de bloco na mesma linha.

```js
if (condition) {
  // ...
}
```

---

## Igualdade

Sempre utilizar igualdade estrita.

```js
===

!==
```

Nunca utilizar:

```js
==

!=
```

---

# Objetos

Dar preferência para propriedades explícitas.

```js
return {
  title,
  author,
  duration,
};
```

---

# Funções

Cada função deve possuir apenas uma responsabilidade.

Uma função não deve executar tarefas pertencentes a módulos diferentes.

---

# Tamanho das Funções

Recomendado:

```
10 a 30 linhas
```

Máximo recomendado:

```
50 linhas
```

Caso uma função ultrapasse esse tamanho com frequência, ela provavelmente precisa ser dividida.

---

# Comentários

Comentários devem explicar **por que** determinada decisão foi tomada.

Evitar comentários que apenas descrevem o código.

Ruim:

```js
// Incrementa i
i++;
```

Bom:

```js
// O Discord pode emitir eventos duplicados durante reconexões.
// Ignoramos chamadas repetidas para evitar criar dois Players.
```

---

# Logs

Nunca utilizar:

```js
console.log();
```

Todo log deve utilizar exclusivamente o módulo `logger`.

Exemplos:

```js
logger.info();
logger.warn();
logger.error();
logger.debug();
```

Os textos dos logs também devem ser escritos em inglês.

---

# Tratamento de Erros

Nenhum erro deve ser ignorado.

Todo erro deve seguir uma destas estratégias:

- ser tratado localmente;
- ser registrado através do logger;
- ser propagado para a camada responsável pelo tratamento.

Blocos `catch` vazios não são permitidos.

---

# Valores Mágicos

Nunca utilizar números ou textos fixos diretamente no código quando representarem configurações do sistema.

Ruim:

```js
setTimeout(callback, 300000);
```

Bom:

```js
setTimeout(callback, IDLE_TIMEOUT);
```

Todos esses valores devem ser definidos em `constants/`.

---

# Responsabilidade dos Módulos

Cada módulo possui exatamente uma responsabilidade.

### Commands

Recebem comandos e encaminham para os Services.

### Services

Orquestram todo o fluxo de execução.

### Validators

Realizam validações.

Não modificam estado.

### Sources

Localizam músicas nas plataformas.

Não fazem download.

### Downloader

Obtém o áudio para reprodução.

Não gerencia filas.

### Queue

Gerencia a ordem das músicas.

Não reproduz áudio.

### Player

Controla exclusivamente a reprodução.

Não pesquisa músicas.

### Storage

Gerencia persistência de dados.

Não possui conhecimento do Discord.

---

# Estado

Todo estado pertence exclusivamente ao módulo responsável.

Nenhum módulo pode modificar diretamente o estado interno de outro.

Exemplo:

Errado:

```js
queue.songs.push(song);
```

Correto:

```js
queue.add(song);
```

---

# Comunicação Entre Módulos

Todo módulo deve expor apenas sua API pública.

Nenhum módulo pode acessar diretamente propriedades internas de outro módulo.

Toda comunicação deve ocorrer através de métodos públicos.

---

# Fluxo Arquitetural

Nenhuma camada pode ignorar outra.

Fluxo oficial:

```
Discord

↓

Commands

↓

Services

↓

Validators

↓

Voice

↓

Sources

↓

Downloader

↓

Queue

↓

Player

↓

@discordjs/voice
```

Qualquer comunicação fora desse fluxo deve ser considerada uma violação da arquitetura.

---

# Código Duplicado

Código duplicado não é permitido.

Quando uma funcionalidade for reutilizada em mais de um local, deve ser abstraída para o módulo responsável.

---

# Dependências

Uma nova dependência somente poderá ser adicionada quando:

- resolver um problema real;
- possuir manutenção ativa;
- oferecer benefícios claros;
- simplificar significativamente a implementação.

Evitar dependências para funcionalidades simples.

---

# Métodos Públicos

Toda função pública deve representar uma ação clara.

Exemplos:

```js
play();
pause();
resume();
skip();
add();
remove();
clear();
destroy();
```

Evitar nomes genéricos como:

```js
process();
handle();
execute();
run();
```

Exceto quando o contexto do módulo tornar seu significado inequívoco.

---

# Objetivo

Ao abrir qualquer arquivo do projeto, deve ser possível identificar imediatamente:

- qual é sua responsabilidade;
- quais dados ele controla;
- quais operações ele disponibiliza;
- quais módulos podem utilizá-lo;
- quais módulos não podem acessá-lo diretamente.

Caso essas respostas não sejam evidentes, o módulo deve ser reestruturado antes da implementação de novas funcionalidades.

---

# 2 - System Entities

Este documento define todas as entidades centrais do projeto.

Uma entidade representa um objeto do domínio da aplicação.

As entidades são independentes da implementação e não devem conhecer detalhes do Discord, YouTube, FFmpeg ou qualquer biblioteca externa.

---

# Guild

Representa um servidor do Discord.

Existe exatamente uma Guild para cada servidor onde o bot está conectado.

## Responsabilidades

- Identificar o servidor.
- Armazenar configurações do servidor.
- Manter referência ao Player daquele servidor.

## Propriedades

```text
id
name
player
settings
createdAt
updatedAt
```

## Regras

- Uma Guild possui exatamente um Player.
- Uma Guild nunca compartilha informações com outra Guild.
- Toda configuração específica do servidor pertence à Guild.

---

# Player

Representa o mecanismo de reprodução de uma Guild.

Existe apenas um Player por Guild.

## Responsabilidades

- Controlar a reprodução.
- Controlar a conexão de voz.
- Controlar o estado da reprodução.
- Controlar o volume.
- Controlar os modos de reprodução.
- Delegar a organização das músicas para a Queue.

## Propriedades

```text
guildId
connection
audioPlayer
queue
currentSong
state
volume
loop
shuffle
idleTimer
createdAt
updatedAt
```

## Estados

```text
IDLE
CONNECTING
BUFFERING
PLAYING
PAUSED
STOPPED
DESTROYED
```

## Regras

- Um Player pertence a apenas uma Guild.
- Um Player possui exatamente uma Queue.
- Um Player controla apenas uma reprodução por vez.
- Um Player nunca pesquisa músicas.
- Um Player nunca altera diretamente a Queue.

---

# Queue

Representa a fila de reprodução.

Toda música passa obrigatoriamente pela Queue.

## Responsabilidades

- Organizar a ordem das músicas.
- Armazenar a música atual.
- Armazenar as próximas músicas.
- Armazenar o histórico (quando existir).
- Aplicar regras de Loop e Shuffle.

## Propriedades

```text
current
upcoming
history
size
loopMode
shuffleEnabled
createdAt
updatedAt
```

## Regras

- A Queue não reproduz áudio.
- A Queue não conhece Discord.
- A Queue não realiza downloads.
- A Queue nunca modifica o Player diretamente.

---

# Song

Representa uma música.

Toda música adicionada ao sistema deve ser representada por uma Song.

## Responsabilidades

- Armazenar os metadados da música.
- Representar uma faixa independentemente da plataforma.

## Propriedades

```text
id
title
author
duration
url
streamUrl
thumbnail
source
requestedBy
addedAt
```

## Descrição das propriedades

### id

Identificador da música na plataforma de origem.

---

### title

Título da música.

---

### author

Canal, artista ou autor.

---

### duration

Duração total da música.

---

### url

URL pública da música.

---

### streamUrl

URL temporária utilizada para reprodução.

Pode ser nula até que o Downloader resolva o áudio.

---

### thumbnail

Imagem utilizada nas mensagens do bot.

---

### source

Origem da música.

Exemplos:

```text
youtube
spotify
soundcloud
local
```

---

### requestedBy

Usuário responsável por adicionar a música.

---

### addedAt

Momento em que a música entrou na Queue.

---

# Relação entre as Entidades

```text
Guild
 │
 ▼
Player
 │
 ▼
Queue
 │
 ▼
Song
```

---

# Dependências

As entidades possuem as seguintes relações:

```text
Guild
 └── possui um Player

Player
 └── possui uma Queue

Queue
 └── possui várias Songs
```

A relação sempre ocorre nesse sentido.

Nunca o contrário.

---

# Independência

Nenhuma entidade deve conhecer detalhes de implementação.

As entidades não devem depender de:

- discord.js
- @discordjs/voice
- FFmpeg
- yt-dlp
- YouTube
- Spotify
- SoundCloud

As entidades representam apenas o domínio da aplicação.

---

# Princípios

Todas as entidades devem obedecer às seguintes regras:

- possuir uma única responsabilidade;
- representar apenas conceitos do domínio;
- não executar regras de infraestrutura;
- não acessar APIs externas;
- não conhecer bibliotecas de terceiros;
- não depender da implementação de outros módulos.

As entidades representam a base do sistema e devem permanecer estáveis durante todo o desenvolvimento.

---

# 3 - Internal Events

Este documento define todos os eventos internos do sistema.

Eventos representam acontecimentos relevantes durante a execução da aplicação.

Um evento nunca representa uma ação.

Correto:

```
SONG_STARTED
```

Errado:

```
PLAY_SONG
```

O primeiro informa que algo aconteceu.

O segundo ordena que algo aconteça.

Essa diferença é fundamental.

---

# Regras

Todo evento deve obedecer às seguintes regras:

- possuir um nome único;
- utilizar SCREAMING_SNAKE_CASE;
- representar algo que aconteceu;
- nunca executar lógica diretamente;
- nunca depender de quem irá consumi-lo.

---

# Player Events

## PLAYER_CREATED

Emitido quando um Player é criado.

### Emissor

```
player
```

### Dados

```text
guildId
createdAt
```

---

## PLAYER_DESTROYED

Emitido quando um Player é destruído.

### Dados

```text
guildId
destroyedAt
```

---

## PLAYER_STATE_CHANGED

Emitido sempre que o estado do Player mudar.

### Dados

```text
guildId
previousState
currentState
changedAt
```

---

## PLAYER_VOLUME_CHANGED

Emitido quando o volume for alterado.

### Dados

```text
guildId
previousVolume
currentVolume
changedAt
```

---

# Voice Events

## VOICE_CONNECTED

Emitido após conexão bem-sucedida.

### Dados

```text
guildId
channelId
connectedAt
```

---

## VOICE_DISCONNECTED

Emitido após desconexão.

### Dados

```text
guildId
channelId
disconnectedAt
```

---

## VOICE_RECONNECTED

Emitido após uma reconexão.

### Dados

```text
guildId
channelId
reconnectedAt
```

---

# Queue Events

## QUEUE_CREATED

Emitido quando uma Queue é criada.

---

## QUEUE_DESTROYED

Emitido quando uma Queue é destruída.

---

## QUEUE_CLEARED

Emitido após limpar toda a fila.

---

## QUEUE_SHUFFLED

Emitido após embaralhar a fila.

---

## QUEUE_EMPTY

Emitido quando não existir nenhuma música restante.

---

## SONG_ADDED

Emitido após adicionar uma música.

### Dados

```text
guildId
song
position
```

---

## SONG_REMOVED

Emitido após remover uma música.

### Dados

```text
guildId
song
position
```

---

## SONG_MOVED

Emitido quando uma música mudar de posição.

### Dados

```text
guildId
song
oldPosition
newPosition
```

---

# Playback Events

## SONG_STARTED

Emitido quando uma música começar a tocar.

### Dados

```text
guildId
song
startedAt
```

---

## SONG_FINISHED

Emitido quando uma música terminar naturalmente.

### Dados

```text
guildId
song
finishedAt
```

---

## SONG_SKIPPED

Emitido quando uma música for pulada.

### Dados

```text
guildId
song
skippedBy
skippedAt
```

---

## SONG_PAUSED

Emitido quando a reprodução for pausada.

---

## SONG_RESUMED

Emitido quando a reprodução continuar.

---

## SONG_STOPPED

Emitido quando a reprodução for interrompida.

---

# Loop Events

## LOOP_MODE_CHANGED

Emitido quando o modo de repetição mudar.

### Dados

```text
guildId
previousMode
currentMode
```

---

# Shuffle Events

## SHUFFLE_ENABLED

Emitido quando o Shuffle for ativado.

---

## SHUFFLE_DISABLED

Emitido quando o Shuffle for desativado.

---

# Download Events

## DOWNLOAD_STARTED

Emitido quando iniciar a obtenção do áudio.

---

## DOWNLOAD_COMPLETED

Emitido quando o áudio estiver disponível.

---

## DOWNLOAD_FAILED

Emitido quando ocorrer falha.

---

# Source Events

## SOURCE_RESOLVED

Emitido quando uma busca localizar uma música.

---

## SOURCE_NOT_FOUND

Emitido quando nenhuma música for encontrada.

---

# Service Events

## PLAY_REQUESTED

Emitido quando um usuário solicitar reprodução.

---

## STOP_REQUESTED

Emitido quando um usuário solicitar parada.

---

## SKIP_REQUESTED

Emitido quando um usuário solicitar pular.

---

## PAUSE_REQUESTED

Emitido quando um usuário solicitar pausa.

---

## RESUME_REQUESTED

Emitido quando um usuário solicitar continuação.

---

# Error Events

## PLAYER_ERROR

Erro relacionado ao Player.

---

## DOWNLOAD_ERROR

Erro durante download.

---

## SOURCE_ERROR

Erro durante busca.

---

## VOICE_ERROR

Erro relacionado à conexão de voz.

---

## QUEUE_ERROR

Erro relacionado à Queue.

---

## UNKNOWN_ERROR

Erro não categorizado.

---

# Fluxo de Eventos

Um fluxo típico de reprodução será semelhante ao seguinte:

```
PLAY_REQUESTED

↓

PLAYER_CREATED

↓

VOICE_CONNECTED

↓

SOURCE_RESOLVED

↓

DOWNLOAD_STARTED

↓

DOWNLOAD_COMPLETED

↓

SONG_ADDED

↓

SONG_STARTED

↓

SONG_FINISHED

↓

QUEUE_EMPTY

↓

PLAYER_DESTROYED
```

Nem todos os eventos ocorrerão em todas as execuções.

Cada evento representa apenas um acontecimento dentro do sistema.

---

# Princípios

Os eventos internos possuem apenas uma responsabilidade:

**informar que algo aconteceu.**

Eles nunca devem:

- executar regras de negócio;
- modificar estado;
- acessar outros módulos;
- depender de quem irá recebê-los.

Essa separação mantém o sistema desacoplado e permite adicionar novas funcionalidades sem alterar o fluxo existente.

---

# 4 - Internal API

Este documento define a API pública de todos os módulos do sistema.

Toda comunicação entre módulos deve ocorrer exclusivamente através desta API.

Nenhum módulo pode acessar diretamente o estado interno de outro módulo.

---

# Princípios

Toda função pública deve:

- possuir uma única responsabilidade;
- receber apenas os dados necessários;
- retornar um resultado previsível;
- não expor detalhes internos da implementação.

---

# Player API

Responsável exclusivamente pela reprodução.

## create()

Cria um Player para uma Guild.

---

## destroy()

Destrói completamente o Player.

---

## play()

Inicia a reprodução da música atual.

---

## pause()

Pausa a reprodução.

---

## resume()

Continua a reprodução.

---

## stop()

Interrompe a reprodução.

---

## skip()

Interrompe a música atual.

A próxima música será escolhida pela Queue.

---

## setVolume()

Altera o volume.

---

## setLoopMode()

Altera o modo de repetição.

---

## setShuffle()

Ativa ou desativa o modo Shuffle.

---

## getState()

Retorna o estado atual do Player.

---

## getCurrentSong()

Retorna a música atual.

---

# Queue API

Responsável exclusivamente pela organização da fila.

## add()

Adiciona uma música.

---

## remove()

Remove uma música.

---

## clear()

Remove todas as músicas.

---

## next()

Retorna a próxima música.

---

## previous()

Retorna a música anterior (caso exista).

---

## shuffle()

Embaralha a fila.

---

## move()

Move uma música para outra posição.

---

## size()

Retorna a quantidade de músicas.

---

## isEmpty()

Retorna se a fila está vazia.

---

## getCurrent()

Retorna a música atual.

---

## getUpcoming()

Retorna todas as próximas músicas.

---

## getHistory()

Retorna o histórico.

---

# Voice API

Responsável pela conexão de voz.

## connect()

Conecta ao canal.

---

## reconnect()

Reconecta ao canal.

---

## disconnect()

Desconecta do canal.

---

## getConnection()

Retorna a conexão atual.

---

## isConnected()

Informa se existe conexão ativa.

---

# Source API

Responsável por localizar músicas.

## search()

Pesquisa uma música.

---

## searchPlaylist()

Pesquisa uma playlist.

---

## getMetadata()

Obtém metadados completos.

---

# Downloader API

Responsável pela obtenção do áudio.

## resolve()

Obtém o stream da música.

---

## preload()

Pré-carrega uma música.

---

## clearCache()

Remove arquivos temporários.

---

# Music Service API

Principal ponto de entrada da aplicação.

Toda regra de negócio deve iniciar aqui.

## play()

Fluxo completo de reprodução.

---

## pause()

Pausa a música.

---

## resume()

Continua a reprodução.

---

## skip()

Pula a música.

---

## stop()

Interrompe toda reprodução.

---

## disconnect()

Desconecta do canal.

---

## setVolume()

Altera o volume.

---

## setLoopMode()

Altera o Loop.

---

## setShuffle()

Ativa ou desativa Shuffle.

---

## getQueue()

Obtém a Queue.

---

## getPlayer()

Obtém o Player.

---

# Queue Service API

Responsável pelas regras da fila.

## addSong()

Adiciona música.

---

## removeSong()

Remove música.

---

## clearQueue()

Limpa fila.

---

## moveSong()

Move música.

---

## shuffleQueue()

Embaralha fila.

---

## getQueue()

Retorna estado atual da fila.

---

# Playlist Service API

Responsável pelas playlists.

## create()

Cria playlist.

---

## delete()

Remove playlist.

---

## rename()

Renomeia playlist.

---

## addSong()

Adiciona música.

---

## removeSong()

Remove música.

---

## get()

Obtém playlist.

---

## getAll()

Lista playlists.

---

# History Service API

Responsável pelo histórico.

## add()

Adiciona música ao histórico.

---

## get()

Obtém histórico.

---

## clear()

Limpa histórico.

---

# Storage API

Responsável pela persistência.

## save()

Salva dados.

---

## load()

Carrega dados.

---

## update()

Atualiza registro.

---

## delete()

Remove registro.

---

# Validator API

Responsável pelas validações.

## validateChannel()

Valida canal.

---

## validatePermissions()

Valida permissões.

---

## validateUrl()

Valida URL.

---

## validateCommand()

Valida comando.

---

## validateVoiceState()

Valida estado do usuário e do bot.

---

# Logger API

Responsável por todo registro de logs.

## info()

Mensagem informativa.

---

## warn()

Aviso.

---

## error()

Erro.

---

## debug()

Depuração.

---

# Config API

Responsável pelas configurações globais.

## get()

Obtém configuração.

---

## has()

Verifica existência.

---

## reload()

Recarrega configurações.

---

# Responsabilidades

Cada módulo expõe apenas operações relacionadas ao seu domínio.

Exemplo:

```
Queue

✔ add()
✔ remove()
✔ shuffle()

✘ play()
✘ connect()
✘ download()
```

Outro exemplo:

```
Player

✔ play()
✔ pause()
✔ stop()

✘ addSong()
✘ search()
✘ resolve()
```

---

# Comunicação

Todo módulo deve conversar apenas através desta API.

Nunca:

```
player.queue.upcoming.push(song);
```

Sempre:

```
queue.add(song);
```

---

# Estabilidade

Esta API representa o contrato interno do sistema.

A implementação poderá mudar completamente durante o desenvolvimento.

As assinaturas públicas, entretanto, devem permanecer estáveis.

Caso uma função precise mudar, a alteração deve ocorrer primeiro nesta documentação e somente depois no código.

---

# 5 - Command Flows

Este documento define o fluxo completo de todos os comandos do bot.

Cada comando possui uma única responsabilidade.

Todos os comandos devem iniciar em `commands/`, passar pelos `services/` e seguir obrigatoriamente o fluxo arquitetural definido pelo projeto.

---

# Fluxo Padrão

Todo comando segue a mesma estrutura:

```text
Discord Interaction

↓

Command

↓

Service

↓

Validators

↓

Business Logic

↓

Response
```

Commands nunca executam regras de negócio.

Toda lógica pertence aos Services.

---

# /play

Responsabilidade:

Adicionar uma música à fila e iniciar a reprodução caso o Player esteja parado.

## Fluxo

```text
/play

↓

Music Service

↓

Validate Command

↓

Validate Permissions

↓

Validate Voice Channel

↓

Player Exists?

↓

No

↓

Create Player

↓

Connect Voice

↓

Search Song

↓

Resolve Metadata

↓

Create Song

↓

Queue.add()

↓

Player Playing?
```

Se estiver reproduzindo:

```text
↓

Return
```

Caso contrário:

```text
↓

Downloader

↓

Player.play()
```

---

# /pause

Responsabilidade:

Pausar a reprodução atual.

## Fluxo

```text
/pause

↓

Music Service

↓

Validate Player

↓

Validate State

↓

Player.pause()
```

---

# /resume

Responsabilidade:

Continuar uma reprodução pausada.

## Fluxo

```text
/resume

↓

Music Service

↓

Validate Player

↓

Validate State

↓

Player.resume()
```

---

# /skip

Responsabilidade:

Pular a música atual.

## Fluxo

```text
/skip

↓

Music Service

↓

Validate Player

↓

Validate Queue

↓

Player.skip()

↓

Idle Event

↓

Queue.next()

↓

Player.play()
```

O comando nunca escolhe diretamente a próxima música.

---

# /stop

Responsabilidade:

Encerrar completamente a reprodução.

## Fluxo

```text
/stop

↓

Music Service

↓

Player.stop()

↓

Queue.clear()

↓

Disconnect Voice

↓

Destroy Player
```

---

# /queue

Responsabilidade:

Exibir a fila atual.

## Fluxo

```text
/queue

↓

Music Service

↓

Queue.getCurrent()

↓

Queue.getUpcoming()

↓

Build Embed

↓

Response
```

---

# /remove

Responsabilidade:

Remover uma música específica da fila.

## Fluxo

```text
/remove

↓

Music Service

↓

Validate Position

↓

Queue.remove()

↓

Response
```

---

# /clear

Responsabilidade:

Remover todas as músicas da fila.

## Fluxo

```text
/clear

↓

Music Service

↓

Queue.clear()

↓

Response
```

---

# /shuffle

Responsabilidade:

Embaralhar a fila.

## Fluxo

```text
/shuffle

↓

Music Service

↓

Queue.shuffle()

↓

Response
```

---

# /loop

Responsabilidade:

Alterar o modo de repetição.

## Fluxo

```text
/loop

↓

Music Service

↓

Player.setLoopMode()

↓

Response
```

Modos suportados:

```text
OFF

SONG

QUEUE
```

---

# /volume

Responsabilidade:

Alterar o volume do Player.

## Fluxo

```text
/volume

↓

Music Service

↓

Validate Range

↓

Player.setVolume()

↓

Response
```

---

# /join

Responsabilidade:

Conectar o bot ao canal de voz.

## Fluxo

```text
/join

↓

Music Service

↓

Validate Voice Channel

↓

Player Exists?

↓

Create Player

↓

Voice.connect()

↓

Response
```

---

# /leave

Responsabilidade:

Desconectar o bot.

## Fluxo

```text
/leave

↓

Music Service

↓

Player.stop()

↓

Queue.clear()

↓

Voice.disconnect()

↓

Destroy Player

↓

Response
```

---

# Fluxo Automático

Além dos comandos, existem fluxos automáticos.

---

## Música terminou

```text
AudioPlayer

↓

Idle Event

↓

Queue.next()
```

Existe próxima?

```text
Sim

↓

Downloader

↓

Player.play()
```

Não existe?

```text
↓

Queue Empty

↓

Idle Timer

↓

Disconnect

↓

Destroy Player
```

---

## Erro durante download

```text
Downloader

↓

Error

↓

Logger

↓

Remove Song

↓

Queue.next()

↓

Player.play()
```

---

## Desconexão inesperada

```text
Voice

↓

Reconnect

↓

Success?
```

Sim

```text
↓

Continue Playback
```

Não

```text
↓

Destroy Player

↓

Clear Queue
```

---

# Validações

Antes da execução de qualquer comando, poderão ser realizadas as seguintes validações:

- comando válido;
- permissões do usuário;
- usuário conectado em canal de voz;
- bot conectado;
- usuário e bot no mesmo canal;
- existência do Player;
- existência da Queue;
- estado do Player;
- intervalo permitido para parâmetros;
- URL válida.

Cada comando executa apenas as validações necessárias.

---

# Respostas

Os Commands nunca montam a lógica da resposta.

O Service retorna o resultado da operação.

O Command apenas transforma esse resultado em uma resposta para o Discord.

---

# Responsabilidades

Commands:

- receber parâmetros;
- chamar Services;
- responder à interação.

Services:

- executar regras de negócio;
- coordenar os módulos;
- controlar o fluxo completo.

Os demais módulos nunca devem ser chamados diretamente pelos Commands.

---

# Objetivo

Após a definição destes fluxos, nenhuma decisão sobre o comportamento dos comandos deverá ser tomada durante a implementação.

Toda alteração de comportamento deve ser documentada primeiro e implementada somente depois.

---
