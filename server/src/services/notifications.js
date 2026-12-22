import nodemailer from 'nodemailer';
import { config, integrations } from '../config.js';
import { db, nowIso } from '../db/index.js';

let mailer = null;
function getMailer() {
  if (!integrations.smtp) return null;
  if (!mailer) {
    mailer = nodemailer.createTransport({
      host: config.smtp.host,
      port: config.smtp.port,
      secure: config.smtp.port === 465,
      auth: { user: config.smtp.user, pass: config.smtp.pass },
    });
  }
  return mailer;
}

export function buildWhatsAppLink(message, phone = config.bakery.whatsappNumber) {
  const digits = String(phone || config.bakery.whatsappNumber).replace(/\D/g, '');
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export async function sendEmailNotification({ userId, to, subject, text, html, meta = {} }) {
  let deliveryStatus = 'logged';
  const transport = getMailer();
  if (transport && to) {
    try {
      await transport.sendMail({ from: config.smtp.from, to, subject, text, html });
      deliveryStatus = 'sent';
    } catch (err) {
      console.warn('[email] send failed, logged to outbox:', err.message);
      deliveryStatus = 'failed';
    }
  }
  if (userId) {
    await db.insert('notifications', {
      user_id: userId,
      title: subject,
      message: text,
      type: 'email',
      channel: 'email',
      delivery_status: deliveryStatus,
      is_read: true,
      meta: { ...meta, to },
      created_at: nowIso(),
    });
  }
  return { deliveryStatus, smtpConfigured: integrations.smtp };
}

export async function sendWhatsAppNotification({ userId, toPhone, title, message, meta = {} }) {
  let deliveryStatus = 'logged';
  const cleanPhone = String(toPhone || '').replace(/\D/g, '');
  const formattedPhone = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;

  if (integrations.whatsappCloudApi && formattedPhone) {
    try {
      const resp = await fetch(
        `${config.whatsapp.apiUrl}/${config.whatsapp.phoneNumberId}/messages`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${config.whatsapp.accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            messaging_product: 'whatsapp',
            to: formattedPhone,
            type: 'text',
            text: { body: `${title}\n\n${message}` },
          }),
        }
      );
      deliveryStatus = resp.ok ? 'sent' : 'failed';
    } catch (err) {
      console.warn('[whatsapp] Cloud API error:', err.message);
      deliveryStatus = 'failed';
    }
  }

  const waLink = buildWhatsAppLink(`${title}\n${message}`, formattedPhone || config.bakery.whatsappNumber);
  if (userId) {
    await db.insert('notifications', {
      user_id: userId,
      title,
      message,
      type: 'whatsapp',
      channel: 'whatsapp',
      delivery_status: deliveryStatus,
      is_read: true,
      meta: { ...meta, toPhone: formattedPhone, waLink },
      created_at: nowIso(),
    });
  }
  return { deliveryStatus, waLink, cloudApiConfigured: integrations.whatsappCloudApi };
}

export async function notifyUser({ user, title, message, type = 'order', email = false, whatsapp = false, meta = {} }) {
  if (!user?.id) return null;
  const inApp = await db.insert('notifications', {
    user_id: user.id,
    title,
    message,
    type,
    channel: 'in_app',
    delivery_status: 'sent',
    is_read: false,
    meta,
    created_at: nowIso(),
  });
  if (email && user.email) {
    await sendEmailNotification({ userId: user.id, to: user.email, subject: title, text: message, meta });
  }
  if (whatsapp && user.phone) {
    await sendWhatsAppNotification({ userId: user.id, toPhone: user.phone, title, message, meta });
  }
  return inApp;
}
