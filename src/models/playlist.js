export class Playlist {
  constructor({
    id,
    guildId,
    name,
    songs = [],
    createdBy = null,
    createdAt = new Date(),
    updatedAt = new Date(),
  }) {
    this.id = id;
    this.guildId = guildId;
    this.name = name;
    this.songs = Array.isArray(songs) ? [...songs] : [];
    this.createdBy = createdBy;
    this.createdAt = createdAt;
    this.updatedAt = updatedAt;
  }

  withSongs(songs) {
    return new Playlist({ ...this, songs });
  }

  withName(name) {
    return new Playlist({ ...this, name, updatedAt: new Date() });
  }
}
