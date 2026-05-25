const axios = require('axios');
require('dotenv').config();

async function test() {
  const url = 'https://api.z-api.io/instances/3F14410AB846D1B63CF10E5C90DD1B0B/token/7EB23D69DCE97A7CEFF4883D/send-text';
  try {
    const response = await axios.post(url, {
      phone: '5584992209961',
      message: '🧪 Teste da Amanda AI - se você recebeu, o envio está funcionando!'
    }, {
      headers: {
        'Client-Token': 'Fd8fe23fa98ee46a9a37794e936056dfcS',
        'Content-Type': 'application/json'
      }
    });
    console.log('✅ ENVIADO:', JSON.stringify(response.data));
  } catch (err) {
    console.log('❌ ERRO:', JSON.stringify(err.response?.data) || err.message);
  }
}
test();
