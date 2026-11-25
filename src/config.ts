import fs from 'fs';
import path from 'path';
import yaml from 'js-yaml';

export interface Config {
  token: string;
  panel: {
    embed_title: string;
    embed_description?: string;
    image_url?: string;
    button_label: string;
  };
  owners: string[];
  channel_id: string;
  status?: string;
}

let cachedConfig: Config | null = null;

export function loadConfig(): Config {
  if (cachedConfig) return cachedConfig;
  
  const filePath = path.join(process.cwd(), 'config.yml');
  const raw = fs.readFileSync(filePath, 'utf8');
  let parsed = yaml.load(raw) as Config;
  
  // Allow TOKEN from environment variable (for Railway deployment)
  if (process.env.TOKEN) {
    parsed.token = process.env.TOKEN;
  }
  
  if (!parsed.token || parsed.token === '${TOKEN}') {
    console.error('❌ Bot token puuttuu! Aseta TOKEN ympäristömuuttuja tai config.yml:ssä.');
    process.exit(1);
  }
  
  cachedConfig = parsed;
  return parsed;
}
