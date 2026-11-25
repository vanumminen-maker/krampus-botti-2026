import {
  SlashCommandBuilder,
  ChatInputCommandInteraction,
} from 'discord.js';
import { Config } from '../config';
import { execute as kalenteriExecute } from './kalenteri';

export const data = new SlashCommandBuilder()
  .setName('panel')
  .setDescription('Luo yhteinen Krampuksen joulukalenteri tälle kanavalle. (Admin only)');

export async function execute(interaction: ChatInputCommandInteraction, config: Config) {
  return kalenteriExecute(interaction, config);
}

export default { data, execute };
