import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

import config from '../config.js';
import { VERSION_DETECTION_FAILED_WARNING } from '../constants/errors.js';
import {
  FFMPEG_BINARY,
  PLAYER_STATES,
  UNKNOWN_VERSION_LABEL,
  VERSION_OUTPUT_MAX_BYTES,
  VERSION_QUERY_TIMEOUT_SIGNAL,
  VERSION_TIMEOUT_MS,
} from '../constants/settings.js';
import { getGuild, listGuildIds } from '../models/guild.js';
import { logger } from '../utils/logger.js';

const execFileAsync = promisify(execFile);

function parseVersion(output) {
  return String(output ?? '')
    .trim()
    .split('\n')[0]
    .replace(/^ffmpeg version\s+/i, '')
    .replace(/^.*?(\d+\.\d+(?:\.\d+)?)/, '$1')
    .trim();
}

// A primeira linha de cada binário já identifica a versão; o processo é limitado
// por timeout e o sinal encerra binários que bloqueiam esperando entrada.
async function detectVersion(executable, args) {
  try {
    const { stdout } = await execFileAsync(executable, args, {
      timeout: VERSION_TIMEOUT_MS,
      maxBuffer: VERSION_OUTPUT_MAX_BYTES,
      killSignal: VERSION_QUERY_TIMEOUT_SIGNAL,
    });

    return parseVersion(stdout) || UNKNOWN_VERSION_LABEL;
  } catch (error) {
    logger.warn({ err: error, executable }, VERSION_DETECTION_FAILED_WARNING);

    return UNKNOWN_VERSION_LABEL;
  }
}

export async function getVersions({ ytDlpPath, ffmpegPath }) {
  const [ytDlp, ffmpeg] = await Promise.all([
    detectVersion(ytDlpPath, ['--version']),
    detectVersion(ffmpegPath || FFMPEG_BINARY, ['-version']),
  ]);

  return { node: process.version, ytDlp, ffmpeg };
}

function toMegabytes(bytes) {
  return Math.round((bytes / (1024 * 1024)) * 10) / 10;
}

// Players só contam como "ativos" quando a sessão existe e ainda não foi
// destruída, sem alterar o estado de nenhuma guild.
function countActivePlayers(guildIds) {
  return guildIds.filter((guildId) => {
    const state = getGuild(guildId)?.getPlayer()?.getState() ?? null;

    return state !== null && state !== PLAYER_STATES.DESTROYED;
  }).length;
}

export function getSessionStats() {
  const guildIds = listGuildIds();
  const memory = process.memoryUsage();

  return {
    uptimeMs: Math.round(process.uptime() * 1000),
    memory: { rssMb: toMegabytes(memory.rss), heapMb: toMegabytes(memory.heapUsed) },
    guilds: guildIds.length,
    activePlayers: countActivePlayers(guildIds),
  };
}

export async function getRuntimeStats() {
  const versions = await getVersions({
    ytDlpPath: config.get('ytDlpPath'),
    ffmpegPath: config.get('ffmpegPath'),
  });

  return { ...getSessionStats(), versions };
}
