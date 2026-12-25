import { Resend } from 'resend';
import { Expo } from 'expo-server-sdk';
import { env } from '../../config/env.js';
import { PushToken } from '../../models/pushToken.model.js';

const resend = env.RESEND_API_KEY ? new Resend(env.RESEND_API_KEY) : null;
const expo = new Expo();

export async function sendEmail({ to, subject, html, attachments = [] }) {
  if (!resend) {
    console.log(`[Email Skipped - No RESEND_API_KEY] To: ${to} | Subject: ${subject}`);
    return { skipped: true };
  }

  return resend.emails.send({
    from: env.EMAIL_FROM,
    to,
    subject,
    html,
    attachments,
  });
}

export async function sendPushToUser(userId, { title, body, data = {} }) {
  const tokens = await PushToken.find({ userId }).lean();
  if (!tokens.length) return { sent: 0 };

  const messages = [];
  for (const record of tokens) {
    if (!Expo.isExpoPushToken(record.token)) continue;
    messages.push({
      to: record.token,
      sound: 'default',
      title,
      body,
      data,
    });
  }

  const chunks = expo.chunkPushNotifications(messages);
  let sent = 0;

  for (const chunk of chunks) {
    try {
      const receipts = await expo.sendPushNotificationsAsync(chunk);
      sent += receipts.length;
    } catch (err) {
      console.error('Expo push chunk error:', err);
    }
  }

  return { sent };
}