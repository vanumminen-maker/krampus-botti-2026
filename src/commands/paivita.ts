import {
  SlashCommandBuilder,
  ChatInputCommandInteraction,
} from 'discord.js';
import { Config } from '../config';
import { getCalendarMessage } from '../database';
import { createCalendarMessagePayload } from './kalenteri';

export const data = new SlashCommandBuilder()
  .setName('paivita')
  .setDescription('Päivitä kanavalla oleva yhteinen joulukalenteri (esim. kun doors.yml on muokattu).');

export async function execute(interaction: ChatInputCommandInteraction, config: Config) {
  if (!config.owners.includes(interaction.user.id)) {
    await interaction.reply({
      content: '❌ Vain Krampuksen yliadminit voivat käyttää tätä komentoa!',
      ephemeral: true,
    });
    return;
  }

  const saved = getCalendarMessage();
  if (!saved) {
    await interaction.reply({
      content: '❌ Yhteistä kalenteriviestiä ei ole vielä luotu. Luo se ensin komennolla `/kalenteri`.',
      ephemeral: true,
    });
    return;
  }

  try {
    const channel = await interaction.client.channels.fetch(saved.channelId);
    if (!channel || !('messages' in channel)) {
      await interaction.reply({
        content: `❌ Kanavaa <#${saved.channelId}> ei löytynyt tai botti ei pääse siihen käsiksi.`,
        ephemeral: true,
      });
      return;
    }

    const msg = await channel.messages.fetch(saved.messageId);
    if (!msg) {
      await interaction.reply({
        content: '❌ Kalenteriviestiä ei löytynyt kanavalta (onko se poistettu?). Luo uusi komennolla `/kalenteri`.',
        ephemeral: true,
      });
      return;
    }

    const payload = createCalendarMessagePayload(config);
    await msg.edit(payload);

    await interaction.reply({
      content: `✅ Yhteinen joulukalenteri päivitetty onnistuneesti kanavalla <#${saved.channelId}>!`,
      ephemeral: true,
    });
  } catch (err: any) {
    console.error('❌ Kalenterin päivitys epäonnistui:', err);
    await interaction.reply({
      content: `❌ Kalenterin päivitys epäonnistui: ${err.message || err}`,
      ephemeral: true,
    });
  }
}

export default { data, execute };
