import {
  AUDIO_FILTERS,
  ERROR_CODES,
  LOOP_MODES,
  PANEL_ACTION_LOOP,
  PANEL_ACTION_SHUFFLE,
  PANEL_ACTION_SKIP,
  PANEL_ACTION_STOP,
  SOURCE_AUTO,
  SOURCES,
} from './settings.js';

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

export const QUEUE_MOVE_COMMAND_NAME = 'move';
export const QUEUE_MOVE_COMMAND_DESCRIPTION =
  'Move uma música para outra posição nas próximas da fila.';
export const QUEUE_MOVE_FROM_OPTION_NAME = 'origem';
export const QUEUE_MOVE_FROM_OPTION_DESCRIPTION =
  'Posição atual da música nas próximas (começando em 1).';
export const QUEUE_MOVE_TO_OPTION_NAME = 'destino';
export const QUEUE_MOVE_TO_OPTION_DESCRIPTION = 'Nova posição da música nas próximas.';

export const QUEUE_PREVIOUS_COMMAND_NAME = 'previous';
export const QUEUE_PREVIOUS_COMMAND_DESCRIPTION =
  'Volta para a música anterior da sessão e a coloca no topo da fila.';

export const QUEUE_SKIPTO_COMMAND_NAME = 'skipto';
export const QUEUE_SKIPTO_COMMAND_DESCRIPTION =
  'Pula direto para uma posição da fila, descartando as próximas anteriores.';
export const QUEUE_SKIPTO_POSITION_OPTION_NAME = 'posicao';
export const QUEUE_SKIPTO_POSITION_OPTION_DESCRIPTION =
  'Posição da música na fila, contando a atual como 1.';
export const QUEUE_REMOVEDUPS_COMMAND_NAME = 'removedups';
export const QUEUE_REMOVEDUPS_COMMAND_DESCRIPTION =
  'Remove das próximas músicas repetidas da mesma música.';

export const REPLAY_COMMAND_NAME = 'replay';
export const REPLAY_COMMAND_DESCRIPTION = 'Reinicia a música atual do começo.';

export const FIRSTPLAY_COMMAND_NAME = 'firstplay';
export const FIRSTPLAY_COMMAND_DESCRIPTION =
  'Adiciona uma música no topo da fila e a reproduz em seguida.';
export const FIRSTPLAY_QUERY_OPTION_NAME = 'query';
export const FIRSTPLAY_QUERY_OPTION_DESCRIPTION = 'URL de música ou termo de busca da música.';
export const FIRSTPLAY_SOURCE_OPTION_NAME = 'source';
export const FIRSTPLAY_SOURCE_OPTION_DESCRIPTION =
  'Plataforma usada para termos de busca. URLs mantêm a fonte original.';

export const NOWPLAYING_COMMAND_NAME = 'nowplaying';
export const NOWPLAYING_COMMAND_DESCRIPTION =
  'Mostra a música atual com progresso, volume, repetição e filtro.';

export const GRAB_COMMAND_NAME = 'grab';
export const GRAB_COMMAND_DESCRIPTION =
  'Envia a música atual para o seu direct message com link e metadados.';

export const SEEK_COMMAND_NAME = 'seek';
export const SEEK_COMMAND_DESCRIPTION = 'Avança a música atual até um tempo específico.';
export const SEEK_TIME_OPTION_NAME = 'tempo';
export const SEEK_TIME_OPTION_DESCRIPTION =
  'Tempo no formato mm:ss, hh:mm:ss ou segundos (ex.: 1:30, 01:00:15, 90).';

export const FORWARD_COMMAND_NAME = 'forward';
export const FORWARD_COMMAND_DESCRIPTION = 'Avança a música atual em alguns segundos.';
export const FORWARD_SECONDS_OPTION_NAME = 'segundos';
export const FORWARD_SECONDS_OPTION_DESCRIPTION = 'Segundos para avançar (padrão: 10).';

export const REWIND_COMMAND_NAME = 'rewind';
export const REWIND_COMMAND_DESCRIPTION = 'Volta a música atual em alguns segundos.';
export const REWIND_SECONDS_OPTION_NAME = 'segundos';
export const REWIND_SECONDS_OPTION_DESCRIPTION = 'Segundos para voltar (padrão: 10).';

export const FILTER_COMMAND_NAME = 'filter';
export const FILTER_COMMAND_DESCRIPTION = 'Aplica ou remove um filtro de áudio na reprodução.';
export const AUDIO_FILTER_OPTION_NAME = 'preset';
export const AUDIO_FILTER_OPTION_DESCRIPTION = 'Filtro aplicado à faixa atual e às próximas.';
export const AUDIO_FILTER_CHOICES = Object.freeze([
  { name: 'Desativado', value: AUDIO_FILTERS.OFF },
  { name: 'Bass Boost', value: AUDIO_FILTERS.BASSBOOST },
  { name: 'Nightcore', value: AUDIO_FILTERS.NIGHTCORE },
  { name: 'Vaporwave', value: AUDIO_FILTERS.VAPORWAVE },
  { name: '8D', value: AUDIO_FILTERS.EIGHT_D },
  { name: 'Karaokê', value: AUDIO_FILTERS.KARAOKE },
  { name: 'Lo-Fi', value: AUDIO_FILTERS.LOFI },
  { name: 'Slow Mode', value: AUDIO_FILTERS.SLOWMODE },
  { name: 'Chipmunk', value: AUDIO_FILTERS.CHIPMUNK },
  { name: 'Earrape', value: AUDIO_FILTERS.EARRAPE },
  { name: 'Velocidade', value: AUDIO_FILTERS.SPEED },
]);
export const AUDIO_FILTER_LABELS = Object.freeze({
  [AUDIO_FILTERS.OFF]: 'Desativado',
  [AUDIO_FILTERS.BASSBOOST]: 'Bass Boost',
  [AUDIO_FILTERS.NIGHTCORE]: 'Nightcore',
  [AUDIO_FILTERS.VAPORWAVE]: 'Vaporwave',
  [AUDIO_FILTERS.EIGHT_D]: '8D',
  [AUDIO_FILTERS.KARAOKE]: 'Karaokê',
  [AUDIO_FILTERS.LOFI]: 'Lo-Fi',
  [AUDIO_FILTERS.SLOWMODE]: 'Slow Mode',
  [AUDIO_FILTERS.CHIPMUNK]: 'Chipmunk',
  [AUDIO_FILTERS.EARRAPE]: 'Earrape',
  [AUDIO_FILTERS.SPEED]: 'Velocidade',
});
export const AUDIO_FILTER_SPEED_OPTION_NAME = 'velocidade';
export const AUDIO_FILTER_SPEED_OPTION_DESCRIPTION =
  'Velocidade de reprodução entre 0,5x e 2x (padrão: 1x).';

export const STATS_COMMAND_NAME = 'stats';
export const STATS_COMMAND_DESCRIPTION = 'Mostra o diagnóstico do bot.';
export const STATS_EMBED_TITLE = 'Diagnóstico do bot';
export const STATS_UPTIME_FIELD_NAME = 'Uptime';
export const STATS_MEMORY_FIELD_NAME = 'Memória';
export const STATS_GUILDS_FIELD_NAME = 'Guilds conectadas';
export const STATS_PLAYERS_FIELD_NAME = 'Players ativos';
export const STATS_VERSIONS_FIELD_NAME = 'Versões';
export const STATS_MEMORY_VALUE_TEMPLATE = 'RSS: **{rss} MB**\nHeap: **{heap} MB**';
export const STATS_VERSION_ITEM_TEMPLATE = '{name}: `{version}`';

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
export const QUEUE_MOVED_TEMPLATE =
  'Música **{title}** movida da posição {from} para a posição {to}.';
export const QUEUE_PREVIOUS_TEMPLATE = 'Voltando para **{title}**, recolocada no topo da fila.';
export const FILTER_APPLIED_TEMPLATE = 'Filtro de áudio definido como **{filter}**.';
export const INVALID_AUDIO_FILTER_RESPONSE = 'O filtro de áudio informado é inválido.';
export const PREVIOUS_SONG_UNAVAILABLE_RESPONSE =
  'Não há uma música anterior na sessão para voltar.';
export const QUEUE_SKIPPED_TO_TEMPLATE =
  'Pulada direto para **{title}** ({count} faixa(s) descartada(s)).';
export const NO_DUPLICATES_REMOVED_RESPONSE = 'Não há músicas repetidas nas próximas da fila.';
export const QUEUE_DUPLICATES_REMOVED_TEMPLATE =
  '{count} música(s) repetida(s) removida(s) das próximas da fila.';
export const TRACK_REPLAYED_TEMPLATE = 'Reiniciando **{title}** do começo.';
export const TRACK_INSERTED_TEMPLATE = '**{title}** adicionada no topo da fila.';
export const GRABBED_TEMPLATE = 'A música atual foi enviada para o seu direct message.';
export const DIRECT_MESSAGE_FAILED_RESPONSE =
  'Não foi possível enviar a música por direct message. Verifique se suas DMs estão abertas.';
export const INVALID_SEEK_TIME_RESPONSE =
  'Tempo inválido. Use o formato mm:ss, hh:mm:ss ou segundos (ex.: 1:30, 01:00:15, 90).';
export const SEEK_OUT_OF_BOUNDS_RESPONSE =
  'O tempo informado está fora da duração da música atual.';
export const SEEK_FAILED_RESPONSE = 'Não foi possível mover a reprodução até esse ponto.';
export const SEEK_DONE_TEMPLATE = 'Reprodução movida para **{time}**.';
export const SEEK_FORWARD_TEMPLATE = 'Avançado **{seconds}s** na música atual.';
export const SEEK_REWIND_TEMPLATE = 'Voltado **{seconds}s** na música atual.';
export const FILTER_SPEED_TEMPLATE = '{filter} em **{speed}x**.';
export const LOOP_SET_TEMPLATE = 'Modo de repetição definido como **{mode}**.';
export const VOLUME_SET_TEMPLATE = 'Volume definido para **{volume}%**.';
export const JOINED_TEMPLATE = 'Conectado ao canal de voz **{channel}**.';
export const LEFT_RESPONSE = 'Desconectado do canal de voz e sessão encerrada.';
export const ALREADY_CONNECTED_RESPONSE = 'O bot já está conectado a este canal de voz.';

export const NOW_PLAYING_EMBED_TITLE = 'Tocando agora';
export const NOW_PLAYING_FOOTER_TEMPLATE = 'Pedida por {user}.';
export const NOW_PLAYING_PROGRESS_TEMPLATE = '{bar} {elapsed} / {duration}';
export const NOW_PLAYING_VOLUME_FIELD_NAME = 'Volume';
export const NOW_PLAYING_LOOP_FIELD_NAME = 'Repetição';
export const NOW_PLAYING_FILTER_FIELD_NAME = 'Filtro';
export const NOW_PLAYING_STATE_FIELD_NAME = 'Estado';
export const NOW_PLAYING_PAUSED_LABEL = 'Pausado';
export const NOW_PLAYING_PLAYING_LABEL = 'Tocando';
export const GRAB_EMBED_TITLE = 'Música salva';
export const GRAB_FOOTER_TEMPLATE = 'Salva por {user}.';

export const QUEUE_EMPTY_RESPONSE = 'Não há músicas na fila para salvar.';
export const QUEUE_EMBED_TITLE = 'Fila de reprodução';
export const QUEUE_CURRENT_TEMPLATE = '**Tocando:** {title}\n\n';
export const QUEUE_UPCOMING_HEADER = '**Próximas:**\n';
export const QUEUE_ITEM_TEMPLATE = '{index}. {title}\n';
export const QUEUE_FOOTER_TEMPLATE = '{count} música(s) na fila.';

export const HISTORY_COMMAND_NAME = 'history';
export const HISTORY_COMMAND_DESCRIPTION = 'Mostra ou limpa o histórico de músicas.';
export const HISTORY_VIEW_SUBCOMMAND = 'ver';
export const HISTORY_VIEW_SUBCOMMAND_DESCRIPTION = 'Mostra o histórico recente deste servidor.';
export const HISTORY_CLEAR_SUBCOMMAND = 'limpar';
export const HISTORY_CLEAR_SUBCOMMAND_DESCRIPTION = 'Limpa o histórico deste servidor.';

export const PLAYLIST_COMMAND_NAME = 'playlist';
export const PLAYLIST_COMMAND_DESCRIPTION = 'Gerencia playlists salvas deste servidor.';
export const PLAYLIST_CREATE_SUBCOMMAND = 'criar';
export const PLAYLIST_CREATE_SUBCOMMAND_DESCRIPTION = 'Cria uma nova playlist.';
export const PLAYLIST_DELETE_SUBCOMMAND = 'deletar';
export const PLAYLIST_DELETE_SUBCOMMAND_DESCRIPTION = 'Remove uma playlist.';
export const PLAYLIST_RENAME_SUBCOMMAND = 'renomear';
export const PLAYLIST_RENAME_SUBCOMMAND_DESCRIPTION = 'Renomeia uma playlist.';
export const PLAYLIST_ADD_SUBCOMMAND = 'adicionar';
export const PLAYLIST_ADD_SUBCOMMAND_DESCRIPTION = 'Adiciona a música atual a uma playlist.';
export const PLAYLIST_REMOVE_SUBCOMMAND = 'remover';
export const PLAYLIST_REMOVE_SUBCOMMAND_DESCRIPTION = 'Remove uma música de uma playlist.';
export const PLAYLIST_LIST_SUBCOMMAND = 'listar';
export const PLAYLIST_LIST_SUBCOMMAND_DESCRIPTION = 'Lista as playlists salvas.';
export const PLAYLIST_VIEW_SUBCOMMAND = 'ver';
export const PLAYLIST_VIEW_SUBCOMMAND_DESCRIPTION = 'Mostra as músicas de uma playlist.';
export const PLAYLIST_PLAY_SUBCOMMAND = 'tocar';
export const PLAYLIST_PLAY_SUBCOMMAND_DESCRIPTION = 'Carrega uma playlist na fila.';
export const PLAYLIST_SAVE_SUBCOMMAND = 'salvar';
export const PLAYLIST_SAVE_SUBCOMMAND_DESCRIPTION =
  'Salva a música atual e as próximas da fila em uma playlist.';
export const PLAYLIST_OVERWRITE_OPTION_NAME = 'sobrescrever';
export const PLAYLIST_OVERWRITE_OPTION_DESCRIPTION =
  'Substitui o conteúdo da playlist em vez de anexar as músicas.';
export const PLAYLIST_NAME_OPTION_NAME = 'nome';
export const PLAYLIST_NAME_OPTION_DESCRIPTION = 'Nome da playlist.';
export const PLAYLIST_NEW_NAME_OPTION_NAME = 'novo_nome';
export const PLAYLIST_NEW_NAME_OPTION_DESCRIPTION = 'Novo nome da playlist.';
export const PLAYLIST_POSITION_OPTION_NAME = 'posicao';
export const PLAYLIST_POSITION_OPTION_DESCRIPTION =
  'Posição da música na playlist (começando em 1).';

export const SETTINGS_COMMAND_NAME = 'settings';
export const SETTINGS_COMMAND_DESCRIPTION = 'Mostra ou altera configurações do servidor.';
export const SETTINGS_VIEW_SUBCOMMAND = 'ver';
export const SETTINGS_VIEW_SUBCOMMAND_DESCRIPTION = 'Mostra as configurações atuais do servidor.';
export const SETTINGS_VOLUME_SUBCOMMAND = 'volume';
export const SETTINGS_VOLUME_SUBCOMMAND_DESCRIPTION = 'Define o volume padrão da guild.';
export const SETTINGS_IDLE_SUBCOMMAND = 'idle';
export const SETTINGS_IDLE_SUBCOMMAND_DESCRIPTION = 'Define o tempo de inatividade em segundos.';
export const SETTINGS_VOLUME_OPTION_NAME = 'nivel';
export const SETTINGS_VOLUME_OPTION_DESCRIPTION = 'Volume padrão (0-100).';
export const SETTINGS_IDLE_OPTION_NAME = 'segundos';
export const SETTINGS_IDLE_OPTION_DESCRIPTION = 'Tempo de inatividade antes de desconectar.';

export const HISTORY_EMBED_TITLE = 'Histórico de reprodução';
export const HISTORY_EMPTY_RESPONSE = 'O histórico deste servidor está vazio.';
export const HISTORY_CLEARED_RESPONSE = 'Histórico limpo com sucesso.';
export const HISTORY_FOOTER_TEMPLATE = '{count} música(s) no histórico.';

export const PLAYLIST_CREATED_TEMPLATE = 'Playlist **{name}** criada.';
export const PLAYLIST_DELETED_TEMPLATE = 'Playlist **{name}** removida.';
export const PLAYLIST_RENAMED_TEMPLATE = 'Playlist **{oldName}** renomeada para **{newName}**.';
export const PLAYLIST_SONG_ADDED_TEMPLATE = 'Música **{title}** adicionada à playlist **{name}**.';
export const PLAYLIST_SONG_REMOVED_TEMPLATE = 'Música **{title}** removida da playlist **{name}**.';
export const PLAYLIST_EMPTY_RESPONSE = 'Nenhuma playlist salva neste servidor.';
export const PLAYLIST_NOT_FOUND_RESPONSE = 'Playlist não encontrada.';
export const PLAYLIST_ALREADY_EXISTS_RESPONSE = 'Já existe uma playlist com esse nome.';
export const PLAYLIST_FULL_RESPONSE = 'Essa playlist atingiu o limite máximo de músicas.';
export const PLAYLIST_SONG_NOT_FOUND_RESPONSE = 'A posição informada não existe nessa playlist.';
export const INVALID_PLAYLIST_NAME_RESPONSE = 'Informe um nome de playlist válido.';
export const INVALID_IDLE_TIMEOUT_RESPONSE = 'O tempo de inatividade informado é inválido.';
export const ADMIN_PERMISSION_RESPONSE =
  'Apenas o dono do servidor, administradores ou membros com permissão para gerenciar o servidor podem alterar as configurações.';
export const STORAGE_FAILED_RESPONSE = 'Não foi possível acessar os dados persistidos.';
export const PLAYLIST_LIST_EMBED_TITLE = 'Playlists salvas';
export const PLAYLIST_DETAILS_EMBED_TITLE = 'Playlist: {name}';
export const PLAYLIST_LOADED_TEMPLATE =
  'Playlist **{name}** carregada: {count} faixa(s) enfileirada(s).';
export const PLAYLIST_SONGS_EMPTY_RESPONSE = 'Essa playlist está vazia.';
export const PLAYLIST_SAVED_EMBED_TITLE = 'Fila salva';
export const PLAYLIST_SAVED_TEMPLATE = 'Playlist **{name}** agora tem {count} faixa(s).';
export const PLAYLIST_SAVED_ADDED_FIELD_NAME = 'Faixas adicionadas';
export const PLAYLIST_SAVED_OVERWRITTEN_FIELD_NAME = 'Playlist substituída';

export const SETTINGS_EMBED_TITLE = 'Configurações do servidor';
export const SETTINGS_VIEW_TEMPLATE =
  'Volume padrão: **{volume}%**\nTempo de inatividade: **{idleSeconds}s**';
export const SETTINGS_UPDATED_TEMPLATE =
  'Configurações atualizadas. Volume padrão: **{volume}%**. Inatividade: **{idleSeconds}s**.';

export const HELP_COMMAND_NAME = 'help';
export const HELP_COMMAND_DESCRIPTION =
  'Lista os comandos disponíveis ou mostra os detalhes de um comando.';
export const HELP_COMMAND_OPTION_NAME = 'comando';
export const HELP_COMMAND_OPTION_DESCRIPTION = 'Nome do comando que deseja consultar.';
export const HELP_EMBED_TITLE = 'Comandos disponíveis';
export const HELP_EMBED_FOOTER_TEMPLATE = '{count} comando(s) disponível(is).';
export const HELP_DETAILS_TITLE_TEMPLATE = '/{command}';
export const HELP_DETAILS_CATEGORY_FIELD_NAME = 'Categoria';
export const HELP_DETAILS_SUBCOMMANDS_FIELD_NAME = 'Subcomandos';
export const HELP_DETAILS_OPTIONS_FIELD_NAME = 'Opções';
export const HELP_DETAILS_USAGE_FIELD_NAME = 'Uso';
export const HELP_COMMAND_USAGE_TEMPLATE = '/{command}';
export const HELP_DETAILS_USAGE_TEMPLATE = '/{command} {arguments}';
export const HELP_SUBCOMMAND_ITEM_TEMPLATE = '/{command} {subcommand} — {description}';
export const HELP_OPTION_ITEM_TEMPLATE = '{name} — {description}';
export const HELP_FALLBACK_DESCRIPTION = 'Sem descrição disponível.';
export const HELP_UNKNOWN_COMMAND_TEMPLATE = 'Comando `{command}` não encontrado.';

export const STATS_EMBED_FOOTER = 'Diagnóstico gerado a pedido.';
export const STATS_UPTIME_TEMPLATE = '{days}d {hours}h {minutes}m {seconds}s';
export const STATS_VERSION_ENGINES = Object.freeze({
  ytDlp: 'yt-dlp',
  ffmpeg: 'FFmpeg',
  node: 'Node',
});

// Ativação e automação da sessão (`/autoplay`, `/247`, `/sleeptimer`).
export const AUTOPLAY_COMMAND_NAME = 'autoplay';
export const AUTOPLAY_COMMAND_DESCRIPTION =
  'Liga ou desliga a reprodução automática de músicas recomendadas ao fim da fila.';

export const TWENTY_FOUR_SEVEN_COMMAND_NAME = '247';
export const TWENTY_FOUR_SEVEN_COMMAND_DESCRIPTION =
  'Liga ou desliga o modo 24/7, que mantém o bot na call sem sair por inatividade.';

export const SLEEPTIMER_COMMAND_NAME = 'sleeptimer';
export const SLEEPTIMER_COMMAND_DESCRIPTION =
  'Encerra a reprodução depois de alguns minutos (0 cancela o temporizador).';
export const SLEEPTIMER_MINUTES_OPTION_NAME = 'minutos';
export const SLEEPTIMER_MINUTES_OPTION_DESCRIPTION =
  'Minutos até encerrar; 0 cancela o temporizador ativo.';

export const AUTOPLAY_ENABLED_RESPONSE = 'Reprodução automática **ativada**.';
export const AUTOPLAY_DISABLED_RESPONSE = 'Reprodução automática **desativada**.';
export const TWENTY_FOUR_SEVEN_ENABLED_RESPONSE =
  'Modo **24/7 ativado**: o bot permanece na call mesmo com a fila vazia.';
export const TWENTY_FOUR_SEVEN_DISABLED_RESPONSE = 'Modo **24/7 desativado**.';
export const SLEEP_TIMER_SET_TEMPLATE = 'Reprodução encerra em **{minutes} minuto(s)**.';
export const SLEEP_TIMER_CANCELLED_RESPONSE = 'Temporizador de sono cancelado.';
export const SLEEP_TIMER_EXPIRED_RESPONSE =
  '⏰ Temporizador de sono encerrado: reprodução parada e fila limpa.';
export const INVALID_SLEEP_TIMER_RESPONSE =
  'Minutos inválidos. Use um valor entre 1 e 480, ou 0 para cancelar.';

// Administração por guild (`/announce`, `/restrictchannels`).
export const ANNOUNCE_COMMAND_NAME = 'announce';
export const ANNOUNCE_COMMAND_DESCRIPTION =
  'Liga ou desliga o aviso automático da música que começa a tocar.';
export const ANNOUNCE_ENABLED_OPTION_NAME = 'ativo';
export const ANNOUNCE_ENABLED_OPTION_DESCRIPTION = 'Liga (true) ou desliga (false) os avisos.';
export const ANNOUNCE_ENABLED_RESPONSE = 'Avisos de "tocando agora" **ativados** neste servidor.';
export const ANNOUNCE_DISABLED_RESPONSE =
  'Avisos de "tocando agora" **desativados** neste servidor.';

export const RESTRICT_CHANNELS_COMMAND_NAME = 'restrictchannels';
export const RESTRICT_CHANNELS_COMMAND_DESCRIPTION =
  'Restringe os comandos de música e fila a canais de texto específicos.';
export const RESTRICT_CHANNELS_ADD_SUBCOMMAND = 'adicionar';
export const RESTRICT_CHANNELS_ADD_SUBCOMMAND_DESCRIPTION =
  'Permite os comandos de música também neste canal.';
export const RESTRICT_CHANNELS_REMOVE_SUBCOMMAND = 'remover';
export const RESTRICT_CHANNELS_REMOVE_SUBCOMMAND_DESCRIPTION =
  'Remove um canal da lista de canais permitidos.';
export const RESTRICT_CHANNELS_LIST_SUBCOMMAND = 'listar';
export const RESTRICT_CHANNELS_LIST_SUBCOMMAND_DESCRIPTION =
  'Mostra os canais permitidos para os comandos de música.';
export const RESTRICT_CHANNELS_CLEAR_SUBCOMMAND = 'limpar';
export const RESTRICT_CHANNELS_CLEAR_SUBCOMMAND_DESCRIPTION =
  'Libera os comandos de música em todos os canais.';
export const RESTRICT_CHANNELS_CHANNEL_OPTION_NAME = 'canal';
export const RESTRICT_CHANNELS_CHANNEL_OPTION_DESCRIPTION =
  'Canal de texto a remover da lista (padrão: este canal).';

export const RESTRICTED_CHANNEL_ADDED_TEMPLATE =
  'Canal {channel} **adicionado** aos canais permitidos para música.';
export const RESTRICTED_CHANNEL_REMOVED_TEMPLATE =
  'Canal {channel} **removido** dos canais permitidos para música.';
export const RESTRICTED_CHANNELS_CLEARED_RESPONSE =
  'Restrição removida: os comandos de música funcionam em todos os canais.';
export const RESTRICTED_CHANNELS_EMPTY_RESPONSE =
  'Não há canais restritos: os comandos de música funcionam em todos os canais.';
export const RESTRICTED_CHANNELS_LIST_EMPTY_RESPONSE =
  'Nenhum canal permite os comandos de música no momento.';
export const RESTRICTED_CHANNELS_EMBED_TITLE = 'Canais permitidos';
export const RESTRICTED_CHANNELS_FOOTER_TEMPLATE =
  '{count} canal(is) permitido(s) para os comandos de música.';
export const RESTRICTED_CHANNELS_ITEM_TEMPLATE = '{index}. {channel}\n';
export const UNKNOWN_CHANNEL_LABEL = 'canal desconhecido';
export const CHANNEL_MENTION_TEMPLATE = '<#{channelId}>';
export const INVALID_CHANNEL_RESPONSE = 'Selecione um canal de texto válido.';
export const CHANNEL_ALREADY_RESTRICTED_RESPONSE = 'Esse canal já está na lista de permitidos.';
export const CHANNEL_NOT_RESTRICTED_RESPONSE = 'Esse canal não está na lista de permitidos.';
export const CHANNEL_NOT_ALLOWED_RESPONSE =
  'Os comandos de música estão restritos a outros canais deste servidor.';

// Painel de controle (`/musicpanel`) com botões.
export const MUSICPANEL_COMMAND_NAME = 'musicpanel';
export const MUSICPANEL_COMMAND_DESCRIPTION =
  'Publica o painel do player com botões de pausar, pular, parar, repetir e embaralhar.';
export const PANEL_EMBED_TITLE = 'Central de música';
export const PANEL_EMPTY_DESCRIPTION =
  'Nenhuma música tocando. Use **/play** para começar uma sessão neste canal.';
export const PANEL_FOOTER_TEXT = 'Use os botões para controlar a sessão.';
export const PANEL_BUTTON_PAUSE_LABEL = 'Pausar';
export const PANEL_BUTTON_RESUME_LABEL = 'Retomar';
export const PANEL_BUTTON_SKIP_LABEL = 'Pular';
export const PANEL_BUTTON_STOP_LABEL = 'Parar';
export const PANEL_BUTTON_LOOP_LABEL = 'Repetir';
export const PANEL_BUTTON_SHUFFLE_LABEL = 'Embaralhar';
export const PANEL_BUTTON_LABELS = Object.freeze({
  [PANEL_ACTION_SKIP]: PANEL_BUTTON_SKIP_LABEL,
  [PANEL_ACTION_STOP]: PANEL_BUTTON_STOP_LABEL,
  [PANEL_ACTION_LOOP]: PANEL_BUTTON_LOOP_LABEL,
  [PANEL_ACTION_SHUFFLE]: PANEL_BUTTON_SHUFFLE_LABEL,
});
export const QUEUE_EMPTY_FIELD_NAME = 'Na fila';
export const PANEL_OWNER_RESPONSE = 'Apenas quem abriu o painel pode usar estes botões.';
export const PANEL_NO_SESSION_RESPONSE = 'Não há uma sessão de música ativa neste servidor.';

export const HELP_CATEGORY_LABELS = Object.freeze({
  music: 'Música',
  queue: 'Fila',
  developer: 'Desenvolvedor',
  admin: 'Administração',
  utility: 'Utilidades',
});
export const HELP_CATEGORY_ORDER = Object.freeze([
  'music',
  'queue',
  'developer',
  'admin',
  'utility',
]);
export const HELP_COMMAND_CATEGORIES = Object.freeze({
  [PLAY_COMMAND_NAME]: 'music',
  [SEARCH_COMMAND_NAME]: 'music',
  [PAUSE_COMMAND_NAME]: 'music',
  [RESUME_COMMAND_NAME]: 'music',
  [SKIP_COMMAND_NAME]: 'music',
  [STOP_COMMAND_NAME]: 'music',
  [LOOP_COMMAND_NAME]: 'music',
  [VOLUME_COMMAND_NAME]: 'music',
  [FILTER_COMMAND_NAME]: 'music',
  [JOIN_COMMAND_NAME]: 'music',
  [LEAVE_COMMAND_NAME]: 'music',
  [QUEUE_COMMAND_NAME]: 'queue',
  [QUEUE_REMOVE_COMMAND_NAME]: 'queue',
  [QUEUE_CLEAR_COMMAND_NAME]: 'queue',
  [QUEUE_SHUFFLE_COMMAND_NAME]: 'queue',
  [QUEUE_MOVE_COMMAND_NAME]: 'queue',
  [QUEUE_PREVIOUS_COMMAND_NAME]: 'queue',
  [QUEUE_SKIPTO_COMMAND_NAME]: 'queue',
  [QUEUE_REMOVEDUPS_COMMAND_NAME]: 'queue',
  [REPLAY_COMMAND_NAME]: 'music',
  [FIRSTPLAY_COMMAND_NAME]: 'music',
  [NOWPLAYING_COMMAND_NAME]: 'music',
  [GRAB_COMMAND_NAME]: 'music',
  [SEEK_COMMAND_NAME]: 'music',
  [FORWARD_COMMAND_NAME]: 'music',
  [REWIND_COMMAND_NAME]: 'music',
  [AUTOPLAY_COMMAND_NAME]: 'music',
  [MUSICPANEL_COMMAND_NAME]: 'music',
  [SLEEPTIMER_COMMAND_NAME]: 'music',
  [HISTORY_COMMAND_NAME]: 'queue',
  [PLAYLIST_COMMAND_NAME]: 'queue',
  [SETTINGS_COMMAND_NAME]: 'admin',
  [TWENTY_FOUR_SEVEN_COMMAND_NAME]: 'admin',
  [ANNOUNCE_COMMAND_NAME]: 'admin',
  [RESTRICT_CHANNELS_COMMAND_NAME]: 'admin',
  [STATS_COMMAND_NAME]: 'developer',
  [PING_COMMAND_NAME]: 'utility',
  [HELP_COMMAND_NAME]: 'utility',
});

export const VALIDATION_RESPONSES = Object.freeze({
  [ERROR_CODES.BOT_PERMISSIONS]: NO_BOT_PERMISSIONS_RESPONSE,
  [ERROR_CODES.INVALID_QUERY]: INVALID_QUERY_RESPONSE,
  [ERROR_CODES.UNSUPPORTED_SOURCE]: UNSUPPORTED_SOURCE_RESPONSE,
  [ERROR_CODES.NO_ACTIVE_PLAYER]: NO_ACTIVE_PLAYER_RESPONSE,
  [ERROR_CODES.NO_CURRENT_SONG]: NO_CURRENT_SONG_RESPONSE,
  [ERROR_CODES.INVALID_PLAYER_STATE]: INVALID_STATE_RESPONSE,
  [ERROR_CODES.INVALID_QUEUE_POSITION]: INVALID_QUEUE_POSITION_RESPONSE,
  [ERROR_CODES.INSUFFICIENT_UPCOMING]: INSUFFICIENT_UPCOMING_RESPONSE,
  [ERROR_CODES.INVALID_LOOP_MODE]: INVALID_LOOP_MODE_RESPONSE,
  [ERROR_CODES.INVALID_VOLUME]: INVALID_VOLUME_RESPONSE,
  [ERROR_CODES.INVALID_AUDIO_FILTER]: INVALID_AUDIO_FILTER_RESPONSE,
  [ERROR_CODES.PREVIOUS_SONG_UNAVAILABLE]: PREVIOUS_SONG_UNAVAILABLE_RESPONSE,
  [ERROR_CODES.SEEK_FAILED]: SEEK_FAILED_RESPONSE,
  [ERROR_CODES.DIRECT_MESSAGE_FAILED]: DIRECT_MESSAGE_FAILED_RESPONSE,
  [ERROR_CODES.INVALID_PLAYLIST_NAME]: INVALID_PLAYLIST_NAME_RESPONSE,
  [ERROR_CODES.INVALID_IDLE_TIMEOUT]: INVALID_IDLE_TIMEOUT_RESPONSE,
  [ERROR_CODES.INVALID_SLEEP_TIMER]: INVALID_SLEEP_TIMER_RESPONSE,
  [ERROR_CODES.INVALID_CHANNEL]: INVALID_CHANNEL_RESPONSE,
  [ERROR_CODES.CHANNEL_ALREADY_RESTRICTED]: CHANNEL_ALREADY_RESTRICTED_RESPONSE,
  [ERROR_CODES.CHANNEL_NOT_RESTRICTED]: CHANNEL_NOT_RESTRICTED_RESPONSE,
  [ERROR_CODES.RESTRICTED_CHANNELS_EMPTY]: RESTRICTED_CHANNELS_EMPTY_RESPONSE,
  [ERROR_CODES.CHANNEL_NOT_ALLOWED]: CHANNEL_NOT_ALLOWED_RESPONSE,
  [ERROR_CODES.ADMIN_PERMISSION]: ADMIN_PERMISSION_RESPONSE,
});
