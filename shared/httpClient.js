const axios = require('axios');

function createHttpClient(baseURL) {
  return axios.create({
    baseURL,
    timeout: 8000,
  });
}

module.exports = { createHttpClient };
