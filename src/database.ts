import path from 'path';
import fs from 'fs';

// Tallennusmuoto: { [userId: string]: number[] }
// JSON-tiedosto, ei native SQLite-riippuvuuksia

const DATA_FILE = path.join(process.cwd(), 'krampus-data.json');

interface StoredData {
  users: Record<string, number[]>;
  userRewards?: Record<string, Record<number, string>>;
  calendarMessage?: {
    channelId: string;
    messageId: string;
  };
}

function loadData(): StoredData {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, 'utf8');
      const parsed = JSON.parse(raw);
      if (parsed.users && typeof parsed.users === 'object') {
        return parsed as StoredData;
      }
      // Migraatio vanhasta muodosta
      return {
        users: parsed as Record<string, number[]>,
      };
    }
  } catch (err) {
    console.error('⚠️ Tiedoston luku epäonnistui, aloitetaan tyhjästä:', err);
  }
  return { users: {} };
}

function saveData(data: StoredData): void {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), 'utf8');
}

/** Alustaa tietokannan (tässä tapauksessa varmistaa että tiedosto voidaan luoda). */
export function getDb(): void {
  if (!fs.existsSync(DATA_FILE)) {
    saveData({ users: {} });
    console.log(`✅ Tietokanta alustettu: ${DATA_FILE}`);
  }
}

/**
 * Tallentaa kanavalle lähetetyn yhteisen kalenteriviestin ID:t.
 */
export function setCalendarMessage(channelId: string, messageId: string): void {
  const data = loadData();
  data.calendarMessage = { channelId, messageId };
  saveData(data);
}

/**
 * Hakee tallennetun yhteisen kalenteriviestin tiedot.
 */
export function getCalendarMessage(): { channelId: string; messageId: string } | null {
  const data = loadData();
  return data.calendarMessage ?? null;
}

/**
 * Palauttaa käyttäjän avaamat päivät numeroina.
 */
export function getOpenedDays(userId: string): number[] {
  const data = loadData();
  return data.users[userId] ?? [];
}

/**
 * Tarkistaa onko käyttäjä jo avannut päivän {day}.
 */
export function isDayOpened(userId: string, day: number): boolean {
  return getOpenedDays(userId).includes(day);
}

/**
 * Merkitsee päivän {day} avatuksi käyttäjälle.
 */
export function markDayOpened(userId: string, day: number): void {
  const data = loadData();
  const days = data.users[userId] ?? [];
  if (!days.includes(day)) {
    days.push(day);
    data.users[userId] = days;
    saveData(data);
  }
}

/**
 * Hakee käyttäjän luukulle arvotun henkilökohtaisen palkinnon/kirouksen (jos on).
 */
export function getUserReward(userId: string, day: number): string | undefined {
  const data = loadData();
  return data.userRewards?.[userId]?.[day];
}

/**
 * Tallentaa käyttäjän luukulle arvotun henkilökohtaisen palkinnon/kirouksen.
 */
export function setUserReward(userId: string, day: number, reward: string): void {
  const data = loadData();
  if (!data.userRewards) data.userRewards = {};
  if (!data.userRewards[userId]) data.userRewards[userId] = {};
  data.userRewards[userId][day] = reward;
  saveData(data);
}

/**
 * Resetoi yhden käyttäjän kalenterin.
 */
export function resetUser(userId: string): void {
  const data = loadData();
  delete data.users[userId];
  if (data.userRewards) {
    delete data.userRewards[userId];
  }
  saveData(data);
}

/**
 * Resetoi KAIKKIEN käyttäjien kalenterit. Palauttaa poistettujen käyttäjien määrän.
 */
export function resetAll(): number {
  const data = loadData();
  const count = Object.keys(data.users).length;
  data.users = {};
  data.userRewards = {};
  saveData(data);
  return count;
}
