const axios = require('axios');

async function getGatewayProfile(accessToken) {
  const response = await axios.get(`${process.env.PUBLIC_GATEWAY_URL}/me`, {
    headers: { Authorization: `Bearer ${accessToken}` },
    validateStatus: () => true,
  });
  return response.data;
}

module.exports = { getGatewayProfile };
