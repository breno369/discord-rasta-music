const guilds = new Map();

export class Guild {
  #player = null;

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
