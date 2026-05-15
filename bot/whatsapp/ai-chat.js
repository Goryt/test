const Groq = require('groq-sdk');
const config = require('../config');
const { getSettings } = require('../utils/json-store');

let groqClient = null;

function getAIClient() {
  if (!config.AI_API_KEY) return null;
  if (!groqClient) {
    groqClient = new Groq({ apiKey: config.AI_API_KEY });
  }
  return groqClient;
}

async function getAIResponse(userMessage, senderName) {
  const client = getAIClient();
  if (!client) {
    return 'Maaf, fitur AI belum dikonfigurasi. Silakan hubungi admin untuk mengatur API key.';
  }

  const settings = getSettings();
  const systemPrompt = settings.ai_system_prompt ||
    'Kamu adalah asisten bot absensi sholat yang membantu dalam bahasa Indonesia. Jawab dengan singkat dan ramah.';

  try {
    const completion = await client.chat.completions.create({
      model: config.AI_MODEL,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: `[${senderName}]: ${userMessage}` },
      ],
      max_tokens: 500,
      temperature: 0.7,
    });

    return completion.choices[0]?.message?.content || 'Maaf, saya tidak bisa merespon saat ini.';
  } catch (err) {
    console.error('[ERROR] AI response:', err.message);
    return 'Maaf, terjadi kesalahan saat memproses pesan Anda.';
  }
}

module.exports = { getAIResponse };
