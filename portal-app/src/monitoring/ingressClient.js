const axios = require('axios');

async function checkIngress(sessionToken) {
  const publicBaseUrl = process.env.PUBLIC_BASE_URL || 'http://nginx';
  const response = await axios.get(`${publicBaseUrl}/health`, {
    headers: { Authorization: `Bearer ${sessionToken}` },
    validateStatus: () => true,
  });
  return response.status;
}

module.exports = { checkIngress };
