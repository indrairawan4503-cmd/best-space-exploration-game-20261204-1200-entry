// The discovery log: the running story of what the cartographer found.
// Newest first, capped so the panel never overflows.
export const LOG_MAX = 9;

export function createLog() {
  return { entries: [] };
}

export function logAdd(log, text, tone = 'info') {
  log.entries.unshift({ text, tone, at: Date.now() });
  if (log.entries.length > LOG_MAX) log.entries.length = LOG_MAX;
}

export function logEntries(log) {
  return log.entries;
}
