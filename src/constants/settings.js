export const DEFAULT_LOG_LEVEL = 'info';
export const DEFAULT_VOLUME = 100;
export const MIN_VOLUME = 0;
export const MAX_VOLUME = 100;
export const MIN_QUEUE_POSITION = 1;
export const MIN_SHUFFLE_TRACKS = 2;
export const MAX_QUEUE_SIZE = 100;
export const MAX_PLAYLIST_ITEMS = 50;
export const MAX_HISTORY_ITEMS = 50;
export const MAX_PLAYLIST_SONGS = 100;
export const PLAYLIST_NAME_MAX_LENGTH = 60;
export const QUEUE_DISPLAY_LIMIT = 10;
export const QUEUE_TITLE_MAX_LENGTH = 60;
export const EMBED_TITLE_MAX_LENGTH = 256;
export const EMBED_DESCRIPTION_MAX_LENGTH = 4096;
export const EMBED_ACCENT_COLOR = 0x2ecc71;
export const SELECT_OPTION_LABEL_MAX_LENGTH = 100;
export const SELECT_OPTION_DESCRIPTION_MAX_LENGTH = 100;
export const SELECT_OPTION_VALUE_MAX_LENGTH = 100;
export const EMBED_FIELD_VALUE_MAX_LENGTH = 1024;
export const SEARCH_RESULTS_LIMIT = 5;
export const SEARCH_MENU_TIMEOUT_MS = 60000;
export const SEARCH_MENU_ID_PREFIX = 'search:';
export const CHOICE_BUTTON_ID_PREFIX = 'choice:';
export const TIME_PAD_LENGTH = 2;
export const FAILURE_DETAIL_MAX_LENGTH = 180;

export const DEFAULT_PIPER_VOLUME = 1;
export const DEFAULT_PIPER_LENGTH_SCALE = 1.05;
export const DEFAULT_PIPER_SENTENCE_SILENCE = 0.2;

export const DEFAULT_LOCAL_MUSIC_DIRECTORY = 'data/music';
export const SPOTIFY_REQUEST_TIMEOUT_MS = 10000;
export const SPOTIFY_TRACK_RESOLUTION_CONCURRENCY = 3;
export const MILLISECONDS_PER_SECOND = 1000;

export const DEFAULT_IDLE_TIMEOUT_MS = 300000;
export const MIN_IDLE_TIMEOUT_MS = 30000;
export const MAX_IDLE_TIMEOUT_MS = 1800000;
export const IDLE_TIMEOUT_MS = DEFAULT_IDLE_TIMEOUT_MS;
export const VOICE_CONNECTION_TIMEOUT_MS = 20000;
export const PLAYBACK_START_TIMEOUT_MS = 20000;
export const PLAYBACK_MAX_CONSECUTIVE_FAILURES = 3;
export const YT_DLP_TIMEOUT_MS = 30000;
export const YT_DLP_MAX_BUFFER_BYTES = 5 * 1024 * 1024;
export const YT_DLP_JSON_MAX_BUFFER_BYTES = 16 * 1024 * 1024;
export const YT_DLP_SUCCESS_EXIT_CODE = 0;
export const YT_DLP_BASE_ARGS = Object.freeze(['--no-warnings']);
export const YT_DLP_COOKIES_ARG = '--cookies';
export const PROCESS_TERMINATION_SIGNAL = 'SIGTERM';
// Um FFmpeg bloqueado lendo `pipe:0` ignora SIGTERM; para liberar a sessão o
// processo filho precisa ser encerrado com SIGKILL.
export const FFMPEG_TERMINATION_SIGNAL = 'SIGKILL';
export const SECONDS_PER_MINUTE = 60;
export const SECONDS_PER_HOUR = 3600;
export const SEEK_TIME_PART_SEPARATOR = ':';
export const SEEK_TIME_MAX_PARTS = 3;
export const MIN_SEEK_SECONDS = 0;
// Intervalo mínimo para o `/seek` marcar o ponto: abaixo disso a música já está
// praticamente ali e reiniciar o FFmpeg só causaria uma pausa.
export const MIN_SEEK_TOLERANCE_MS = 1000;
export const DEFAULT_SEEK_SECONDS = 10;
export const MAX_SEEK_OFFSET_SECONDS = 600;
export const PROGRESS_BAR_LENGTH = 10;
export const PROGRESS_BAR_FILLED = '▬';
export const PROGRESS_BAR_TRACK = '▭';
export const PROGRESS_BAR_MARKER = '🔘';
export const STREAM_CACHE_TTL_MS = 60000;
export const MILLISECONDS_PER_MINUTE = SECONDS_PER_MINUTE * MILLISECONDS_PER_SECOND;

// Automações por guild: 24/7 mantém a conexão sem o timer de inatividade,
// autoplay completa a fila com recomendações e os avisos de faixa são opcionais.
export const DEFAULT_TWENTY_FOUR_SEVEN = false;
export const DEFAULT_AUTOPLAY = false;
export const DEFAULT_ANNOUNCE_NOW_PLAYING = true;
export const DEFAULT_ALLOWED_TEXT_CHANNEL_IDS = Object.freeze([]);
// As recomendações buscam por "<artista/título> mix" e nunca repetem as faixas
// recentes da sessão que casam com o título destas.
export const AUTOPLAY_QUERY_TEMPLATE = '{title} mix';
export const AUTOPLAY_SESSION_HISTORY_DEPTH = 10;
export const AUTOPLAY_CANDIDATE_LIMIT = 5;

// `/sleeptimer`: `0` cancela; o teto é uma sessão longa (8 horas).
export const SLEEP_TIMER_OFF_MINUTES = 0;
export const MIN_SLEEP_TIMER_MINUTES = 1;
export const MAX_SLEEP_TIMER_MINUTES = 480;

// Painel de controle: os botões carregam o guild e a ação em `panel:...`.
export const PANEL_BUTTON_ID_PREFIX = 'panel:';
export const PANEL_ACTION_PAUSE_RESUME = 'pause-resume';
export const PANEL_ACTION_SKIP = 'skip';
export const PANEL_ACTION_STOP = 'stop';
export const PANEL_ACTION_LOOP = 'loop';
export const PANEL_ACTION_SHUFFLE = 'shuffle';
export const PANEL_ACTIONS = Object.freeze([
  PANEL_ACTION_PAUSE_RESUME,
  PANEL_ACTION_SKIP,
  PANEL_ACTION_STOP,
  PANEL_ACTION_LOOP,
  PANEL_ACTION_SHUFFLE,
]);
export const PANEL_ID_SEPARATOR = ':';
export const PANEL_ID_PART_COUNT = 3;

// Cache persistente de metadados/buscas e cache de áudio baixado em disco.
export const CACHE_COLLECTION = 'cache';
export const METADATA_CACHE_TTL_MS = 60 * MILLISECONDS_PER_MINUTE;
export const METADATA_CACHE_MAX_ENTRIES = 500;
export const AUDIO_CACHE_ENABLED = true;
export const AUDIO_CACHE_MAX_BYTES = 1024 * 1024 * 1024;
export const AUDIO_CACHE_TTL_MS = 24 * 60 * MILLISECONDS_PER_MINUTE;
export const AUDIO_CACHE_DIRECTORY = 'audio';
export const BYTES_PER_MEGABYTE = 1024 * 1024;
export const CACHE_AUDIO_FILE_EXTENSION = '.audio';
export const JSON_FILE_EXTENSION = '.json';
export const EMPTY_FILE_SIZE = 0;

export const UNKNOWN_VERSION_LABEL = 'desconhecido';
export const VERSION_TIMEOUT_MS = 5000;
export const VERSION_OUTPUT_MAX_BYTES = 4096;
export const VERSION_QUERY_TIMEOUT_SIGNAL = 'SIGKILL';

export const FFMPEG_BINARY = 'ffmpeg';
export const FFMPEG_BASE_ARGS = Object.freeze(['-hide_banner', '-loglevel', 'error']);
export const FFMPEG_PROBE_ARGS = Object.freeze([
  '-analyzeduration',
  '10000000',
  '-probesize',
  '10000000',
]);
export const FFMPEG_RECONNECT_ARGS = Object.freeze([
  '-reconnect',
  '1',
  '-reconnect_streamed',
  '1',
  '-reconnect_delay_max',
  '5',
]);
export const FFMPEG_ARGS = Object.freeze([...FFMPEG_BASE_ARGS, ...FFMPEG_RECONNECT_ARGS]);
// `-ss` antes de `-i` (busca por entrada) reinicia a leitura no ponto pedido
// antes de decodificar o áudio.
export const FFMPEG_SEEK_ARGUMENT = '-ss';
export const FFMPEG_INPUT_ARGUMENT = '-i';
export const FFMPEG_INPUT_PIPE = 'pipe:0';
export const FFMPEG_OUTPUT_ARGS = Object.freeze(['-vn', '-ac', '2', '-f', 'opus', 'pipe:1']);
export const EPIPE_ERROR_CODE = 'EPIPE';
export const FFMPEG_VOLUME_FILTER_ARGUMENT = '-af';
export const FFMPEG_VOLUME_FILTER_NAME = 'volume';
export const FFMPEG_FILTER_CHAIN_SEPARATOR = ',';
export const NEUTRAL_VOLUME_SCALAR = 1;
export const AUDIO_FILTERS = Object.freeze({
  OFF: 'off',
  BASSBOOST: 'bassboost',
  NIGHTCORE: 'nightcore',
  VAPORWAVE: 'vaporwave',
  EIGHT_D: '8d',
  KARAOKE: 'karaoke',
  LOFI: 'lofi',
  SLOWMODE: 'slowmode',
  CHIPMUNK: 'chipmunk',
  EARRAPE: 'earrape',
  SPEED: 'speed',
});
export const DEFAULT_AUDIO_FILTER = AUDIO_FILTERS.OFF;
// Presets FFmpeg aplicados na cadeia `-af` antes do filtro de volume.
export const AUDIO_FILTER_PRESETS = Object.freeze({
  [AUDIO_FILTERS.OFF]: '',
  [AUDIO_FILTERS.BASSBOOST]: 'bass=g=15,dynaudnorm=f=200',
  [AUDIO_FILTERS.NIGHTCORE]: 'atempo=1.2,asetrate=48000*1.25',
  [AUDIO_FILTERS.VAPORWAVE]: 'atempo=0.8,asetrate=48000*0.8',
  [AUDIO_FILTERS.EIGHT_D]: 'apulsator=hz=0.09',
  // `pan=stereo|c0=c0-c1` remove o vocal central (mono mix / karaokê).
  [AUDIO_FILTERS.KARAOKE]: 'pan=stereo|c0=c0-c1|c1=c1-c0',
  // Graves atenuados, só a faixa do meio e um corte seco nas altas frequências.
  [AUDIO_FILTERS.LOFI]: 'highpass=f=200,lowpass=f=3000,volume=0.8',
  [AUDIO_FILTERS.SLOWMODE]: 'atempo=0.8',
  [AUDIO_FILTERS.CHIPMUNK]: 'asetrate=48000*1.3,aresample=48000,atempo=1.15',
  [AUDIO_FILTERS.EARRAPE]: 'volume=6,bass=g=15,treble=g=8',
  // Preset sem harmônicos próprios: a velocidade vem da opção `velocidade`.
  [AUDIO_FILTERS.SPEED]: '',
});
export const FFMPEG_SPEED_FILTER_NAME = 'atempo';
export const MIN_PLAYBACK_SPEED = 0.5;
export const MAX_PLAYBACK_SPEED = 2;
export const DEFAULT_PLAYBACK_SPEED = 1;
export const PLAYBACK_SPEED_DECIMAL_PLACES = 2;
export const FFMPEG_SUCCESS_EXIT_CODE = 0;
export const FFMPEG_STDERR_MAX_LENGTH = 2048;

export const INTERNAL_EVENTS = Object.freeze({
  VOICE_DISCONNECTED: 'VOICE_DISCONNECTED',
});

export const ENV_KEYS = Object.freeze({
  DISCORD_TOKEN: 'DISCORD_TOKEN',
  CLIENT_ID: 'CLIENT_ID',
  LOG_LEVEL: 'LOG_LEVEL',
  TARGET_USER_IDS: 'TARGET_USER_IDS',
  TARGET_CHANNEL_IDS: 'TARGET_CHANNEL_IDS',
  PIPER_MODEL: 'PIPER_MODEL',
  PIPER_VOLUME: 'PIPER_VOLUME',
  PIPER_LENGTH_SCALE: 'PIPER_LENGTH_SCALE',
  PIPER_SENTENCE_SILENCE: 'PIPER_SENTENCE_SILENCE',
  YT_DLP_PATH: 'YT_DLP_PATH',
  YT_DLP_COOKIES_FILE: 'YT_DLP_COOKIES_FILE',
  FFMPEG_PATH: 'FFMPEG_PATH',
  LOCAL_MUSIC_ENABLED: 'LOCAL_MUSIC_ENABLED',
  LOCAL_MUSIC_PATH: 'LOCAL_MUSIC_PATH',
  DATA_DIR: 'DATA_DIR',
});

export const PLAYER_STATES = Object.freeze({
  IDLE: 'IDLE',
  CONNECTING: 'CONNECTING',
  BUFFERING: 'BUFFERING',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  STOPPED: 'STOPPED',
  DESTROYED: 'DESTROYED',
});

// Eventos de domínio relatam o que aconteceu; o valor é o próprio nome do
// evento para que os consumidores não dependam de identificadores internos.
export const QUEUE_EMPTY_REASON_FINISHED = 'FINISHED';
export const QUEUE_EMPTY_REASON_STOPPED = 'STOPPED';

export const PLAYER_EVENTS = Object.freeze({
  SONG_STARTED: 'SONG_STARTED',
  SONG_FINISHED: 'SONG_FINISHED',
  QUEUE_EMPTY: 'QUEUE_EMPTY',
  PLAYER_DESTROYED: 'PLAYER_DESTROYED',
});

export const LOOP_MODES = Object.freeze({
  OFF: 'OFF',
  SONG: 'SONG',
  QUEUE: 'QUEUE',
});

export const RESULT_CODES = Object.freeze({
  PLAY_ADDED: 'PLAY_ADDED',
  PLAY_PLAYLIST_ADDED: 'PLAY_PLAYLIST_ADDED',
  SEARCH_RESULTS: 'SEARCH_RESULTS',
  PAUSED: 'PAUSED',
  RESUMED: 'RESUMED',
  SKIPPED: 'SKIPPED',
  STOPPED: 'STOPPED',
  AUTOPLAY_TOGGLED: 'AUTOPLAY_TOGGLED',
  TWENTY_FOUR_SEVEN_SET: 'TWENTY_FOUR_SEVEN_SET',
  SLEEP_TIMER_SET: 'SLEEP_TIMER_SET',
  SLEEP_TIMER_CANCELLED: 'SLEEP_TIMER_CANCELLED',
  ANNOUNCE_SET: 'ANNOUNCE_SET',
  RESTRICTED_CHANNEL_ADDED: 'RESTRICTED_CHANNEL_ADDED',
  RESTRICTED_CHANNEL_REMOVED: 'RESTRICTED_CHANNEL_REMOVED',
  RESTRICTED_CHANNELS: 'RESTRICTED_CHANNELS',
  RESTRICTED_CHANNELS_CLEARED: 'RESTRICTED_CHANNELS_CLEARED',
  PANEL_OPENED: 'PANEL_OPENED',
  PANEL_UPDATED: 'PANEL_UPDATED',
  QUEUE: 'QUEUE',
  QUEUE_REMOVED: 'QUEUE_REMOVED',
  QUEUE_CLEARED: 'QUEUE_CLEARED',
  QUEUE_SHUFFLED: 'QUEUE_SHUFFLED',
  QUEUE_MOVED: 'QUEUE_MOVED',
  QUEUE_PREVIOUS: 'QUEUE_PREVIOUS',
  QUEUE_SKIPPED_TO: 'QUEUE_SKIPPED_TO',
  QUEUE_DUPLICATES_REMOVED: 'QUEUE_DUPLICATES_REMOVED',
  TRACK_REPLAYED: 'TRACK_REPLAYED',
  TRACK_INSERTED: 'TRACK_INSERTED',
  NOW_PLAYING: 'NOW_PLAYING',
  TRACK_GRABBED: 'TRACK_GRABBED',
  SEEKED: 'SEEKED',
  FILTER_APPLIED: 'FILTER_APPLIED',
  STATS: 'STATS',
  LOOP_SET: 'LOOP_SET',
  VOLUME_SET: 'VOLUME_SET',
  JOINED: 'JOINED',
  LEFT: 'LEFT',
  ALREADY_CONNECTED: 'ALREADY_CONNECTED',
  HISTORY: 'HISTORY',
  HISTORY_CLEARED: 'HISTORY_CLEARED',
  PLAYLIST_CREATED: 'PLAYLIST_CREATED',
  PLAYLIST_DELETED: 'PLAYLIST_DELETED',
  PLAYLIST_RENAMED: 'PLAYLIST_RENAMED',
  PLAYLIST_SONG_ADDED: 'PLAYLIST_SONG_ADDED',
  PLAYLIST_SONG_REMOVED: 'PLAYLIST_SONG_REMOVED',
  PLAYLIST_LIST: 'PLAYLIST_LIST',
  PLAYLIST_DETAILS: 'PLAYLIST_DETAILS',
  PLAYLIST_LOADED: 'PLAYLIST_LOADED',
  PLAYLIST_SAVED: 'PLAYLIST_SAVED',
  SETTINGS_UPDATED: 'SETTINGS_UPDATED',
  SETTINGS_VIEW: 'SETTINGS_VIEW',
});

export const ERROR_CODES = Object.freeze({
  USER_NOT_IN_VOICE: 'USER_NOT_IN_VOICE',
  VOICE_CHANNEL_MISMATCH: 'VOICE_CHANNEL_MISMATCH',
  BOT_PERMISSIONS: 'BOT_PERMISSIONS',
  INVALID_QUERY: 'INVALID_QUERY',
  UNSUPPORTED_SOURCE: 'UNSUPPORTED_SOURCE',
  NO_ACTIVE_PLAYER: 'NO_ACTIVE_PLAYER',
  NO_CURRENT_SONG: 'NO_CURRENT_SONG',
  INVALID_PLAYER_STATE: 'INVALID_PLAYER_STATE',
  INVALID_QUEUE_POSITION: 'INVALID_QUEUE_POSITION',
  INSUFFICIENT_UPCOMING: 'INSUFFICIENT_UPCOMING',
  INVALID_LOOP_MODE: 'INVALID_LOOP_MODE',
  INVALID_VOLUME: 'INVALID_VOLUME',
  INVALID_AUDIO_FILTER: 'INVALID_AUDIO_FILTER',
  PREVIOUS_SONG_UNAVAILABLE: 'PREVIOUS_SONG_UNAVAILABLE',
  SEEK_FAILED: 'SEEK_FAILED',
  DIRECT_MESSAGE_FAILED: 'DIRECT_MESSAGE_FAILED',
  QUEUE_EMPTY: 'QUEUE_EMPTY',
  QUEUE_FULL: 'QUEUE_FULL',
  NO_RESULTS: 'NO_RESULTS',
  SOURCE_FAILED: 'SOURCE_FAILED',
  DOWNLOAD_FAILED: 'DOWNLOAD_FAILED',
  VOICE_FAILED: 'VOICE_FAILED',
  PLAYBACK_FAILED: 'PLAYBACK_FAILED',
  INVALID_HISTORY_LIMIT: 'INVALID_HISTORY_LIMIT',
  INVALID_PLAYLIST_NAME: 'INVALID_PLAYLIST_NAME',
  PLAYLIST_NOT_FOUND: 'PLAYLIST_NOT_FOUND',
  PLAYLIST_ALREADY_EXISTS: 'PLAYLIST_ALREADY_EXISTS',
  PLAYLIST_FULL: 'PLAYLIST_FULL',
  PLAYLIST_SONG_NOT_FOUND: 'PLAYLIST_SONG_NOT_FOUND',
  INVALID_IDLE_TIMEOUT: 'INVALID_IDLE_TIMEOUT',
  INVALID_SLEEP_TIMER: 'INVALID_SLEEP_TIMER',
  INVALID_CHANNEL: 'INVALID_CHANNEL',
  CHANNEL_ALREADY_RESTRICTED: 'CHANNEL_ALREADY_RESTRICTED',
  CHANNEL_NOT_RESTRICTED: 'CHANNEL_NOT_RESTRICTED',
  RESTRICTED_CHANNELS_EMPTY: 'RESTRICTED_CHANNELS_EMPTY',
  CHANNEL_NOT_ALLOWED: 'CHANNEL_NOT_ALLOWED',
  ADMIN_PERMISSION: 'ADMIN_PERMISSION',
  STORAGE_FAILED: 'STORAGE_FAILED',
});

export const SOURCES = Object.freeze({
  YOUTUBE: 'youtube',
  SOUNDCLOUD: 'soundcloud',
  SPOTIFY: 'spotify',
  LOCAL: 'local',
});

export const SOURCE_AUTO = 'auto';
export const SEARCHABLE_SOURCES = Object.freeze([SOURCES.YOUTUBE, SOURCES.SOUNDCLOUD]);

export const SOURCE_HOSTNAMES = Object.freeze({
  YOUTUBE: Object.freeze([
    'youtube.com',
    'www.youtube.com',
    'm.youtube.com',
    'music.youtube.com',
    'youtu.be',
  ]),
  SOUNDCLOUD: Object.freeze(['soundcloud.com', 'www.soundcloud.com']),
  SPOTIFY: Object.freeze(['open.spotify.com', 'spotify.com']),
});

export const AUDIO_FILE_EXTENSIONS = Object.freeze([
  '.mp3',
  '.ogg',
  '.oga',
  '.wav',
  '.m4a',
  '.aac',
  '.flac',
  '.opus',
]);

export const YOUTUBE_WATCH_URL = 'https://www.youtube.com/watch?v=';
export const YOUTUBE_RESULTS_URL = 'https://www.youtube.com/results';
export const YOUTUBE_RESULTS_TIMEOUT_MS = 8000;
export const YOUTUBE_RESULTS_HEADERS = Object.freeze({
  accept: 'text/html',
  'accept-language': 'en-US,en;q=0.9',
  'user-agent':
    'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36',
});
export const SPOTIFY_EMBED_URL = 'https://open.spotify.com/embed/';
export const SPOTIFY_OEMBED_URL = 'https://open.spotify.com/oembed';
export const SPOTIFY_OEMBED_URL_PARAM = 'url';
export const SPOTIFY_COLLECTION_TYPES = Object.freeze(['album', 'playlist']);
export const SPOTIFY_TRACK_TYPE = 'track';

export const SOUNDCLOUD_FALLBACK_SEARCH_LIMIT = 1;
export const SEARCH_PREFIXES = Object.freeze({
  YOUTUBE: 'ytsearch',
  SOUNDCLOUD: 'scsearch',
});
export const YOUTUBE_BLOCKED_AVAILABILITIES = Object.freeze([
  'private',
  'premium',
  'subscriber_only',
  'needs_auth',
  'unavailable',
]);

export const YT_DLP_ARGS = Object.freeze({
  METADATA: Object.freeze(['--dump-single-json', '--no-playlist', '--skip-download']),
  SEARCH: Object.freeze(['--flat-playlist', '--dump-single-json', '--no-warnings']),
  PLAYLIST: Object.freeze([
    '--flat-playlist',
    '--dump-single-json',
    '--playlist-end',
    String(MAX_PLAYLIST_ITEMS),
  ]),
  STREAM: Object.freeze(['-f', 'bestaudio', '-g', '--no-playlist']),
});
export const YT_DLP_STREAM_FORMATS = Object.freeze({
  YOUTUBE:
    'bestaudio[protocol^=http][ext=webm]/bestaudio[protocol^=http]/bestaudio[ext=webm]/bestaudio',
  SOUNDCLOUD: 'http_mp3_128/http_opus_64/bestaudio[protocol^=http]/bestaudio',
  DEFAULT:
    'bestaudio[protocol^=http][ext=webm]/bestaudio[protocol^=http]/bestaudio[ext=webm]/bestaudio',
});
export const YT_DLP_STREAM_ARGS = Object.freeze([
  '--no-playlist',
  '--no-part',
  '--hls-use-mpegts',
  '-o',
  '-',
]);

export const COMMANDS_DIRECTORY = new URL('../commands/', import.meta.url);

export const EVENTS_DIRECTORY = new URL('../events/', import.meta.url);
export const PRETTY_CONFIG_PATH = new URL('../../.pino-prettyrc', import.meta.url);
export const JAVASCRIPT_FILE_EXTENSION = '.js';
