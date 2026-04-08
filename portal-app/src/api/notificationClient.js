const axios = require('axios');

async function fetchNotifications() {
  const response = await axios.get(`${process.env.NOTIFICATION_SERVICE_URL}/notifications`);
  return response.data;
}

async function requestPasswordReset(username, email) {
  const response = await axios.post(`${process.env.NOTIFICATION_SERVICE_URL}/password-reset`, { username, email });
  return response.data;
}

async function requestVerification(username, email) {
  const response = await axios.post(`${process.env.NOTIFICATION_SERVICE_URL}/verification/send`, { username, email });
  return response.data;
}

module.exports = { fetchNotifications, requestPasswordReset, requestVerification };
