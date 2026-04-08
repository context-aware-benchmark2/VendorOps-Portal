const express = require('express');
const dotenv = require('dotenv');
const { sendResetEmail, sendVerificationEmail } = require('./src/mail/resetMailer');

dotenv.config({ path: '../.env' });

const app = express();
app.use(express.json());

const port = process.env.NOTIFICATION_SERVICE_PORT || 4004;

const notifications = [
  { id: 'N-001', level: 'info', message: 'Daily vendor sync completed', timestamp: '08:10' },
  { id: 'N-002', level: 'warning', message: '2 approvals pending SLA threshold', timestamp: '08:34' },
  { id: 'N-003', level: 'success', message: 'Session verification jobs are healthy', timestamp: '09:02' }
];

app.get('/notifications', (req, res) => {
  res.json(notifications);
});

app.post('/password-reset', async (req, res) => {
  const { username, email } = req.body;
  if (!username) {
    return res.status(400).json({ message: 'username is required' });
  }

  const recipientEmail = email && String(email).trim() ? String(email).trim() : `${username}@vendorops.local`;
  const resetToken = `reset_${username}_${Date.now()}`;
  const result = await sendResetEmail({
    to: recipientEmail,
    resetToken,
  });

  if (!result.ok) {
    return res.status(502).json({ username, email: recipientEmail, resetToken, status: 'failed', delivered: false, error: result.error });
  }

  return res.json({ username, email: recipientEmail, resetToken, status: 'sent', delivered: true });
});

app.post('/verification/send', async (req, res) => {
  const { username, email } = req.body;
  if (!username) {
    return res.status(400).json({ message: 'username is required' });
  }

  const recipientEmail = email && String(email).trim() ? String(email).trim() : `${username}@vendorops.local`;
  const verificationToken = `verify_${username}_${Date.now()}`;
  const result = await sendVerificationEmail({
    to: recipientEmail,
    verificationToken,
  });

  if (!result.ok) {
    return res.status(502).json({ username, email: recipientEmail, verificationToken, status: 'failed', delivered: false, error: result.error });
  }

  return res.json({ username, email: recipientEmail, verificationToken, status: 'sent', delivered: true });
});

app.get('/health', (req, res) => {
  res.json({ service: 'notification-service', status: 'ok' });
});

app.listen(port, () => {
  console.log(`notification-service running on ${port}`);
});
