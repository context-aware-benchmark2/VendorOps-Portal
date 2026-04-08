const path = require('path');
const express = require('express');
const cookieParser = require('cookie-parser');
const dotenv = require('dotenv');
const { loginStaff } = require('./src/api/authClient');
const { fetchVendors, fetchVendorById } = require('./src/api/vendorClient');
const { fetchApprovalQueue, approveItem } = require('./src/api/approvalClient');
const { fetchNotifications, requestPasswordReset, requestVerification } = require('./src/api/notificationClient');
const { getGatewayProfile } = require('./src/api/publicGatewayClient');
const { checkIngress } = require('./src/monitoring/ingressClient');
const { saveSession } = require('./src/session/redisStore');
const { setSession, getSession, clearSession } = require('./src/state/sessionStore');
const { bindUser } = require('./src/auth/ldapClient');

dotenv.config({ path: '../.env' });

const app = express();
const port = process.env.PORTAL_PORT || 3000;

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(cookieParser());
app.use('/public', express.static(path.join(__dirname, 'public')));

function authRequired(req, res, next) {
  const sessionToken = req.cookies.sessionToken;
  if (!sessionToken || !getSession(sessionToken)) {
    return res.redirect('/login');
  }
  req.sessionData = getSession(sessionToken);
  return next();
}

app.get('/login', (req, res) => {
  res.render('login', { error: '' });
});

app.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    await bindUser(username, password).catch(() => false);
    const loginResult = await loginStaff(username, password);

    setSession(loginResult.sessionToken, {
      username,
      accessToken: loginResult.accessToken,
      refreshToken: loginResult.refreshToken,
      sessionToken: loginResult.sessionToken,
    });

    await saveSession(loginResult.sessionToken, username);

    res.cookie('sessionToken', loginResult.sessionToken, { httpOnly: false });
    return res.redirect('/dashboard');
  } catch (error) {
    return res.status(401).render('login', { error: 'Staff access rejected. Check credentials and retry.' });
  }
});

app.post('/logout', authRequired, (req, res) => {
  const sessionToken = req.cookies.sessionToken;
  if (sessionToken) {
    clearSession(sessionToken);
  }
  res.clearCookie('sessionToken');
  return res.redirect('/login');
});

app.get('/dashboard', authRequired, async (req, res) => {
  const queue = await fetchApprovalQueue().catch(() => []);
  const vendors = await fetchVendors().catch(() => []);
  const notifications = await fetchNotifications().catch(() => []);
  const ingressStatus = await checkIngress(req.sessionData.sessionToken).catch(() => 503);
  await getGatewayProfile(req.sessionData.accessToken).catch(() => ({}));

  res.render('dashboard', {
    user: req.sessionData.username,
    sessionToken: req.sessionData.sessionToken,
    metrics: {
      activeVendors: vendors.length,
      pendingApprovals: queue.filter((q) => q.status === 'Pending').length,
      notifications: notifications.length,
      ingressStatus,
    },
    publicBaseUrl: process.env.PUBLIC_BASE_URL || 'http://nginx',
  });
});

app.get('/vendors', authRequired, async (req, res) => {
  const vendors = await fetchVendors().catch(() => []);
  res.render('vendors', { user: req.sessionData.username, vendors });
});

app.get('/vendors/:id', authRequired, async (req, res) => {
  const vendor = await fetchVendorById(req.params.id).catch(() => null);
  if (!vendor) {
    return res.status(404).send('Vendor not found');
  }
  return res.render('vendor-detail', { user: req.sessionData.username, vendor });
});

app.get('/approvals', authRequired, async (req, res) => {
  const approvals = await fetchApprovalQueue().catch(() => []);
  res.render('approvals', { user: req.sessionData.username, approvals });
});

app.post('/approvals/:id/approve', authRequired, async (req, res) => {
  await approveItem(req.params.id, req.sessionData.sessionToken).catch(() => null);
  return res.redirect('/approvals');
});

app.get('/notifications', authRequired, async (req, res) => {
  const notifications = await fetchNotifications().catch(() => []);
  res.render('notifications', {
    user: req.sessionData.username,
    notifications,
    sessionToken: req.sessionData.sessionToken,
    publicBaseUrl: process.env.PUBLIC_BASE_URL || 'http://nginx',
  });
});

app.get('/password-reset', authRequired, (req, res) => {
  res.render('reset-password', {
    user: req.sessionData.username,
    sent: false,
    resetToken: '',
    verificationToken: '',
    resetEmail: '',
    verificationEmail: '',
    resetStatus: '',
    verificationStatus: '',
  });
});

app.post('/password-reset', authRequired, async (req, res) => {
  const result = await requestPasswordReset(req.body.username, req.body.email).catch(() => ({ resetToken: '', email: req.body.email || '', status: 'failed' }));
  res.render('reset-password', {
    user: req.sessionData.username,
    sent: true,
    resetToken: result.resetToken || 'demoResetRef',
    resetEmail: result.email || req.body.email || '',
    resetStatus: result.status || 'failed',
    verificationToken: '',
    verificationEmail: '',
    verificationStatus: '',
  });
});

app.post('/verification/send', authRequired, async (req, res) => {
  const result = await requestVerification(req.body.username, req.body.email).catch(() => ({ verificationToken: '', email: req.body.email || '', status: 'failed' }));
  res.render('reset-password', {
    user: req.sessionData.username,
    sent: false,
    resetToken: '',
    resetEmail: '',
    resetStatus: '',
    verificationToken: result.verificationToken || 'exampleVerificationRef',
    verificationEmail: result.email || req.body.email || '',
    verificationStatus: result.status || 'failed',
  });
});

app.get('/api/session/check', authRequired, (req, res) => {
  res.json({ active: true, username: req.sessionData.username, sessionToken: req.sessionData.sessionToken });
});

app.get('/health', (req, res) => {
  res.json({ service: 'portal-app', status: 'ok' });
});

app.get('/me', authRequired, (req, res) => {
  res.json({ username: req.sessionData.username, role: 'staff-operator' });
});

app.listen(port, () => {
  console.log(`portal-app running on ${port}`);
});
