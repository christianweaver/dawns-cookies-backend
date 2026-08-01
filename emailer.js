// Sends YOU a notification email whenever a new order or suggestion comes in.
// If email sending fails for any reason, we log it but don't crash the
// request — the order/suggestion is already safely saved in the database,
// so a flaky email service shouldn't cause the customer to see an error.

const { Resend } = require('resend');

const resend = new Resend(process.env.RESEND_API_KEY);

async function sendNotification({ subject, text }) {
  try {
    await resend.emails.send({
      from: process.env.FROM_EMAIL,
      to: process.env.NOTIFY_EMAIL,
      subject,
      text
    });
  } catch (err) {
    console.error('Email notification failed (data was still saved):', err.message);
  }
}

module.exports = { sendNotification };
