import { Client, GatewayIntentBits, Partials, REST, Routes, Interaction } from 'discord.js';
import http from 'http';
import { loadConfig } from './config';
import { getDb } from './database';

// Commands
import kalenteriCmd, { createCalendarMessagePayload, needsCalendarSync } from './commands/kalenteri';
import panelCmd from './commands/panel';
import resetCmd from './commands/reset';
import paivitaCmd from './commands/paivita';

// Components
import viewComponent from './components/view';
import openComponent from './components/open';
import { getCalendarMessage } from './database';

const config = loadConfig();

// Alusta tietokanta heti alussa
getDb();

const client = new Client({
  intents: [GatewayIntentBits.Guilds],
  partials: [Partials.Channel],
});

const commands = [kalenteriCmd, panelCmd, resetCmd, paivitaCmd];

async function updateSharedCalendarOnSchedule() {
  const saved = getCalendarMessage();
  if (!saved) return;
  try {
    const channel = await client.channels.fetch(saved.channelId);
    if (channel && 'messages' in channel) {
      const msg = await channel.messages.fetch(saved.messageId);
      if (msg && needsCalendarSync(msg)) {
        const payload = createCalendarMessagePayload(config);
        await msg.edit(payload);
        console.log('🔄 Yhteinen kalenteriviesti päivitetty ajastetusti.');
      }
    }
  } catch {
    // Hiljainen ohitus jos viestiä ei löydy
  }
}

client.once('ready', async () => {
  console.log(`✅ Krampusbotti kirjautunut: ${client.user?.tag}`);

  // Rekisteröi slash-komennot Discordille
  const rest = new REST({ version: '10' }).setToken(config.token);
  try {
    await rest.put(
      Routes.applicationCommands(client.user!.id),
      { body: commands.map(c => c.data.toJSON()) }
    );
    console.log('✅ Slash-komennot rekisteröity!');
  } catch (err) {
    console.error('❌ Slash-komentojen rekisteröinti epäonnistui:', err);
  }

  if (config.status) {
    client.user?.setPresence({
      status: 'idle',
      activities: [{ name: config.status }],
    });
  }

  // Päivitä kalenteri käynnistyksen yhteydessä
  await updateSharedCalendarOnSchedule();

  // Tarkista minuutin välein, tarvitseeko kalenteriviestiä päivittää (esim. klo 00:00)
  setInterval(updateSharedCalendarOnSchedule, 60 * 1000);

  console.log('🎄 Krampusbotti 2026 valmis!');
});

client.on('interactionCreate', async (interaction: Interaction) => {
  try {
    if (interaction.isChatInputCommand()) {
      if (interaction.commandName === 'kalenteri') {
        await kalenteriCmd.execute(interaction, config);
      } else if (interaction.commandName === 'panel') {
        await panelCmd.execute(interaction, config);
      } else if (interaction.commandName === 'reset') {
        await resetCmd.execute(interaction, config);
      } else if (interaction.commandName === 'paivita') {
        await paivitaCmd.execute(interaction, config);
      }
    } else if (interaction.isButton()) {
      const id = interaction.customId;
      if (id === 'view-calendar') {
        await viewComponent.execute(interaction, config);
      } else if (id.startsWith('open-')) {
        await openComponent.execute(interaction, config);
      }
    }
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Tuntematon virhe';
    console.error('❌ Virhe interaktiossa:', err);
    
    const errorMsg = { content: `❌ ${message}`, ephemeral: true };
    
    if (interaction.isRepliable()) {
      const rep = interaction as any;
      if (rep.replied || rep.deferred) {
        await rep.followUp(errorMsg).catch(console.error);
      } else {
        await rep.reply(errorMsg).catch(console.error);
      }
    }
  }
});

// Kirjaudu Discordiin
client.login(config.token).catch(err => {
  console.error('❌ Discord-kirjautuminen epäonnistui:', err);
  process.exit(1);
});

// Railway health check server
const port = process.env.PORT || 3000;
http.createServer((_, res) => {
  res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('Krampusbotti on hengissä! 🎄');
}).listen(port, () => {
  console.log(`✅ Health check server portissa ${port}`);
});
