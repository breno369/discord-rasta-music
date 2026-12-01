export class Song {
  constructor({
    id,
    title,
    author = '',
    duration = 0,
    url,
    streamUrl = null,
    thumbnail = '',
    source,
    requestedBy = null,
    addedAt = new Date(),
    fallbackUrls = [],
  }) {
    this.id = id;
    this.title = title;
    this.author = author;
    this.duration = duration;
    this.url = url;
    this.streamUrl = streamUrl;
    this.thumbnail = thumbnail;
    this.source = source;
    this.requestedBy = requestedBy;
    this.addedAt = addedAt;
    this.fallbackUrls = [...fallbackUrls];
  }

  withStreamUrl(streamUrl) {
    return new Song({ ...this, streamUrl });
  }
}
