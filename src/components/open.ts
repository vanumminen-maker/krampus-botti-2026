import { ButtonInteraction, EmbedBuilder, MessageFlags } from 'discord.js';
import { Config } from '../config';
import {
  isDayOpened,
  markDayOpened,
  getUserReward,
  setUserReward,
  getCalendarMessage,
  setCalendarMessage,
} from '../database';
import { getDoor } from '../doors';
import { isDoorUnlocked, getDoorUnlockTime } from '../time';
import { createCalendarMessagePayload, needsCalendarSync } from '../commands/kalenteri';

async function syncSharedCalendarIfNeeded(interaction: ButtonInteraction, config: Config) {
  const msg = interaction.message;
  if (msg.flags.has(MessageFlags.Ephemeral)) return;

  const saved = getCalendarMessage();
  if (!saved || saved.channelId !== interaction.channelId || saved.messageId !== msg.id) {
    setCalendarMessage(interaction.channelId, msg.id);
  }

  if (needsCalendarSync(msg)) {
    const payload = createCalendarMessagePayload(config);
    await msg.edit(payload).catch((err) => {
      console.error('⚠️ Yhteisen kalenteriviestin päivitys epäonnistui:', err);
    });
  }
}

export async function execute(interaction: ButtonInteraction, config: Config) {
  const parts = interaction.customId.split('-');
  const day = parseInt(parts[1], 10);

  if (isNaN(day) || day < 1 || day > 31) {
    await interaction.reply({
      content: '❌ Virheellinen luukku!',
      ephemeral: true,
    });
    return;
  }

  // Hot-reload: lue doors.yml joka kerta!
  const door = getDoor(day);

  if (!door || door.hidden || !door.content) {
    await interaction.reply({
      content: '❌ Tätä luukkua ei ole olemassa!',
      ephemeral: true,
    });
    return;
  }

  if (!isDoorUnlocked(day)) {
    const unlockTime = getDoorUnlockTime(day);
    await interaction.reply({
      content: `🔒 Tämä luukku aukeaa joulukuun ${day}. päivä kello 00:00 Helsingin aikaa!\n*(Avautuu ${unlockTime.format('D.M.YYYY HH:mm')} EET)*`,
      ephemeral: true,
    });
    await syncSharedCalendarIfNeeded(interaction, config);
    return;
  }

  // Muodosta luukun sisältö (tuki arvotuille henkilökohtaisille kirouksille/vaihtoehdoille)
  let fullContent = door.content;
  if (door.random_options && door.random_options.length > 0) {
    let personalReward = getUserReward(interaction.user.id, day);
    if (!personalReward) {
      personalReward = door.random_options[Math.floor(Math.random() * door.random_options.length)];
      setUserReward(interaction.user.id, day, personalReward);
    }
    if (door.content.includes('{RANDOM}')) {
      fullContent = door.content.replace('{RANDOM}', personalReward);
    } else if (door.random_prefix) {
      fullContent = `${door.content}\n\n${door.random_prefix}\n> *"${personalReward}"*`;
    } else {
      fullContent = `${door.content}\n\n🔮 **Henkilökohtainen kirouksesi vuodelle 2027:**\n> *"${personalReward}"*`;
    }
  }

  if (isDayOpened(interaction.user.id, day)) {
    await interaction.reply({
      content: `🔓 Olet jo avannut luukun **${day}**!\n\nSe sisälsi:\n${fullContent}`,
      ephemeral: true,
    });
    await syncSharedCalendarIfNeeded(interaction, config);
    return;
  }

  // Merkitään avatuksi tietokantaan
  markDayOpened(interaction.user.id, day);

  const embed = new EmbedBuilder()
    .setTitle(`🎄 Luukku ${day} avattu!`)
    .setDescription(fullContent)
    .setColor(0x8b0000)
    .setFooter({ text: 'Hyvää joulua, Krampuksen tonttu! 🎅' });

  await interaction.reply({ embeds: [embed], ephemeral: true });
  await syncSharedCalendarIfNeeded(interaction, config);
}

export default { execute };
