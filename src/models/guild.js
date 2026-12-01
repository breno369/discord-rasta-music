const guilds = new Map();

export class Guild {
  #player = null;
  #textChannelId = null;
  #session = null;

  constructor({ id, name = '', settings = {} }) {
    this.id = id;
    this.name = name;
    this.settings = { ...settings };
    this.createdAt = new Date();
    this.updatedAt = new Date();
  }

  setPlayer(player) {
    this.#player = player;
    this.updatedAt = new Date();
  }

  getPlayer() {
    return this.#player;
  }

  // Estado da sessão que os eventos do Player precisam consultar (autoplay,
  // avisos, painel): vive na Guild e não no Player, que não conhece Discord.
  setSession(session) {
    this.#session = session;

    return this;
  }

  getSession() {
    return this.#session;
  }

  // Último canal de texto da sessão: usado para avisos de reprodução sem que
  // outros módulos dependam da interação que iniciou o player.
  setTextChannelId(channelId) {
    const nextChannelId = channelId ?? null;

    if (this.#textChannelId === nextChannelId) {
      return false;
    }

    this.#textChannelId = nextChannelId;
    this.updatedAt = new Date();

    return true;
  }

  get textChannelId() {
    return this.#textChannelId;
  }

  touch() {
    this.updatedAt = new Date();
  }
}

export function ensureGuild({ id, name = '' }) {
  let guild = guilds.get(id);

  if (!guild) {
    guild = new Guild({ id, name });
    guilds.set(id, guild);
  }

  return guild;
}

export function getGuild(id) {
  return guilds.get(id) ?? null;
}

export function destroyGuild(id) {
  return guilds.delete(id);
}

export function listGuildIds() {
  return [...guilds.keys()];
}

export function getGuildChannelId(id) {
  return guilds.get(id)?.textChannelId ?? null;
}
