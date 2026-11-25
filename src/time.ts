import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import timezone from 'dayjs/plugin/timezone';

dayjs.extend(utc);
dayjs.extend(timezone);

export const HELSINKI_TZ = 'Europe/Helsinki';

/**
 * Palauttaa ajan, jolloin luukku aukeaa: joulukuun {day}. päivä kello 00:00 Helsingin aikaa.
 */
export function getDoorUnlockTime(day: number): dayjs.Dayjs {
  const year = nowInHelsinki().year();
  const dateStr = `${year}-12-${String(day).padStart(2, '0')} 00:00:00`;
  return dayjs.tz(dateStr, HELSINKI_TZ);
}

/**
 * Palauttaa nykyisen ajan Helsinki-aikavyöhykkeessä.
 */
export function nowInHelsinki(): dayjs.Dayjs {
  return dayjs().tz(HELSINKI_TZ);
}

/**
 * Tarkistaa onko luukku {day} jo avattavissa.
 */
export function isDoorUnlocked(day: number): boolean {
  const now = nowInHelsinki();
  const unlockTime = getDoorUnlockTime(day);
  return now.isAfter(unlockTime) || now.isSame(unlockTime);
}
