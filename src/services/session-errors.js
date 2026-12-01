export class SessionError extends Error {
  constructor(code, message, cause) {
    super(message, cause ? { cause } : undefined);
    this.name = 'SessionError';
    this.code = code;
  }
}
