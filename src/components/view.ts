import { ButtonInteraction } from 'discord.js';
import { Config } from '../config';
import { createCalendarMessagePayload } from '../commands/kalenteri';

export async function execute(interaction: ButtonInteraction, config: Config) {
  const payload = createCalendarMessagePayload(config);
  await interaction.reply({ ...payload, ephemeral: true });
}

export default { execute };
