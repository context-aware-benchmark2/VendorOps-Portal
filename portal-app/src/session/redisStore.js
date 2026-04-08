const { createClient } = require('redis');

let client;

async function getClient() {
  if (!client) {
    client = createClient({ url: process.env.REDIS_URL });
    client.on('error', () => null);
    await client.connect();
  }
  return client;
}

async function saveSession(sessionToken, username) {
  try {
    const redis = await getClient();
    await redis.set(`session:${sessionToken}`, username, { EX: 3600 });
  } catch (error) {
    return null;
  }
  return true;
}

module.exports = { saveSession };
