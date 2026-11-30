export const PING_COMMAND_NAME = 'ping';
export const PING_COMMAND_DESCRIPTION = 'Verifica se o bot está respondendo.';
export const PING_RESPONSE = 'Pong! O bot está online e respondendo.';

export const PLAY_COMMAND_NAME = 'play';
export const PLAY_COMMAND_DESCRIPTION = 'Adiciona uma música à fila e reproduz.';
export const PLAY_QUERY_OPTION_NAME = 'query';
export const PLAY_QUERY_OPTION_DESCRIPTION = 'URL de áudio ou termo de busca da música.';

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
export const DOWNLOAD_FAILED_RESPONSE = 'Não foi possível obter o áudio dessa música.';
export const PLAYBACK_FAILED_RESPONSE = 'Não foi possível concluir a operação de reprodução.';
export const INVALID_STATE_RESPONSE = 'O player não está no estado necessário para esta ação.';

export const PLAY_ADDED_TEMPLATE = 'Adicionada à fila: **{title}**.';
export const PAUSED_RESPONSE = 'Reprodução pausada.';
export const RESUMED_RESPONSE = 'Reprodução retomada.';
export const SKIPPED_RESPONSE = 'Música pulada.';
export const STOPPED_RESPONSE = 'Reprodução encerrada e fila limpa.';

export const QUEUE_EMPTY_RESPONSE = 'A fila está vazia.';
export const QUEUE_EMBED_TITLE = 'Fila de reprodução';
export const QUEUE_CURRENT_TEMPLATE = '**Tocando:** {title}\n\n';
export const QUEUE_UPCOMING_HEADER = '**Próximas:**\n';
export const QUEUE_ITEM_TEMPLATE = '{index}. {title}\n';
export const QUEUE_FOOTER_TEMPLATE = '{count} música(s) na fila.';
