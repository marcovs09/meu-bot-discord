const { Client, GatewayIntentBits, Events } = require('discord.js');
const { joinVoiceChannel, createAudioPlayer, createAudioResource, VoiceConnectionStatus } = require('@discordjs/voice');
const axios = require('axios');
const fs = require('fs');
const path = require('path');
require('opusscript');

const DISCORD_TOKEN = 'MTQ4OTA1MTkxNDU4NTc3MjIwMg.G7DoBv.bxJ86vTqrCWSsaueztCEFEc93L4qX6hp0Xwcd4';
const CANAL_TEXTO = 'chat-ao-vivo';

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildVoiceStates
    ]
});

let conexaoVoz = null;
let playerAudio = null;

async function entrarNaCall(canal) {
    if (conexaoVoz) conexaoVoz.destroy();

    conexaoVoz = joinVoiceChannel({
        channelId: canal.id,
        guildId: canal.guild.id,
        adapterCreator: canal.guild.voiceAdapterCreator
    });

    playerAudio = createAudioPlayer();
    conexaoVoz.subscribe(playerAudio);
    console.log(`✅ Conectado em: ${canal.name}`);
}

async function falar(texto) {
    if (!playerAudio) return;

    const arquivoTemp = path.join(__dirname, 'temp_audio.mp3');

    try {
        console.log(`🔊 Gerando áudio: "${texto}"`);

        // Google TTS - GRÁTIS e funciona SEMPRE
        const url = `https://translate.google.com/translate_tts?ie=UTF-8&q=${encodeURIComponent(texto)}&tl=pt&client=tw-ob`;
        
        const resposta = await axios({
            method: 'GET',
            url: url,
            responseType: 'stream'
        });

        const writer = fs.createWriteStream(arquivoTemp);
        resposta.data.pipe(writer);

        await new Promise((resolve, reject) => {
            writer.on('finish', resolve);
            writer.on('error', reject);
        });

        console.log(`✅ Áudio gerado, tocando...`);
        
        const recurso = createAudioResource(arquivoTemp);
        playerAudio.play(recurso);

        setTimeout(() => {
            fs.unlink(arquivoTemp, () => {});
        }, 5000);

    } catch (erro) {
        console.error('Erro:', erro.message);
    }
}

client.once(Events.ClientReady, (c) => {
    console.log(`✅ Bot CHAT AO VIVO online!`);
    console.log(`📝 Monitorando: #${CANAL_TEXTO}`);
});

client.on(Events.MessageCreate, async (mensagem) => {
    if (mensagem.author.bot) return;

    if (mensagem.channel.name === CANAL_TEXTO) {
        console.log(`📩 ${mensagem.author.username}: "${mensagem.content}"`);

        if (!conexaoVoz || conexaoVoz.state.status === 'destroyed') {
            const canalVoz = mensagem.member?.voice.channel;
            
            if (canalVoz) {
                await entrarNaCall(canalVoz);
            } else {
                mensagem.reply('🎤 Entre em uma call primeiro!');
                return;
            }
        }

        setTimeout(() => {
            falar(mensagem.content);
        }, 500);
    }
});

client.login(DISCORD_TOKEN);