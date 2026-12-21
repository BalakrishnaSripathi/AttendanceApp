import { colors } from '@/shared/theme';
import type { AttendanceTiming } from '@/shared/types';

import { durationWords } from './dates';

/** "PRESENT – ON TIME", "PRESENT – 1 HOUR 20 MINUTES LATE" or "ABSENT", with its colour (green / orange / red). */
export function attendanceStatusLine(
  present: boolean,
  status: string,
  timing?: AttendanceTiming | null,
): { label: string; color: string } {
  if (!present) return { label: 'ABSENT', color: colors.error };
  const lateMinutes = timing?.lateDurationMinutes ?? 0;
  if (lateMinutes > 0) {
    return { label: `PRESENT – ${durationWords(lateMinutes).toUpperCase()} LATE`, color: colors.warning };
  }
  if (status === 'LATE') return { label: 'PRESENT – LATE', color: colors.warning };
  return { label: 'PRESENT – ON TIME', color: colors.success };
}

/** "Left 15 minutes early", or null when not applicable. */
export function earlyDepartureText(timing?: AttendanceTiming | null): string | null {
  const minutes = timing?.earlyDepartureMinutes ?? 0;
  return minutes > 0 ? `Left ${durationWords(minutes)} early` : null;
}
