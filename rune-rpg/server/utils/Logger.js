/**
 * Logger estruturado para o servidor
 * @module utils/Logger
 */

const LEVELS = { debug: 0, info: 1, warn: 2, error: 3 };
const minLevel = LEVELS[process.env.LOG_LEVEL || 'info'] ?? 1;

function log(level, event, data = {}) {
  if (LEVELS[level] < minLevel) return;
  const entry = {
    timestamp: new Date().toISOString(),
    level,
    event,
    ...data
  };
  const str = JSON.stringify(entry);
  if (level === 'error') console.error(str);
  else if (level === 'warn') console.warn(str);
  else console.log(str);
}

export const Logger = {
  debug(event, data) {
    log('debug', event, data);
  },
  info(event, data) {
    log('info', event, data);
  },
  warn(event, data) {
    log('warn', event, data);
  },
  error(event, data) {
    log('error', event, data);
  }
};
