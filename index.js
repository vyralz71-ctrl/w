import 'dotenv/config';
import { Client, GatewayIntentBits, SlashCommandBuilder, REST, Routes } from 'discord.js';
import axios from 'axios';

const client = new Client({ intents: [GatewayIntentBits.Guilds] });
const topics = new Map();

const commands = [
  new SlashCommandBuilder().setName('newtopicai')
    .setDescription('Create topic')
    .addStringOption(o=>o.setName('topic').setDescription('Topic').setRequired(true))
    .addStringOption(o=>o.setName('instruction').setDescription('Instruction').setRequired(true)),
  new SlashCommandBuilder().setName('deletetopicai')
    .setDescription('Delete topic')
    .addStringOption(o=>o.setName('topic').setDescription('Topic').setRequired(true)),
  new SlashCommandBuilder().setName('savetopicai')
    .setDescription('Set active topic')
    .addStringOption(o=>o.setName('topic').setDescription('Topic').setRequired(true)),
  new SlashCommandBuilder().setName('askai')
    .setDescription('Ask AI')
    .addStringOption(o=>o.setName('input').setDescription('Prompt').setRequired(true)),
  new SlashCommandBuilder().setName('twitembed')
    .setDescription('Convert twitter/x link')
    .addStringOption(o=>o.setName('link').setDescription('Link').setRequired(true))
].map(c=>c.toJSON());

const activeTopic = new Map();

client.once('ready', async ()=>{
  const rest = new REST({version:'10'}).setToken(process.env.DISCORD_TOKEN);
  await rest.put(
    Routes.applicationCommands(process.env.CLIENT_ID),
    { body: commands }
  );
  console.log('Ready');
});

client.on('interactionCreate', async interaction=>{
  if(!interaction.isChatInputCommand()) return;

  if(interaction.commandName==='newtopicai'){
    const topic=interaction.options.getString('topic');
    const instruction=interaction.options.getString('instruction');
    topics.set(topic,instruction);
    return interaction.reply(`Saved topic: ${topic}`);
  }

  if(interaction.commandName==='deletetopicai'){
    const topic=interaction.options.getString('topic');
    topics.delete(topic);
    return interaction.reply(`Deleted topic: ${topic}`);
  }

  if(interaction.commandName==='savetopicai'){
    const topic=interaction.options.getString('topic');
    activeTopic.set(interaction.user.id,topic);
    return interaction.reply(`Active topic: ${topic}`);
  }

  if(interaction.commandName==='askai'){
    await interaction.deferReply();

    const topic = activeTopic.get(interaction.user.id);
    const instruction = topics.get(topic) || 'You are helpful.';
    const input = interaction.options.getString('input');

    const r = await axios.post(
      'https://openrouter.ai/api/v1/chat/completions',
      {
        model: 'openai/gpt-5',
        messages: [
          { role:'system', content: instruction },
          { role:'user', content: input }
        ]
      },
      {
        headers:{
          Authorization:`Bearer ${process.env.OPENROUTER_API_KEY}`,
          'Content-Type':'application/json'
        }
      }
    );

    const out = r.data.choices[0].message.content;
    await interaction.editReply(out.slice(0,1900));
  }

  if(interaction.commandName==='twitembed'){
    const link=interaction.options.getString('link');
    const fixed=link.replace('x.com','fxtwitter.com').replace('twitter.com','fxtwitter.com');
    return interaction.reply(fixed);
  }
});

client.login(process.env.DISCORD_TOKEN);
