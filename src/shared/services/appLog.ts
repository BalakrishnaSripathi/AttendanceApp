// Small in-memory log buffer so users can share recent app activity with support
// ("Share App Logs" in the profile drawer). Never log tokens, images or passwords.
type LogLevel = 'info' | 'warn' | 'error';

type LogEntry = { at: string; level: LogLevel; message: string };

const MAX_ENTRIES = 200;
const entries: LogEntry[] = [];

export function appLog(level: LogLevel, message: string): void {
  entries.push({ at: new Date().toISOString(), level, message });
  if (entries.length > MAX_ENTRIES) entries.shift();
}

export function exportLogs(): string {
  if (entries.length === 0) return 'No log entries recorded in this session.';
  return entries.map((e) => `${e.at} [${e.level.toUpperCase()}] ${e.message}`).join('\n');
}
