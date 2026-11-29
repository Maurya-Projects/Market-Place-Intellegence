import nodemailer from 'nodemailer';
import { prisma } from './prisma';

export interface ContactMessagePayload {
  name: string;
  email: string;
  phone?: string;
  subject?: string;
  message: string;
  ip?: string;
  userAgent?: string;
}

const TARGET_CONTACT_EMAIL = 'abhishekmauryareck@gmail.com';

/**
 * Sends a notification email to abhishekmauryareck@gmail.com when a user submits the Contact Us form.
 * Uses nodemailer with SMTP credentials if configured, or logs the structured dispatch safely.
 */
export async function sendContactNotificationEmail(payload: ContactMessagePayload) {
  const { name, email, phone, subject = 'General Inquiry', message, ip, userAgent } = payload;
  const timestamp = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });

  const emailSubject = `[MarketPulse AI] New Contact Form: ${name} (${subject})`;

  const emailHtml = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #E2E8F0; border-radius: 8px; overflow: hidden; background: #ffffff;">
      <div style="background: #0052CC; padding: 20px; color: #ffffff;">
        <h2 style="margin: 0; font-size: 18px; font-weight: 700;">MarketPulse AI — Contact Form Submission</h2>
        <p style="margin: 5px 0 0 0; font-size: 12px; opacity: 0.9;">Direct inquiry received on ${timestamp} IST</p>
      </div>

      <div style="padding: 24px; color: #1E293B; font-size: 14px; line-height: 1.6;">
        <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px;">
          <tr>
            <td style="padding: 8px 0; font-weight: 600; width: 140px; color: #64748B;">Sender Name:</td>
            <td style="padding: 8px 0; color: #0F172A; font-weight: bold;">${name}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; font-weight: 600; color: #64748B;">Sender Email:</td>
            <td style="padding: 8px 0;"><a href="mailto:${email}" style="color: #0052CC; text-decoration: underline;">${email}</a></td>
          </tr>
          ${phone ? `
          <tr>
            <td style="padding: 8px 0; font-weight: 600; color: #64748B;">Phone / WhatsApp:</td>
            <td style="padding: 8px 0; color: #0F172A;">${phone}</td>
          </tr>` : ''}
          <tr>
            <td style="padding: 8px 0; font-weight: 600; color: #64748B;">Inquiry Topic:</td>
            <td style="padding: 8px 0; color: #0F172A;">${subject}</td>
          </tr>
          ${ip ? `
          <tr>
            <td style="padding: 8px 0; font-weight: 600; color: #64748B;">IP Address:</td>
            <td style="padding: 8px 0; color: #64748B; font-size: 12px;">${ip}</td>
          </tr>` : ''}
        </table>

        <div style="background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 6px; padding: 16px; margin-top: 10px;">
          <div style="font-weight: 600; font-size: 12px; text-transform: uppercase; letter-spacing: 0.5px; color: #64748B; margin-bottom: 8px;">Message Content:</div>
          <div style="white-space: pre-wrap; color: #0F172A; font-size: 14px;">${message}</div>
        </div>

        <div style="margin-top: 24px; padding-top: 16px; border-top: 1px solid #E2E8F0; font-size: 12px; color: #64748B;">
          You can reply directly to this inquiry by hitting reply or emailing <a href="mailto:${email}" style="color: #0052CC;">${email}</a>.
        </div>
      </div>
    </div>
  `;

  const emailText = `
MarketPulse AI — Contact Form Submission
---------------------------------------
Received: ${timestamp} IST

Name: ${name}
Email: ${email}
${phone ? `Phone/WhatsApp: ${phone}\n` : ''}Subject: ${subject}
${ip ? `IP Address: ${ip}\n` : ''}

Message:
${message}
  `.trim();

  // Check if SMTP is configured
  const smtpHost = process.env.SMTP_HOST;
  const smtpPort = parseInt(process.env.SMTP_PORT || '587', 10);
  const smtpUser = process.env.SMTP_USER;
  const smtpPass = process.env.SMTP_PASS;
  const fromEmail = process.env.SMTP_FROM || process.env.EMAIL_FROM || 'MarketPulse AI <system@marketpulse.ai>';

  let emailSent = false;
  let messageId: string | undefined;

  if (smtpHost && smtpUser && smtpPass) {
    try {
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: smtpPort,
        secure: smtpPort === 465,
        auth: {
          user: smtpUser,
          pass: smtpPass,
        },
      });

      const info = await transporter.sendMail({
        from: fromEmail,
        to: TARGET_CONTACT_EMAIL,
        replyTo: email,
        subject: emailSubject,
        text: emailText,
        html: emailHtml,
      });

      emailSent = true;
      messageId = info.messageId;
      console.log(`[Contact Mailer] Notification email sent to ${TARGET_CONTACT_EMAIL}: ${info.messageId}`);
    } catch (err: any) {
      console.error('[Contact Mailer] SMTP transport failed:', err.message);
    }
  }

  // Always record an immutable audit log row so no contact message is lost
  try {
    await prisma.auditLog.create({
      data: {
        actorType: 'contact_form_lead',
        action: 'CONTACT_FORM_SUBMISSION',
        resourceType: 'inquiry',
        resourceId: email,
        beforeJson: JSON.stringify({
          recipient: TARGET_CONTACT_EMAIL,
          senderName: name,
          senderEmail: email,
          phone,
          subject,
          smtpConfigured: Boolean(smtpHost && smtpUser),
          emailSent,
          messageId,
        }),
        afterJson: JSON.stringify({
          message,
          ip,
          userAgent,
          timestamp,
        }),
      },
    });
  } catch (auditErr) {
    console.warn('[Contact Mailer] Audit log save failed:', auditErr);
  }

  return {
    success: true,
    recipient: TARGET_CONTACT_EMAIL,
    emailSent,
    messageId,
  };
}
