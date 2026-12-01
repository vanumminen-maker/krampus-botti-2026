import {
  SlashCommandBuilder,
  ChatInputCommandInteraction,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  PermissionsBitField,
  Message,
  ComponentType,
} from 'discord.js';
import { Config } from '../config';
import { setCalendarMessage, getCalendarMessage } from '../database';
import { getVisibleDoors } from '../doors';
import { isDoorUnlocked } from '../time';

export const data = new SlashCommandBuilder()
  .setName('kalenteri')
  .setDescription('Luo yhteinen Krampuksen joulukalenteri tälle kanavalle (tai etsi olemassa oleva).');

export function createCalendarMessagePayload(config: Config) {
  const doors = getVisibleDoors();

  const embed = new EmbedBuilder()
    .setTitle(config.panel.embed_title || 'Krampuksen Joulukalenteri 2026 🎄')
    .setColor(0x8b0000)
    .setDescription(
      (config.panel.embed_description ? `${config.panel.embed_description}\n\n` : '') +
      '🎅 **Ohjeet:** Klikkaa päivän luukkua alta! Sisältö avautuu vain sinulle.\n' +
      '🔓 = Luukku on avattavissa • 🔒 = Odottaa keskiyötä (klo **00:00** Helsingin aikaa)'
    )
    .setFooter({ text: 'Krampus seuraa sinua... 🎅' });

  if (config.panel.image_url) {
    embed.setImage(config.panel.image_url);
  }

  const rows = buildSharedCalendarRows(doors);
  return { embeds: [embed], components: rows };
}

export function buildSharedCalendarRows(doors: ReturnType<typeof getVisibleDoors>): ActionRowBuilder<ButtonBuilder>[] {
  const rows: ActionRowBuilder<ButtonBuilder>[] = [];
  let currentRow = new ActionRowBuilder<ButtonBuilder>();
  let buttonsInRow = 0;

  for (const door of doors) {
    if (buttonsInRow === 5) {
      rows.push(currentRow);
      currentRow = new ActionRowBuilder<ButtonBuilder>();
      buttonsInRow = 0;
    }

    const unlocked = isDoorUnlocked(door.day);

    const btn = new ButtonBuilder()
      .setCustomId(`open-${door.day}`)
      .setStyle(unlocked ? ButtonStyle.Success : ButtonStyle.Secondary)
      .setLabel(`${door.day}`)
      .setEmoji(unlocked ? '🔓' : '🔒');

    currentRow.addComponents(btn);
    buttonsInRow++;
  }

  if (buttonsInRow > 0) {
    rows.push(currentRow);
  }

  return rows;
}

/**
 * Tarkistaa vastaavatko viestin nappien lukkoikonit ja tyylit tämänhetkistä aikataulua ja luukkulistaa.
 */
export function needsCalendarSync(message: Message): boolean {
  const doors = getVisibleDoors();
  const buttons = message.components.flatMap((row) =>
    row.type === ComponentType.ActionRow
      ? row.components.filter((c) => c.type === ComponentType.Button)
      : []
  );

  if (buttons.length !== doors.length) return true;

  for (let i = 0; i < doors.length; i++) {
    const door = doors[i];
    const btn = buttons[i];
    if (!btn || btn.customId !== `open-${door.day}`) return true;

    const unlocked = isDoorUnlocked(door.day);
    const expectedEmoji = unlocked ? '🔓' : '🔒';
    const expectedStyle = unlocked ? ButtonStyle.Success : ButtonStyle.Secondary;

    if (btn.emoji?.name !== expectedEmoji || btn.style !== expectedStyle) {
      return true;
    }
  }

  return false;
}

export async function execute(interaction: ChatInputCommandInteraction, config: Config) {
  const isOwner = config.owners.includes(interaction.user.id);
  const isAdmin = interaction.memberPermissions?.has(PermissionsBitField.Flags.Administrator);

  // Jos tavallinen käyttäjä kutsuu:
  if (!isOwner && !isAdmin) {
    const saved = getCalendarMessage();
    if (saved) {
      await interaction.reply({
        content: `🎄 Krampuksen yhteinen joulukalenteri löytyy kanavalta <#${saved.channelId}>!`,
        ephemeral: true,
      });
      return;
    }
    await interaction.reply({
      content: '❌ Yhteistä joulukalenteria ei ole vielä luotu tälle palvelimelle.',
      ephemeral: true,
    });
    return;
  }

  // Ylläpitäjä/omistaja kutsuu: luodaan kalenteriviesti kanavalle
  if (!interaction.channel || !('send' in interaction.channel)) {
    await interaction.reply({
      content: '❌ Tätä komentoa ei voi suorittaa tällä kanavalla.',
      ephemeral: true,
    });
    return;
  }

  const payload = createCalendarMessagePayload(config);
  const msg = await interaction.channel.send(payload);
  setCalendarMessage(interaction.channelId, msg.id);

  await interaction.reply({
    content: `✅ Krampuksen yhteinen joulukalenteri on luotu tälle kanavalle! Kaikki osallistujat avaavat luukkunsa suoraan tästä viestistä.`,
    ephemeral: true,
  });
}

export default { data, execute };
