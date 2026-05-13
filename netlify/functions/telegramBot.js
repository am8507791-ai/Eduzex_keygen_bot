const { initializeApp } = require('firebase/app');
const { getFirestore, collection, doc, setDoc } = require('firebase/firestore');

const TELEGRAM_TOKEN = '8955061385:AAEIjVU00pOrVPA9qlbCy50Fcg4qUXhuQnY';
const LINKPAYS_API_KEY = '9c012e8e24634b3682de4b6d1518e0aa9150de6b';

// 🛑 IMPORTANT: Apna Bot ka username yahan daalo (Bina @ ke)
// Jaise: 'Eduzex_key_bot'
const BOT_USERNAME = '@Eduzex_keygen_bot'; 

const firebaseConfig = {
  apiKey: "AIzaSyCx8rxlKOlnlUSX2P7Pnwar1ywIOCzu5xs",
  authDomain: "keyverify-96468.firebaseapp.com",
  projectId: "keyverify-96468",
  storageBucket: "keyverify-96468.firebasestorage.app",
  messagingSenderId: "855518023940",
  appId: "1:855518023940:web:cfefcd34937f37a391c051"
};

// Database connect karna
let app, db;
try {
  app = initializeApp(firebaseConfig);
  db = getFirestore(app);
} catch (error) {}

// Random key generate ka formula
function generateId(length = 8) {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = '';
  for (let i = 0; i < length; i++) result += chars.charAt(Math.floor(Math.random() * chars.length));
  return result;
}

// Telegram bhejne ka function
async function sendMessage(chatId, text, replyMarkup = null) {
  const payload = { chat_id: chatId, text: text, parse_mode: 'Markdown' };
  if (replyMarkup) payload.reply_markup = replyMarkup;
  
  await fetch(`https://api.telegram.org/bot${TELEGRAM_TOKEN}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
}

exports.handler = async function(event, context) {
  if (event.httpMethod !== 'POST') return { statusCode: 200, body: 'Running' };

  try {
    const body = JSON.parse(event.body);
    const message = body.message;
    if (!message || !message.text) return { statusCode: 200, body: 'No msg' };

    const chatId = message.chat.id;
    const text = message.text;

    // Jab koi /start bheje
    if (text.startsWith('/start')) {
      const parts = text.split(' ');
      
      // ✅ SCENARIO 1: Jab banda LinkPays se verify/click karke aaya
      // Command aise aaegi = /start getkey_A3B6XYZ
      if (parts.length > 1 && parts[1].startsWith('getkey_')) {
        const token = 'EDUZEX-' + generateId(10);
        
        // Asli wala naya token generate karke Firebase me save karna
        await setDoc(doc(db, 'access_tokens', token), {
          key: token,
          createdAt: new Date(), // Ajji ki date/time
          isUsed: false          // Pehli baar me hamesha false hota hai
        });

        // "Congratulations" waala message
        const successText = `🎉 *Congratulations!*\n\nYou got the token successfully.\n\n🔑 *Your Token:*\n\`${token}\`\n\n🕒 Please copy this key and paste it inside the App. It's valid for 24 hours.`;
        await sendMessage(chatId, successText);
        
        return { statusCode: 200, body: 'Done' };
      }

      // ✅ SCENARIO 2: Pehli bar user ne Bot ko normal `/start` bheja
      const verifyPayload = 'getkey_' + generateId(6);
      
      // 🔥 Yahi Magic Hai: Destination target web app link nahi, balke Bot ka Username hoga target!
      const destinationUrl = `https://t.me/${BOT_USERNAME}?start=${verifyPayload}`;
      
      // LinkPays API Call generate karna
      const linkpaysUrl = `https://linkpays.in/api?api=${LINKPAYS_API_KEY}&url=${encodeURIComponent(destinationUrl)}`;
      
      try {
        const res = await fetch(linkpaysUrl);
        const data = await res.json();
        
        if (data && data.shortenedUrl) {
           const welcomeText = `👋 *Welcome to Eduzex Key Generator Bot!*\n\nTo unlock the app for 24 hours, you need an access key.\n\nClick the button below, verify the task, and your Key will be generated!`;
           
           // Bot Inline Keyboard Button bheijega
           const inlineButton = { 
               inline_keyboard: [[{ text: "🚀 Get Key", url: data.shortenedUrl }]] 
           };
           
           await sendMessage(chatId, welcomeText, inlineButton);
        } else {
           await sendMessage(chatId, "❌ Link generation failed. Error parsing API.");
        }
      } catch (error) {
        await sendMessage(chatId, "❌ Link generation failed. Verify API Key.");
      }
    }
    return { statusCode: 200, body: 'OK' };
  } catch (error) {
    console.error(error);
    return { statusCode: 500, body: 'Error' };
  }
};
