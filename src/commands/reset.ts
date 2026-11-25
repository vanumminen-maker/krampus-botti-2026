import {
  SlashCommandBuilder,
  ChatInputCommandInteraction,
} from 'discord.js';
import { Config } from '../config';
import { resetUser, resetAll } from '../database';

export const data = new SlashCommandBuilder()
  .setName('reset')
  .setDescription('Resetoi joulukalenteri. (Admin only)')
  .addSubcommand(sub =>
    sub
      .setName('user')
      .setDescription('Resetoi yhden käyttäjän kalenteri')
      .addUserOption(opt =>
        opt.setName('user').setDescription('Käyttäjä').setRequired(true)
      )
  )
  .addSubcommand(sub =>
    sub.setName('all').setDescription('Resetoi KAIKKIEN käyttäjien kalenterit')
  );

export async function execute(interaction: ChatInputCommandInteraction, config: Config) {
  if (!config.owners.includes(interaction.user.id)) {
    await interaction.reply({
      content: '❌ Vain Krampuksen yliadminit voivat käyttää tätä komentoa!',
      ephemeral: true,
    });
    return;
  }

  const sub = interaction.options.getSubcommand();

  if (sub === 'user') {
    const target = interaction.options.getUser('user', true);
    resetUser(target.id);
    await interaction.reply({
      content: `✅ Käyttäjän **${target.username}** kalenteri on resetoitu!`,
      ephemeral: true,
    });
  } else if (sub === 'all') {
    const count = resetAll();
    await interaction.reply({
      content: `✅ Kaikkien käyttäjien kalenterit resetoitu! (${count} käyttäjää)`,
      ephemeral: true,
    });
  }
}

export default { data, execute };
