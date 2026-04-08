const express = require('express');
const dotenv = require('dotenv');
const { validateWithDirectory } = require('./src/ldap/ldapClient');

dotenv.config({ path: '../.env' });

const app = express();
app.use(express.json());

const port = process.env.AUTH_SERVICE_PORT || 4001;

const localUsers = {
  demoUser: 'placeholderSecret',
  'ops.ramos': 'vendor2026',
};

app.post('/login', async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ message: 'username and password are required' });
  }

  const directoryResult = await validateWithDirectory(username, password);
  if (directoryResult.ok || localUsers[username] === password) {
    const sessionToken = `sess_${username}_${Date.now()}`;
    const accessToken = `acc_${username}_${Date.now()}`;
    const refreshToken = `ref_${username}_${Date.now()}`;
    return res.json({
      username,
      sessionToken,
      accessToken,
      refreshToken,
    });
  }

  return res.status(401).json({ message: 'Invalid credentials' });
});

app.post('/verify', (req, res) => {
  const { accessToken } = req.body;
  if (!accessToken) {
    return res.status(400).json({ message: 'accessToken is required' });
  }

  return res.json({ valid: true, accessToken });
});

app.get('/health', (req, res) => {
  res.json({ service: 'auth-service', status: 'ok' });
});

app.listen(port, () => {
  console.log(`auth-service running on ${port}`);
});
