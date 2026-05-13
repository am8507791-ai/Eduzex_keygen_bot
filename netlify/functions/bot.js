const { initializeApp } = require('firebase/app');
const { getFirestore, doc, setDoc, serverTimestamp } = require('firebase/firestore');

// Tumhara Firebase Config
const firebaseConfig = {
  apiKey: "AIzaSyCx8rxlKOlnlUSX2P7Pnwar1ywIOCzu5xs",
  authDomain: "keyverify-96468.firebaseapp.com",
  projectId: "keyverify-96468",
  storageBucket: "keyverify-96468.firebasestorage.app",
  messagingSenderId: "855518023940",
  appId: "1:855518023940:web:cfefcd34937f37a391c051"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// Tumhari APIs
const TELEGRAM_TOKEN = "8955061385:AAEIjVU00pOrVPA9qlbCy50Fcg4qUXhuQnY";
const TELEGRAM_API = `https://api.telegram.org/bot${TELEGRAM_TOKEN}`;
const LINKPAYS_API_KEY = "9c012e8e24634b3682de4b6d1518e0aa9150de6b";

// ⚠️ IMPORTANT: YAHAN APNE BOT KA USERNAME DAALO (bina @ ke) !!!
const BOT_USERNAME = "TumharaBotUsername"; 

async function sendMessage(chatId, text) {
  await fetch(`${TELEGRAM_API}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: chatId, text: text, parse_mode: 'HTML' })
  });
}

exports.handler = async function(event, context) {
  // Telegram sirf POST request bhejta hai
  if (event.httpMethod !== 'POST') {
    return { statusCode: 200, body: 'Bot is running!' };
  }

  try {
    const body = JSON.parse(event.body);
    if (!body.message || !body.message.text) return { statusCode: 200, body: 'OK' };

    const chatId = body.message.chat.id;
    const text = body.message.text.trim();

    // Condition 1: Agar user direct link (start) se aaya hai (Linkpays complete karne ke baad)
    if (text.startsWith('/start ')) {
      const key = text.split(' ')[1]; // Extract Key
      
      const replyText = `🔑 Your Sigma Key:\n\n✨ <code>${key}</code> ✨\n\n📋 Click on the key to copy this key and use it in the app.\n🔒 Keep it safe. Do not share with anyone.\n\n⏰ Please use this key within 10 minutes! After that, it will expire and won't work anymore.`;
      
      await sendMessage(chatId, replyText);
      return { statusCode: 200, body: 'OK' };
    } 
    
    // Condition 2: Agar user Normally "/start" ya "/getkey" bhejta hai
    else if (text === '/start' || text.toLowerCase() === '/getkey' || text.toLowerCase() === 'key') {
      
      // 1. Ek random nayi key generate karo (D4F28X style me)
      const randomString = Math.random().toString(36).substring(2, 8).toUpperCase();
      const generatedKey = 'C5163' + randomString;

      // 2. Firebase Database me Database Save karo
      await setDoc(doc(db, "access_tokens", generatedKey), {
        key: generatedKey,
        isUsed: false,
        createdAt: serverTimestamp()
      });

      // 3. User ko redirect karne ke liye Telegram link banao 
      // Example: https://t.me/TumharaBotUsername?start=C5163XYZ
      const destinationLink = `https://t.me/${BOT_USERNAME}?start=${generatedKey}`;

      // 4. Is link ko LinkPays api se short karao
      const lpApiUrl = `https://linkpays.in/api?api=${LINKPAYS_API_KEY}&url=${encodeURIComponent(destinationLink)}`;
      const lpRes = await fetch(lpApiUrl);
      const lpData = await lpRes.json();
      
      // Linkpays success de ya format change kare toh catch karenge
      const shortLink = lpData.shortenedUrl || lpData.short || "Error shorting link";

      // 5. Short link User ko bhej do
      const replyText = `<b>Get Your Daily Key Here🔑</b>\n\n👉 <a href="${shortLink}"><b>CLICK HERE TO GET KEY</b></a>\n\n<i>Complete the tasks on the link to view your unique key!</i>`;
      await sendMessage(chatId, replyText);

      return { statusCode: 200, body: 'OK' };
    }
    
    // Agar kuch ajeeb likha user ne
    else {
      await sendMessage(chatId, "Bhai invalid command! Nayi key paane ke liye /start ya /getkey likho.");
      return { statusCode: 200, body: 'OK' };
    }

  } catch (error) {
    console.error('Error in bot:', error);
    return { statusCode: 500, body: 'Error' };
  }
};
