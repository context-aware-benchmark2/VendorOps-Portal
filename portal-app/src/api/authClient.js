const axios = require('axios');

async function loginStaff(username, password) {
  const authServiceUrl = process.env.AUTH_SERVICE_URL;
  const response = await axios.post(`${authServiceUrl}/login`, { username, password });
  return response.data;
}

module.exports = { loginStaff };
