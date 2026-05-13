const https = require('https');

const TELEGRAM_TOKEN = process.env.TELEGRAM_TOKEN || "8955061385:AAEIjVU00pOrVPA9qlbCy50Fcg4qUXhuQnY"; 
// Updated to Arolinks API Key
const URL_SHORTENER_API_KEY = "1e31ead171b1c1ca3943f3dcbd85fd50c65a76e7"; 
const FIREBASE_PROJECT_ID = "keyverify-96468"; 
const FIREBASE_DATABASE_ID = "(default)";

// Helper for https requests to avoid crashing on Netlify
function request(url, options, body = null) {
  return new Promise((resolve, reject) => {
    const req = https.request(url, options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          resolve(JSON.parse(data));
        } catch(e) {
          resolve(data);
        }
      });
    });
    req.on('error', reject);
    if (body) {
      req.write(typeof body === 'string' ? body : JSON.stringify(body));
    }
    req.end();
  });
}

exports.handler = async function(event, context) {
  try {
    if (event.httpMethod !== "POST") {
      return { statusCode: 200, body: "Bot is running..." };
    }

    const body = JSON.parse(event.body);
    const message = body.message;

    if (!message || !message.text) {
      return { statusCode: 200, body: "OK" };
    }

    const chatId = message.chat.id;
    const text = message.text.trim();

    const sendMessage = async (chatId, text, replyMarkup = null) => {
      if (!TELEGRAM_TOKEN) return; 
      const payload = {
        chat_id: chatId,
        text: text,
        parse_mode: "HTML",
        disable_web_page_preview: true
      };
      if (replyMarkup) {
        payload.reply_markup = replyMarkup;
      }
      
      await request(`https://api.telegram.org/bot${TELEGRAM_TOKEN}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      }, payload);
    };

    // SCENARIO 1: User returned from the ads with a generated key
    if (text.startsWith("/start EDUZEX-")) {
      const acquiredKey = text.replace("/start ", ""); 
      
      const successMessage = `🎉 <b>Congratulations!</b>\n\nYou got the token successfully.\n\n🔑 <b>Your Token:</b>\n<code>${acquiredKey}</code>\n\n⏱️ Please copy this key and paste it inside the App. It's valid for 24 hours.`;
      
      await sendMessage(chatId, successMessage);
      return { statusCode: 200, body: "OK" };
    }

    // SCENARIO 2: User starts the bot to request a new key
    if (text === "/start" || text === "/start getkey") {
      const randomId = Math.random().toString(36).substring(2, 12).toUpperCase();
      const randomKey = "EDUZEX-" + randomId;

      // 1. Save to Firebase via REST (as unused)
      try {
        const firebaseUrl = `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/${FIREBASE_DATABASE_ID}/documents/tokens/${randomKey}`;
        await request(firebaseUrl, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' }
        }, {
          fields: { 
            used: { booleanValue: false },
            createdAt: { timestampValue: new Date().toISOString() } 
          }
        });
      } catch (dbError) {
        console.error("Firebase Error:", dbError);
      }
      
      // 2. Shorten with arolinks.com (Updated from vplink.in)
      const destinationUrl = `https://t.me/Eduzex_keygen_bot?start=${randomKey}`;
      let shortenedUrl = destinationUrl; 
      
      try {
        // Updated Base URL to Arolinks API
        const lpUrl = `https://arolinks.com/api?api=${URL_SHORTENER_API_KEY}&url=${encodeURIComponent(destinationUrl)}`;
        const linkRes = await request(lpUrl, { method: 'GET' });
        
        // Handle common URL shortener API response payloads
        if (linkRes && linkRes.shortenedUrl) {
           shortenedUrl = linkRes.shortenedUrl;
        } else if (linkRes && linkRes.short) {
           shortenedUrl = linkRes.short;
        } else if (typeof linkRes === 'string' && linkRes.includes('http')) {
           shortenedUrl = linkRes.trim();
        }
      } catch (e) {
        console.error("Shortener Error:", e);
      }

      // 3. Send message with the Button containing the generated ad link
      const msgText = `👋 <b>Welcome to Eduzex Key Generator Bot!</b>\n\nTo unlock the app for 24 hours, you need an access key.\n\nClick the button below, verify the task (watch ads), and your Key will be generated!`;
      
      const replyMarkup = {
        inline_keyboard: [
          [
            { text: "🚀 Get Key", url: shortenedUrl }
          ]
        ]
      };

      await sendMessage(chatId, msgText, replyMarkup);
      return { statusCode: 200, body: "OK" };
    }

    return { statusCode: 200, body: "OK" };

  } catch (error) {
    console.error("Bot Error:", error);
    return { statusCode: 200, body: "OK" };
  }
};
