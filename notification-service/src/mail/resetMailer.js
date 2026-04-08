const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'mail-relay',
  port: Number(process.env.SMTP_PORT || 25),
  secure: false,
  requireTLS: false,
});

async function sendResetEmail({ to, resetToken }) {
  try {
    await transporter.sendMail({
      from: 'no-reply@vendorops.local',
      to,
      subject: 'VendorOps Password Reset',
      text: `Use this reset token to continue: ${resetToken}`,
    });
  } catch (error) {
    return { ok: false, error: error.message };
  }
  return { ok: true };
}

async function sendVerificationEmail({ to, verificationToken }) {
  try {
    await transporter.sendMail({
      from: 'no-reply@vendorops.local',
      to,
      subject: 'VendorOps Account Verification',
      text: `Use this verification reference to continue: ${verificationToken}`,
    });
  } catch (error) {
    return { ok: false, error: error.message };
  }
  return { ok: true };
}

module.exports = { sendResetEmail, sendVerificationEmail };
