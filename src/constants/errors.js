export const MISSING_DISCORD_TOKEN_ERROR =
  'DISCORD_TOKEN is required. Set it in the environment before starting the bot.';

export const MISSING_CLIENT_ID_WARNING =
  'CLIENT_ID is not set. Slash command registration was skipped.';

export const LOGIN_FAILED_ERROR = 'Failed to log in to Discord.';
export const BOOT_FAILED_ERROR = 'Application startup failed.';
export const CLIENT_ERROR = 'The Discord client emitted an error.';
export const UNHANDLED_REJECTION_ERROR = 'Unhandled promise rejection.';
export const UNCAUGHT_EXCEPTION_ERROR = 'Uncaught exception.';

export const EVENT_LOAD_FAILED_ERROR = 'Failed to load a Discord event.';
export const EVENT_HANDLER_FAILED_ERROR = 'Failed to handle a Discord event.';
export const COMMAND_LOAD_FAILED_ERROR = 'Failed to load a slash command.';
export const COMMAND_REGISTRATION_FAILED_ERROR = 'Failed to register slash commands.';
export const INTERACTION_ROUTING_FAILED_ERROR = 'Failed to route the Discord interaction.';
export const VALIDATION_FAILED_WARNING = 'Command validation failed.';

export const UNKNOWN_COMMAND_WARNING = 'Received an interaction for an unknown command.';

export const SERVICE_FAILED_ERROR = 'Failed to execute a music service operation.';
export const USER_NOT_IN_VOICE_ERROR = 'The user is not connected to a voice channel.';
export const VOICE_CHANNEL_MISMATCH_ERROR = 'The user is not connected to the bot voice channel.';
export const BOT_PERMISSIONS_ERROR =
  'The bot needs View Channel, Connect and Speak permissions in the voice channel.';
export const INVALID_QUERY_ERROR = 'A non-empty play query is required.';
export const UNSUPPORTED_SOURCE_ERROR = 'The provided input is not a supported audio source.';
export const NO_ACTIVE_PLAYER_ERROR = 'There is no active player for this guild.';
export const NO_CURRENT_SONG_ERROR = 'There is no current song for this guild.';
export const SOURCE_RESOLUTION_ERROR = 'Failed to resolve song metadata.';
export const STREAM_RESOLUTION_ERROR = 'Failed to resolve the audio stream.';
export const VOICE_CONNECTION_ERROR = 'Failed to connect to the voice channel.';
export const VOICE_CONNECTION_TIMEOUT_ERROR = 'Timed out while connecting to the voice channel.';
export const PLAYBACK_START_FAILED_ERROR = 'Failed to start playback for this guild.';
export const PLAYBACK_ERROR = 'The audio player reported an error.';
export const YT_DLP_EXECUTION_ERROR = 'yt-dlp execution failed.';
export const YT_DLP_TIMEOUT_ERROR = 'yt-dlp execution timed out.';
export const YT_DLP_BUFFER_ERROR = 'yt-dlp output exceeded the maximum allowed size.';
export const STREAM_CACHE_FAILED_ERROR = 'Failed to cache the audio stream.';
export const FFMPEG_PROCESS_ERROR = 'FFmpeg process failed.';
export const VOICE_RECONNECT_FAILED_ERROR = 'Failed to reconnect to the voice channel.';
export const VOICE_STATE_CHANGE_FAILED_ERROR = 'Failed to handle a voice state change.';
export const NO_ACTIVE_SESSION_ERROR = 'There is no music session for this guild.';
export const INVALID_PLAYER_STATE_ERROR = 'The player is not in the expected state.';
export const INVALID_QUEUE_POSITION_ERROR = 'The queue position is outside the valid range.';
export const INSUFFICIENT_UPCOMING_ERROR =
  'There are not enough upcoming songs for this operation.';
export const INVALID_LOOP_MODE_ERROR = 'The loop mode is not supported.';
export const INVALID_VOLUME_ERROR = 'The volume level is outside the allowed range.';
export const INVALID_AUDIO_FILTER_ERROR = 'The audio filter preset is not supported.';
export const QUEUE_EMPTY_ERROR = 'The queue has no songs.';
export const QUEUE_FULL_ERROR = 'The queue has reached its maximum size.';
export const LOCAL_FILE_ERROR = 'The local audio file is not accessible.';
export const LOCAL_PATH_ERROR = 'The local audio path is outside the allowed directory.';
export const LOCAL_DISABLED_ERROR = 'Local audio sources are disabled.';
export const SPOTIFY_RESOLUTION_ERROR = 'Failed to resolve Spotify metadata.';
export const SPOTIFY_TRACK_RESOLUTION_ERROR =
  'Failed to resolve a Spotify track on YouTube or SoundCloud.';
export const PLAYLIST_EMPTY_ERROR = 'The playlist did not return any playable songs.';
export const NO_RESULTS_ERROR = 'The search did not return any results.';
export const SEARCH_SELECTION_FAILED_ERROR = 'Failed to update the search selection message.';
export const SEARCH_SELECTION_NOT_FOUND_ERROR = 'The search selection is no longer available.';
export const SEARCH_SELECTION_STALE_ERROR = 'The search selection was already used or expired.';
export const SPOTIFY_OEMBED_FALLBACK_WARNING =
  'Falling back to the Spotify oEmbed endpoint to resolve metadata.';
export const STREAM_CANDIDATE_FAILED_WARNING =
  'Audio stream attempt failed; trying the next candidate.';
export const STREAM_CANDIDATES_EXHAUSTED_ERROR = 'No audio stream candidate is available.';
export const YOUTUBE_URL_ORDER_WARNING =
  'YouTube flat search returned a different order than the results page; using the page order.';
export const YOUTUBE_CANDIDATE_SKIPPED_WARNING = 'Skipped an unavailable YouTube search candidate.';
export const SPOTIFY_SOUNDCLOUD_FALLBACK_WARNING =
  'Falling back to SoundCloud to resolve a Spotify track.';
export const STORAGE_READ_FAILED_ERROR = 'Failed to read persisted storage data.';
export const STORAGE_WRITE_FAILED_ERROR = 'Failed to write persisted storage data.';
export const HISTORY_OPERATION_FAILED_ERROR = 'Failed to execute a history operation.';
export const PLAYLIST_OPERATION_FAILED_ERROR = 'Failed to execute a playlist operation.';
export const SETTINGS_OPERATION_FAILED_ERROR = 'Failed to execute a settings operation.';
export const INVALID_HISTORY_LIMIT_ERROR = 'The history limit is outside the allowed range.';
export const INVALID_PLAYLIST_NAME_ERROR = 'The playlist name is invalid.';
export const PLAYLIST_NOT_FOUND_ERROR = 'The playlist was not found.';
export const PLAYLIST_ALREADY_EXISTS_ERROR = 'A playlist with this name already exists.';
export const PLAYLIST_FULL_ERROR = 'The playlist has reached its maximum size.';
export const PLAYLIST_SONG_NOT_FOUND_ERROR = 'The playlist song was not found.';
export const INVALID_IDLE_TIMEOUT_ERROR = 'The idle timeout is outside the allowed range.';
export const ADMIN_PERMISSION_ERROR = 'The user does not have administrator permissions.';
export const NOW_PLAYING_CHANNEL_UNAVAILABLE_WARNING =
  'No text channel is available to announce the current song.';
export const NOW_PLAYING_SEND_FAILED_WARNING =
  'Failed to announce the current song in the session text channel.';
export const PLAYER_EVENT_HANDLER_FAILED_ERROR = 'Failed to handle a player domain event.';
export const GUILD_SESSION_DESTROYED_INFO = 'Guild removed; music session destroyed.';
export const METADATA_CACHE_HIT_DEBUG = 'Serving metadata from the persistent cache.';
export const AUDIO_CACHE_MAINTAIN_FAILED_WARNING = 'Failed to maintain the audio cache.';

export const PREVIOUS_SONG_UNAVAILABLE_ERROR = 'There is no previous song in the session.';
export const INVALID_SEEK_TIME_ERROR =
  'The seek time is not a valid mm:ss, hh:mm:ss or seconds value.';
export const SEEK_OUT_OF_BOUNDS_ERROR = 'The seek time is outside the current song duration.';
export const SEEK_FAILED_ERROR = 'Failed to seek the current song.';
export const SEEK_APPLIED_INFO = 'Playback position changed for the guild.';
export const DIRECT_MESSAGE_FAILED_ERROR = 'Failed to send the current song by direct message.';
export const DIRECT_MESSAGE_SENT_INFO = 'Current song sent by direct message.';
export const AUDIO_FILTER_APPLIED_INFO = 'Audio filter applied to the guild.';
export const QUEUE_SKIPPED_TO_INFO = 'Queue advanced to the requested position.';
export const QUEUE_DUPLICATES_REMOVED_INFO = 'Duplicate upcoming songs removed.';
export const TRACK_REPLAYED_INFO = 'Current song replayed from the start.';
export const TRACK_INSERTED_INFO = 'Song inserted at the top of the queue.';
export const PLAYBACK_POSITION_UNAVAILABLE_WARNING =
  'Playback position is unavailable without an active resource.';

export const CACHE_READ_FAILED_WARNING = 'Failed to read the metadata cache entry.';
export const CACHE_WRITE_FAILED_WARNING = 'Failed to persist the metadata cache entry.';
export const CACHE_AUDIO_READ_FAILED_WARNING =
  'Failed to use the disk audio cache; playing the original file.';
export const CACHE_AUDIO_EVICTED_DEBUG = 'Audio cache entry evicted.';
export const VERSION_DETECTION_FAILED_WARNING = 'Failed to detect an external binary version.';
export const VERSION_DETECTION_INFO = 'External binary versions detected.';
export const STATS_COLLECTED_INFO = 'Diagnostics collected.';

export const INVALID_SLEEP_TIMER_ERROR = 'The sleep timer duration is outside the allowed range.';
export const INVALID_CHANNEL_ERROR = 'The target channel is not a valid text channel.';
export const CHANNEL_ALREADY_RESTRICTED_ERROR =
  'The channel is already allowed for music commands.';
export const CHANNEL_NOT_RESTRICTED_ERROR = 'The channel is not in the allowed music channels.';
export const RESTRICTED_CHANNELS_EMPTY_ERROR = 'There are no restricted music channels.';
export const CHANNEL_NOT_ALLOWED_ERROR = 'The current channel is not allowed for music commands.';
export const SLEEP_TIMER_SCHEDULED_INFO = 'Sleep timer scheduled for the guild.';
export const SLEEP_TIMER_CANCELLED_INFO = 'Sleep timer cancelled for the guild.';
export const SLEEP_TIMER_EXPIRED_INFO = 'Sleep timer expired; playback stopped.';
export const AUTOPLAY_TOGGLED_INFO = 'Autoplay toggled for the guild.';
export const AUTOPLAY_NO_RECOMMENDATION_WARNING =
  'Autoplay could not find a new recommended track.';
export const AUTOPLAY_QUEUED_INFO = 'Autoplay queued a recommended track.';
export const TWENTY_FOUR_SEVEN_TOGGLED_INFO = '24/7 mode toggled for the guild.';
export const ANNOUNCE_TOGGLED_INFO = 'Now playing announcements toggled for the guild.';
export const RESTRICTED_CHANNELS_UPDATED_INFO = 'Allowed music channels updated for the guild.';
export const PANEL_UPDATED_INFO = 'Music panel updated by the user.';
export const PANEL_SEND_FAILED_WARNING = 'Failed to send the music panel message.';
export const GUILD_SETTINGS_UNAVAILABLE_WARNING =
  'Guild settings could not be loaded; using defaults.';
export const IDLE_EXPIRY_AUTOLEAVE_SKIPPED_INFO =
  'Idle expiry ignored because 24/7 mode is enabled.';
export const RESTRICTED_CHANNELS_LOAD_FAILED_WARNING =
  'Failed to load allowed music channels; allowing the command.';
