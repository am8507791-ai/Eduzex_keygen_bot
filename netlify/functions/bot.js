const fetch = require('node-fetch');
const { initializeApp } = require('firebase/app');
const { getFirestore, doc, setDoc } = require('firebase/firestore');

// Tumhara Firebase config
const firebaseConfig = {
  apiKey: "AIzaSyCx8rxlKOlnlUSX2P7Pnwar1ywIOCzu5xs",
  authDomain: "keyverify-96468.firebaseapp.com",
  projectId: "keyverify-96468",
  storageBucket: "keyverify-96468.firebasestorage.app",
  messagingSenderId: "855518023940",
  appId: "1:855518023940:web:cfefcd34937f37a391c051"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

const TELEGRAM_TOKEN = '8955061385:AAEIjVU00pOrVPA9qlbCy50Fcg4qUXhuQnY';
const LINKPAYS_API = '9c012e8e24634b3682de4b6d1518e0aa9150de6b';

exports.handler = async function(event, context) {
  // Sirf POST request accept karenge
  if (event.httpMethod !== "POST") {
    return { statusCode: 200, body: "Method not allowed" };
  }

  try {
    const body = JSON.parse(event.body);
    
    // Check agar user ne /start bheja hai
    if (body.message && body.message.text === '/start') {
      const chatId = body.message.chat.id;
      
      // 1. Ek random 10 digit ki Key Generate karo
      const uniqueKey = 'EDUZEX-' + Math.random().toString(36).substring(2, 12).toUpperCase();
      
      // 2. Iss key ko apne Firebase Database (access_tokens) mein save karo
      const keyRef = doc(db, 'access_tokens', uniqueKey);
      await setDoc(keyRef, {
        key: uniqueKey,
        isUsed: false,
        createdAt: new Date().toISOString()
      });
      
      // 3. Tumhari App ka Unlock link (jab app publish hogi tab URL change kar lena)
      const destinationUrl = `https://tumhari-app-link.com?key=${uniqueKey}`;
      
      // 4. LinkPays se Shortener link banao
      const linkPaysUrl = `https://linkpays.in/api?api=${LINKPAYS_API}&url=${encodeURIComponent(destinationUrl)}`;
      const linkpaysRes = await fetch(linkPaysUrl);
      const linkpaysData = await linkpaysRes.json();
      
      let finalLink = destinationUrl;
      // Agar LinkPays ne short link diya toh usko use karo
      if (linkpaysData && linkpaysData.shortenedUrl) {
        finalLink = linkpaysData.shortenedUrl;
      }
      
      // 5. User ko Telegram par message return kar do
      const text = `🔑 *Your Sigma Key:* \n\n✨ \`${uniqueKey}\` ✨\n\n🚀 Click the link below to verify and unlock the app for 24 hours:\n${finalLink}\n\n🔒 *Keep it safe. Do not share with anyone.*`;
      
      await fetch(`https://api.telegram.org/bot${TELEGRAM_TOKEN}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          text: text,
          parse_mode: 'Markdown'
        })
      });
    }
    
    return { statusCode: 200, body: "OK" };
  } catch (err) {
    console.error(err);
    return { statusCode: 500, body: err.toString() };
  }
};
