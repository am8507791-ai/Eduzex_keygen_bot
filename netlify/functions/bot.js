// netlify/functions/telegramBot.js

const TELEGRAM_BOT_TOKEN = '8955061385:AAEIjVU00pOrVPA9qlbCy50Fcg4qUXhuQnY';
const LINKPAYS_API_TOKEN = '9c012e8e24634b3682de4b6d1518e0aa9150de6b';

// Firebase REST API details
const FIREBASE_PROJECT_ID = "keyverify-96468";
const FIREBASE_API_KEY = "AIzaSyCx8rxlKOlnlUSX2P7Pnwar1ywIOCzu5xs";

async function sendMessage(chatId, text) {
  const url = `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`;
  await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      chat_id: chatId,
      text: text,
      parse_mode: 'HTML' // Allow bold, italic styling
    })
  });
}

function generateKey() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = 'SIGMA-';
  for (let i = 0; i < 10; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

exports.handler = async function(event, context) {
  // Only handle POST requests from Webhook
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Not Allowed' };
  }

  try {
    const body = JSON.parse(event.body);

    // If text message is received
    if (body.message && body.message.text) {
      const chatId = body.message.chat.id;
      const text = body.message.text;

      if (text === '/start' || text.toLowerCase() === '/getkey') {
        const newKey = generateKey();

        // 1. Save to Firebase using Direct REST API (Super Fast, No Dependencies)
        const firebaseUrl = `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/(default)/documents/access_tokens?documentId=${newKey}&key=${FIREBASE_API_KEY}`;
        
        await fetch(firebaseUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            fields: {
              key: { stringValue: newKey },
              createdAt: { timestampValue: new Date().toISOString() },
              isUsed: { booleanValue: false }
            }
          })
        });

        // 2. Generate LinkPays short URL
        // User jab task pura karega toh is URL pe wapas aayega
        const successUrl = 'https://ais-pre-kkfdnrh5lljd7a7ijmf46z-751326443421.asia-southeast1.run.app/';
        
        const linkpaysUrl = `https://linkpays.in/api?api=${LINKPAYS_API_TOKEN}&url=${encodeURIComponent(successUrl)}`;
        const lpRes = await fetch(linkpaysUrl);
        const lpData = await lpRes.json();

        let shortLink = successUrl;
        if (lpData.status === 'success') {
          shortLink = lpData.shortenedUrl;
        }

        // 3. Send Telegram Reply to User
        const replyText = `
🔑 <b>New Access Key Generated!</b>

✨ <code>${newKey}</code> ✨

<b>How to Unlock:</b>
1️⃣ Tap the key above to copy it.
2️⃣ Click this link: <a href="${shortLink}">Unlock App</a>
3️⃣ Open Link To verification
4️⃣ Paste your key inside the app!

⏳ <i>Key expires in 24 hours. Do not share it!</i>`;

        await sendMessage(chatId, replyText);
      }
    }

    return {
      statusCode: 200,
      body: JSON.stringify({ status: "ok" })
    };
  } catch (error) {
    console.error('Error:', error);
    return {
      statusCode: 500,
      body: JSON.stringify({ error: error.message })
    };
  }
};
