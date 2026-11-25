import fs from 'fs';
import path from 'path';
import yaml from 'js-yaml';

export interface Door {
  day: number;
  content?: string;
  random_options?: string[];
  random_prefix?: string;
  hidden?: boolean;
}

interface DoorsFile {
  doors: Door[];
}

/**
 * Lataa doors.yml JOKA KERTA uudelleen (hot-reload).
 * Muokkaa doors.yml milloin tahansa – muutokset astuvat voimaan välittömästi.
 */
export function loadDoors(): Door[] {
  const filePath = path.join(process.cwd(), 'doors.yml');
  const raw = fs.readFileSync(filePath, 'utf8');
  const parsed = yaml.load(raw) as DoorsFile;
  return parsed.doors || [];
}

/**
 * Palauttaa yksittäisen luukun päivänumeron perusteella.
 */
export function getDoor(day: number): Door | undefined {
  const doors = loadDoors();
  return doors.find(d => d.day === day);
}

/**
 * Palauttaa vain näkyvät luukut (ei hidden, on content).
 */
export function getVisibleDoors(): Door[] {
  return loadDoors().filter(d => !d.hidden && d.content);
}
