import { LOOP_MODES, SOURCE_AUTO, SOURCES } from './settings.js';

export const PING_COMMAND_NAME = 'ping';
export const PING_COMMAND_DESCRIPTION = 'Verifica se o bot está respondendo.';
export const PING_RESPONSE = 'Pong! O bot está online e respondendo.';

export const PLAY_COMMAND_NAME = 'play';
export const PLAY_COMMAND_DESCRIPTION = 'Adiciona uma música à fila e reproduz.';
export const PLAY_QUERY_OPTION_NAME = 'query';
export const PLAY_QUERY_OPTION_DESCRIPTION = 'URL de música, playlist ou termo de busca da música.';
export const PLAY_SOURCE_OPTION_NAME = 'source';
export const PLAY_SOURCE_OPTION_DESCRIPTION =
  'Plataforma usada para termos de busca. URLs mantêm a fonte original.';
export const PLAY_SOURCE_CHOICES = Object.freeze([
  { name: 'Automático', value: SOURCE_AUTO },
  { name: 'YouTube', value: SOURCES.YOUTUBE },
  { name: 'SoundCloud', value: SOURCES.SOUNDCLOUD },
  { name: 'Spotify', value: SOURCES.SPOTIFY },
  { name: 'Local', value: SOURCES.LOCAL },
]);

export const SEARCH_COMMAND_NAME = 'search';
export const SEARCH_COMMAND_DESCRIPTION = 'Busca músicas e permite escolher qual adicionar à fila.';
export const SEARCH_QUERY_OPTION_NAME = 'query';
export const SEARCH_QUERY_OPTION_DESCRIPTION = 'Termo de busca da música.';
export const SEARCH_SOURCE_OPTION_NAME = 'source';
export const SEARCH_SOURCE_OPTION_DESCRIPTION = 'Plataforma da busca.';
export const SEARCH_SOURCE_CHOICES = Object.freeze([
  { name: 'YouTube', value: SOURCES.YOUTUBE },
  { name: 'SoundCloud', value: SOURCES.SOUNDCLOUD },
]);

export const PAUSE_COMMAND_NAME = 'pause';
export const PAUSE_COMMAND_DESCRIPTION = 'Pausa a reprodução atual.';

export const RESUME_COMMAND_NAME = 'resume';
export const RESUME_COMMAND_DESCRIPTION = 'Retoma a reprodução pausada.';

export const SKIP_COMMAND_NAME = 'skip';
export const SKIP_COMMAND_DESCRIPTION = 'Pula a música atual.';

export const STOP_COMMAND_NAME = 'stop';
export const STOP_COMMAND_DESCRIPTION = 'Encerra a reprodução e limpa a fila.';

export const QUEUE_COMMAND_NAME = 'queue';
export const QUEUE_COMMAND_DESCRIPTION = 'Mostra a fila de reprodução.';

export const QUEUE_REMOVE_COMMAND_NAME = 'remove';
export const QUEUE_REMOVE_COMMAND_DESCRIPTION = 'Remove uma música das próximas da fila.';
export const QUEUE_POSITION_OPTION_NAME = 'position';
export const QUEUE_POSITION_OPTION_DESCRIPTION =
  'Posição da música na lista de próximas (começando em 1).';

export const QUEUE_CLEAR_COMMAND_NAME = 'clear';
export const QUEUE_CLEAR_COMMAND_DESCRIPTION = 'Limpa as próximas músicas da fila.';

export const QUEUE_SHUFFLE_COMMAND_NAME = 'shuffle';
export const QUEUE_SHUFFLE_COMMAND_DESCRIPTION = 'Embaralha as próximas músicas da fila.';

export const LOOP_COMMAND_NAME = 'loop';
export const LOOP_COMMAND_DESCRIPTION = 'Define o modo de repetição.';
export const LOOP_MODE_OPTION_NAME = 'mode';
export const LOOP_MODE_OPTION_DESCRIPTION = 'Modo de repetição da fila.';
export const LOOP_MODE_CHOICES = Object.freeze([
  { name: 'Desativado', value: LOOP_MODES.OFF },
  { name: 'Música atual', value: LOOP_MODES.SONG },
  { name: 'Fila inteira', value: LOOP_MODES.QUEUE },
]);
export const LOOP_MODE_LABELS = Object.freeze({
  [LOOP_MODES.OFF]: 'Desativado',
  [LOOP_MODES.SONG]: 'Música atual',
  [LOOP_MODES.QUEUE]: 'Fila inteira',
});

export const VOLUME_COMMAND_NAME = 'volume';
export const VOLUME_COMMAND_DESCRIPTION = 'Ajusta o volume da reprodução.';
export const VOLUME_LEVEL_OPTION_NAME = 'level';
export const VOLUME_LEVEL_OPTION_DESCRIPTION = 'Nível de volume desejado.';

export const JOIN_COMMAND_NAME = 'join';
export const JOIN_COMMAND_DESCRIPTION = 'Conecta o bot ao seu canal de voz.';

export const LEAVE_COMMAND_NAME = 'leave';
export const LEAVE_COMMAND_DESCRIPTION = 'Desconecta o bot e encerra a sessão de música.';

export const UNKNOWN_COMMAND_RESPONSE = 'Comando não encontrado.';
export const COMMAND_FAILURE_RESPONSE = 'Não foi possível processar este comando.';
export const FAILURE_DETAIL_TEMPLATE = '{message}\nDetalhe: {detail}';

export const NO_VOICE_CHANNEL_RESPONSE = 'Entre em um canal de voz para usar este comando.';
export const VOICE_CHANNEL_MISMATCH_RESPONSE =
  'Você precisa estar no mesmo canal de voz que o bot.';
export const NO_BOT_PERMISSIONS_RESPONSE =
  'Não tenho permissão para entrar e falar nesse canal de voz.';
export const VOICE_FAILED_RESPONSE = 'Não foi possível conectar ao canal de voz.';
export const INVALID_QUERY_RESPONSE = 'Informe uma URL de áudio ou um termo de busca.';
export const UNSUPPORTED_SOURCE_RESPONSE = 'Essa fonte de áudio ainda não é suportada.';
export const NO_ACTIVE_PLAYER_RESPONSE = 'Não há uma sessão de música ativa neste servidor.';
export const NO_CURRENT_SONG_RESPONSE = 'Não há música tocando no momento.';
export const SOURCE_FAILED_RESPONSE = 'Não foi possível encontrar essa música.';
export const NO_RESULTS_RESPONSE = 'Nenhum resultado encontrado para essa busca.';
export const DOWNLOAD_FAILED_RESPONSE = 'Não foi possível obter o áudio dessa música.';
export const PLAYBACK_FAILED_RESPONSE = 'Não foi possível concluir a operação de reprodução.';
export const INVALID_STATE_RESPONSE = 'O player não está no estado necessário para esta ação.';
export const INVALID_QUEUE_POSITION_RESPONSE =
  'A posição informada não existe na lista de próximas músicas.';
export const INSUFFICIENT_UPCOMING_RESPONSE =
  'Não há músicas suficientes nas próximas da fila para esta operação.';
export const INVALID_LOOP_MODE_RESPONSE = 'O modo de repetição informado é inválido.';
export const INVALID_VOLUME_RESPONSE = 'O volume informado está fora do intervalo permitido.';
export const QUEUE_FULL_RESPONSE = 'A fila atingiu o limite máximo de músicas.';

export const PLAY_EMBED_TITLE = 'Adicionada à fila';
export const PLAY_PLAYLIST_ADDED_TEMPLATE =
  'Playlist **{name}** adicionada: {count} faixa(s) enfileirada(s).';
export const PLAYLIST_FALLBACK_NAME = 'Playlist';
export const SONG_AUTHOR_FIELD_NAME = 'Autor/Canal';
export const SONG_DURATION_FIELD_NAME = 'Duração';
export const SONG_SOURCE_FIELD_NAME = 'Fonte';
export const UNKNOWN_AUTHOR_LABEL = 'Desconhecido';
export const UNKNOWN_TITLE_LABEL = 'Título desconhecido';
export const UNKNOWN_DURATION_LABEL = '--:--';
export const SEARCH_RESULT_OPTION_VALUE = 'search-result';

export const CONFIRM_EMBED_TITLE = 'Escolha a versão';
export const CONFIRM_VIDEO_LIST_HEADER = 'Vídeos encontrados no YouTube ({count}):\n';
export const CONFIRM_VIDEO_ITEM_TEMPLATE = '{marker}**{index}.** {author} — {title}\n';
export const CONFIRM_SELECTED_MARKER = '▶ ';
export const CONFIRM_TRACK_INFO_TEMPLATE = '**{title}**\n{author} • {duration}\n\n';
export const CONFIRM_PROMPT_RESPONSE =
  'Confirme a versão destacada ou escolha outra no menu. O resultado do YouTube é usado por padrão.';
export const CONFIRM_ADD_ACTION = 'add';
export const CONFIRM_ACTION_ID_SEPARATOR = ':';
export const CONFIRM_ADD_LABEL = 'Adicionar à fila';
export const CONFIRM_ALREADY_SELECTED_RESPONSE =
  'Este já é o vídeo marcado. Use **Adicionar à fila** para confirmar.';
export const SOURCE_LABELS = Object.freeze({
  [SOURCES.YOUTUBE]: 'YouTube',
  [SOURCES.SOUNDCLOUD]: 'SoundCloud',
  [SOURCES.SPOTIFY]: 'Spotify',
  [SOURCES.LOCAL]: 'Local',
});

export const SEARCH_EMBED_TITLE = 'Resultados da busca';
export const SEARCH_RESULT_ITEM_TEMPLATE = '**{index}.** {title}\n{author} • {duration}\n';
export const SEARCH_OPTION_LABEL_TEMPLATE = '{index}. {title}';
export const SEARCH_OPTION_DESCRIPTION_TEMPLATE = '{author} • {duration}';
export const SEARCH_EMBED_FOOTER_TEMPLATE = 'Fonte: {source}. Selecione uma faixa no menu.';
export const SEARCH_SELECT_PLACEHOLDER = 'Escolha uma música para adicionar à fila';
export const SEARCH_SELECTION_OWNER_RESPONSE =
  'Apenas quem executou a busca pode escolher uma música.';
export const SEARCH_SELECTION_FAILED_RESPONSE = 'Não foi possível adicionar a música selecionada.';
export const PAUSED_RESPONSE = 'Reprodução pausada.';
export const RESUMED_RESPONSE = 'Reprodução retomada.';
export const SKIPPED_RESPONSE = 'Música pulada.';
export const STOPPED_RESPONSE = 'Reprodução encerrada e fila limpa.';
export const QUEUE_REMOVED_TEMPLATE = 'Removida da fila: **{title}**.';
export const QUEUE_CLEARED_TEMPLATE = '{count} música(s) removida(s) das próximas da fila.';
export const QUEUE_SHUFFLED_TEMPLATE = 'Próximas músicas embaralhadas ({count} faixas).';
export const LOOP_SET_TEMPLATE = 'Modo de repetição definido como **{mode}**.';
export const VOLUME_SET_TEMPLATE = 'Volume definido para **{volume}%**.';
export const JOINED_TEMPLATE = 'Conectado ao canal de voz **{channel}**.';
export const LEFT_RESPONSE = 'Desconectado do canal de voz e sessão encerrada.';
export const ALREADY_CONNECTED_RESPONSE = 'O bot já está conectado a este canal de voz.';

export const QUEUE_EMPTY_RESPONSE = 'A fila está vazia.';
export const QUEUE_EMBED_TITLE = 'Fila de reprodução';
export const QUEUE_CURRENT_TEMPLATE = '**Tocando:** {title}\n\n';
export const QUEUE_UPCOMING_HEADER = '**Próximas:**\n';
export const QUEUE_ITEM_TEMPLATE = '{index}. {title}\n';
export const QUEUE_FOOTER_TEMPLATE = '{count} música(s) na fila.';
