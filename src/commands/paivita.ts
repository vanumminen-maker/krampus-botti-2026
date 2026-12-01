import {
  SlashCommandBuilder,
  ChatInputCommandInteraction,
  ComponentType,
} from 'discord.js';
import { Config } from '../config';
import { getCalendarMessage, setCalendarMessage } from '../database';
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

  let saved = getCalendarMessage();

  // Jos viestiä ei ole muistissa (esim. uudelleenkäynnistyksen jälkeen), etsi se tästä kanavasta
  if (!saved && interaction.channel && 'messages' in interaction.channel) {
    const recent = await interaction.channel.messages.fetch({ limit: 50 }).catch(() => null);
    const found = recent?.find(
      (m) =>
        m.author.id === interaction.client.user?.id &&
        m.components.some(
          (row) =>
            row.type === ComponentType.ActionRow &&
            row.components.some(
              (c) => c.type === ComponentType.Button && c.customId?.startsWith('open-')
            )
        )
    );
    if (found) {
      setCalendarMessage(found.channelId, found.id);
      saved = { channelId: found.channelId, messageId: found.id };
    }
  }

  if (!saved) {
    await interaction.reply({
      content: '❌ Yhteistä kalenteriviestiä ei löytynyt muistista eikä tältä kanavalta. Luo uusi komennolla `/kalenteri`.',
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
