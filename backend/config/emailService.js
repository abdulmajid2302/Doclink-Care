import nodemailer from 'nodemailer';
import crypto from 'crypto';
import dotenv from 'dotenv';

dotenv.config();

// Create transporter.
//
// Resend used to be preferred whenever its key was present, but a key whose
// sending domain is unverified rejects every message with a 535/403 — and
// because the transport was chosen once at load time, that poisoned all mail:
// sign-in codes, password resets, appointment notices. Gmail is a fully
// configured account that does deliver, so EMAIL_TRANSPORT decides who leads
// and the other configured service stays as a safety net.
let primaryTransport = null;
let fallbackTransporter = null;
let transporter = null;

const logTransportStatus = (label, transport, isFallback = false) => {
  if (process.env.NODE_ENV === 'test') return;
  transport.verify((error) => {
    if (error) {
      if (isFallback) {
        console.warn(`⚠️ ${label} Email transporter unavailable (${error.responseCode || error.code || error.message}); primary transport will be used.`);
      } else {
        console.error(`❌ ${label} Email transporter error:`, error);
      }
    } else {
      console.log(`✅ ${label} Email service ready to send messages`);
    }
  });
};

const gmailTransport =
  process.env.EMAIL_PASSWORD && process.env.EMAIL_USER
    ? nodemailer.createTransport({
        service: 'gmail',
        pool: true, // Use pooling for better connection management
        maxConnections: 5,
        maxMessages: 100,
        auth: {
          user: process.env.EMAIL_USER.trim(),
          pass: process.env.EMAIL_PASSWORD.trim()
        },
        tls: {
          rejectUnauthorized: false
        }
      })
    : null;

const customSmtpTransport =
  process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS
    ? nodemailer.createTransport({
        host: process.env.SMTP_HOST.trim(),
        port: Number(process.env.SMTP_PORT || 587),
        secure: process.env.SMTP_SECURE === 'true' || Number(process.env.SMTP_PORT) === 465,
        auth: {
          user: process.env.SMTP_USER.trim(),
          pass: process.env.SMTP_PASS.trim()
        }
      })
    : null;

// Who leads. `smtp` / `resend` / `gmail` pin a service; anything else keeps
// the original order (custom SMTP, then Resend, then Gmail).
const requestedTransport = (process.env.EMAIL_TRANSPORT || '').trim().toLowerCase();
const isResendSandbox = (process.env.EMAIL_FROM || 'onboarding@resend.dev').toLowerCase().includes('resend.dev');
const allowResend =
  requestedTransport === 'resend' ||
  (requestedTransport !== 'gmail' && requestedTransport !== 'smtp' && (!isResendSandbox || !gmailTransport));

const resendTransport = process.env.RESEND_API_KEY
  ? nodemailer.createTransport({
      host: 'smtp.resend.com',
      port: 465,
      secure: true,
      auth: {
        user: 'resend',
        pass: process.env.RESEND_API_KEY.trim()
      }
    })
  : null;

if (customSmtpTransport && requestedTransport !== 'resend' && requestedTransport !== 'gmail') {
  primaryTransport = customSmtpTransport;
  fallbackTransporter = gmailTransport;
  logTransportStatus('Custom SMTP', primaryTransport);
  if (gmailTransport) logTransportStatus('Gmail fallback', gmailTransport, true);
} else if (allowResend && resendTransport) {
  primaryTransport = resendTransport;
  fallbackTransporter = gmailTransport;
  logTransportStatus('Resend', primaryTransport);
  if (isResendSandbox) {
    console.warn('⚠️ EMAIL_FROM is using @resend.dev (sandbox). Verify your own domain or configure Gmail (EMAIL_USER/EMAIL_PASSWORD) so emails land in Inbox instead of Spam.');
  }
  if (gmailTransport) logTransportStatus('Gmail fallback', gmailTransport, true);
} else if (gmailTransport) {
  primaryTransport = gmailTransport;
  fallbackTransporter = resendTransport;
  logTransportStatus('Gmail', primaryTransport);
  if (resendTransport) logTransportStatus('Resend fallback', resendTransport, true);
} else {
  console.warn('⚠️ Neither SMTP_HOST, RESEND_API_KEY, nor EMAIL_USER/EMAIL_PASSWORD set. Email notifications will be disabled.');
}

const primaryIsGmail = Boolean(gmailTransport && primaryTransport === gmailTransport);

/**
 * Gmail rejects a From address that is not the authenticated account, so the
 * fallback rewrites it while keeping the sender's display name.
 */
const fallbackFrom = (from) => {
  const match = /^"?([^"<]+?)"?\s*<[^>]*>$/.exec(String(from || ''));
  const name = (match ? match[1] : '').trim() || 'DocLink';
  return `"${name.replace(/"/g, '')}" <${process.env.EMAIL_USER}>`;
};

/**
 * Plain-text mirror of an HTML body.
 *
 * Every DocLink mail was HTML-only. Messages with no text/plain alternative
 * score badly with spam filters, so deliverMail fills one in whenever a
 * caller has not supplied it — one place instead of fifteen mail templates.
 */
const htmlToText = (html) =>
  String(html || '')
    .replace(/<(style|script)[\s\S]*?<\/\1>/gi, '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|tr|h[1-6]|li|td|th)>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/[ \t\u00a0]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

const wrapHtmlDocument = (html) => {
  const s = String(html || '');
  if (/<!doctype|<html[\s>]/i.test(s)) return s;
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;padding:0;background-color:#f8fafc;">${s}</body></html>`;
};

/** Sends on the primary transport, retrying once on Gmail if that fails. */
const deliverMail = async (mailOptions) => {
  if (!primaryTransport) throw new Error('Email service not configured');

  const html = mailOptions.html ? wrapHtmlDocument(mailOptions.html) : undefined;
  const fromDomain = (senderAddress().split('@')[1] || '').toLowerCase();
  const replyDomain = (String(mailOptions.replyTo || '').split('@')[1] || '').replace(/>$/, '').toLowerCase();
  const replyTo =
    process.env.EMAIL_REPLY_TO ||
    (mailOptions.replyTo && replyDomain === fromDomain ? mailOptions.replyTo : senderAddress());

  const outgoing = {
    ...mailOptions,
    ...(html ? { html } : {}),
    ...(mailOptions.html && !mailOptions.text ? { text: htmlToText(mailOptions.html) } : {}),
    ...(replyTo ? { replyTo } : {}),
    headers: {
      'X-Entity-Ref-ID': crypto.randomUUID(),
      ...(mailOptions.headers || {})
    }
  };

  try {
    return await primaryTransport.sendMail(outgoing);
  } catch (error) {
    if (!fallbackTransporter) throw error;
    console.warn(`Primary email transport failed (${error.message}); retrying with Gmail.`);
    return await fallbackTransporter.sendMail({ ...outgoing, from: fallbackFrom(outgoing.from), replyTo: process.env.EMAIL_USER });
  }
};

// The rest of this module calls `transporter.sendMail(...)` as before; this
// object is what makes that go through the fallback above. Kept as an object
// (not the raw nodemailer transport) so `if (!transporter)` still means
// "nothing is configured".
transporter = primaryTransport ? { sendMail: deliverMail, verify: (cb) => primaryTransport.verify(cb) } : null;

/**
 * The From passed straight to `from` by most call sites.
 *
 * Gmail only accepts the authenticated account's own address, so when it leads
 * the display name has to travel with that address instead of with a domain we
 * do not own (Resend rejects an unverified domain outright).
 */
const getFromAddress = () => {
  if (primaryIsGmail) return `"DocLink" <${process.env.EMAIL_USER}>`;
  if (process.env.EMAIL_FROM) return process.env.EMAIL_FROM;
  if (process.env.RESEND_API_KEY) return 'onboarding@resend.dev';
  return process.env.EMAIL_USER;
};

/**
 * The bare address behind getFromAddress, for the call sites that build their
 * own `Some Name <...>` wrapper — nesting a full address inside the angle
 * brackets produces an unparseable From.
 */
const senderAddress = () => {
  const from = String(getFromAddress() || '');
  const angle = /<([^>]+)>/.exec(from);
  return angle ? angle[1] : from;
};
// Send approval email to doctor
export const sendApprovalEmail = async (doctorEmail, doctorName) => {
  if (!transporter) {
    console.warn('Email service not configured. Skipping approval email.');
    return { success: false, error: 'Email service not configured' };
  }
  try {
    const mailOptions = {
      from: getFromAddress(),
      to: doctorEmail,
      replyTo: 'contact@doclink.life',
      subject: 'Doctor Registration Approved - DocLink',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #38b6ff;">Congratulations, ${doctorName}!</h2>
          <p>Your doctor registration has been <strong style="color: #7ed957;">approved</strong> by the admin.</p>
          <p>You can now login to your account and start accepting appointments.</p>
          <p style="margin-top: 30px;">
            <a href="${process.env.FRONTEND_URL || 'https://doclink.life'}/doctor/login" 
               style="background-color: #38b6ff; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; display: inline-block;">
              Login Now
            </a>
          </p>
          <p style="margin-top: 20px; color: #666; font-size: 14px;">
            If you have any questions, please contact our support team at <a href="mailto:contact@doclink.life">contact@doclink.life</a>.
          </p>
        </div>
      `
    };
    const info = await transporter.sendMail(mailOptions);
    console.log('Approval email sent:', info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('Error sending approval email:', error);
    return { success: false, error: error.message };
  }
};

// Send rejection email to doctor
export const sendRejectionEmail = async (doctorEmail, doctorName, rejectionReason) => {
  if (!transporter) {
    console.warn('Email service not configured. Skipping rejection email.');
    return { success: false, error: 'Email service not configured' };
  }
  try {
    const mailOptions = {
      from: getFromAddress(),
      to: doctorEmail,
      replyTo: 'contact@doclink.life',
      subject: 'Doctor Registration Status - DocLink',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #dc2626;">Registration Update</h2>
          <p>Dear ${doctorName},</p>
          <p>We regret to inform you that your doctor registration has been <strong style="color: #dc2626;">rejected</strong>.</p>
          ${rejectionReason ? `<p><strong>Reason:</strong> ${rejectionReason}</p>` : ''}
          <p>If you believe this is an error or would like to resubmit your application, please contact our support team at <a href="mailto:contact@doclink.life">contact@doclink.life</a>.</p>
          <p style="margin-top: 30px; color: #666; font-size: 14px;">
            Thank you for your interest in DocLink.
          </p>
        </div>
      `
    };

    const info = await transporter.sendMail(mailOptions);
    console.log('Rejection email sent:', info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('Error sending rejection email:', error);
    return { success: false, error: error.message };
  }
};

// Send appointment confirmation email to patient
export const sendAppointmentConfirmationEmail = async (patientEmail, patientName, doctorName, doctorExperience, doctorSpecialization, appointmentDate, appointmentTime) => {
  if (!transporter) {
    console.warn('Email service not configured. Skipping confirmation email.');
    return { success: false, error: 'Email service not configured' };
  }

  try {
    const validDate = appointmentDate ? new Date(appointmentDate) : null;
    const isDateValid = validDate && !isNaN(validDate.getTime());
    const formattedDate = isDateValid ? validDate.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    }) : 'Pending Verification';

    const mailOptions = {
      from: getFromAddress(),
      to: patientEmail,
      replyTo: 'contact@doclink.life',
      subject: 'Appointment Confirmed - DocLink',
      html: `
        <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;">
          <div style="background-color: #38b6ff; padding: 30px; text-align: center;">
            <h1 style="color: white; margin: 0; font-size: 24px;">Appointment Confirmed!</h1>
          </div>
          <div style="padding: 30px; background-color: #ffffff;">
            <p style="font-size: 16px; color: #475569;">Hello <strong>${patientName}</strong>,</p>
            <p style="font-size: 16px; color: #475569; line-height: 1.6;">
              Great news! Your appointment with <strong>Dr. ${doctorName}</strong> has been confirmed. Below are your appointment and doctor details:
            </p>

            <div style="background-color: #f8fafc; border-radius: 8px; padding: 20px; margin: 25px 0;">
              <h3 style="color: #38b6ff; margin-top: 0; margin-bottom: 15px; border-bottom: 1px solid #e2e8f0; padding-bottom: 10px;">Doctor Information</h3>
              <p style="margin: 5px 0; color: #1e293b;"><strong>Doctor:</strong> Dr. ${doctorName}</p>
              <p style="margin: 5px 0; color: #1e293b;"><strong>Specialization:</strong> ${doctorSpecialization}</p>
              <p style="margin: 5px 0; color: #1e293b;"><strong>Experience:</strong> ${doctorExperience} Years</p>
            </div>

            <div style="background-color: #f0f9ff; border-radius: 8px; padding: 20px; margin: 25px 0; border: 1px solid #bae6fd;">
              <h3 style="color: #0369a1; margin-top: 0; margin-bottom: 15px; border-bottom: 1px solid #bae6fd; padding-bottom: 10px;">Appointment Details</h3>
              <p style="margin: 5px 0; color: #0c4a6e;"><strong>Date:</strong> ${formattedDate}</p>
              <p style="margin: 5px 0; color: #0c4a6e;"><strong>Time:</strong> ${appointmentTime}</p>
            </div>

            <p style="font-size: 14px; color: #64748b; font-style: italic; margin-top: 25px;">
              Please make sure to arrive at least 15 minutes before your scheduled time. If you need to cancel or reschedule, please do so through your patient dashboard.
            </p>
          </div>
          <div style="background-color: #f8fafc; padding: 20px; text-align: center; border-top: 1px solid #e2e8f0;">
            <p style="margin: 0; font-size: 12px; color: #94a3b8;">
              &copy; ${new Date().getFullYear()} DocLink Medical Services. All rights reserved.
            </p>
          </div>
        </div>
      `
    };

    const info = await transporter.sendMail(mailOptions);
    console.log('Appointment confirmation email sent:', info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('Error sending appointment confirmation email:', error);
    return { success: false, error: error.message };
  }
};

// Send appointment cancellation email
export const sendCancellationEmail = async (toEmail, toName, otherPartyName, appointmentDate, appointmentTime, cancelledBy, reason) => {
  if (!transporter) {
    console.warn('Email service not configured. Skipping cancellation email.');
    return { success: false, error: 'Email service not configured' };
  }

  try {
    const formattedDate = new Date(appointmentDate).toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });

    const mailOptions = {
      from: getFromAddress(),
      to: toEmail,
      replyTo: 'contact@doclink.life',
      subject: 'Appointment Cancelled - DocLink',
      html: `
        <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;">
          <div style="background-color: #ef4444; padding: 30px; text-align: center;">
            <h1 style="color: white; margin: 0; font-size: 24px;">Appointment Cancelled</h1>
          </div>
          <div style="padding: 30px; background-color: #ffffff;">
            <p style="font-size: 16px; color: #475569;">Hello <strong>${toName}</strong>,</p>
            <p style="font-size: 16px; color: #475569; line-height: 1.6;">
              We are reaching out to inform you that your appointment with <strong>${otherPartyName}</strong> has been <strong>cancelled</strong> by the ${cancelledBy}.
            </p>

            <div style="background-color: #fef2f2; border-radius: 8px; padding: 20px; margin: 25px 0; border: 1px solid #fee2e2;">
              <h3 style="color: #991b1b; margin-top: 0; margin-bottom: 15px; border-bottom: 1px solid #fee2e2; padding-bottom: 10px;">Cancellation Details</h3>
              <p style="margin: 5px 0; color: #7f1d1d;"><strong>Date:</strong> ${formattedDate}</p>
              <p style="margin: 5px 0; color: #7f1d1d;"><strong>Time:</strong> ${appointmentTime}</p>
              <p style="margin: 15px 0 5px 0; color: #7f1d1d;"><strong>Reason:</strong> ${reason || 'Not provided'}</p>
            </div>

            <p style="font-size: 14px; color: #64748b; margin-top: 25px;">
              If you have any questions or would like to book a new appointment, please visit your dashboard.
            </p>
          </div>
          <div style="background-color: #f8fafc; padding: 20px; text-align: center; border-top: 1px solid #e2e8f0;">
            <p style="margin: 0; font-size: 12px; color: #94a3b8;">
              &copy; ${new Date().getFullYear()} DocLink Medical Services. All rights reserved.
            </p>
          </div>
        </div>
      `
    };

    const info = await transporter.sendMail(mailOptions);
    console.log('Cancellation email sent:', info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('Error sending cancellation email:', error);
    return { success: false, error: error.message };
  }
};

// Send appointment request notification to patient
export const sendAppointmentRequestEmail = async (patientEmail, patientName, doctorName, appointmentDate, appointmentTime) => {
  if (!transporter) {
    console.warn('Email service not configured. Skipping request email.');
    return { success: false, error: 'Email service not configured' };
  }

  try {
    const formattedDate = appointmentDate ? new Date(appointmentDate).toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    }) : 'Pending Verification';

    const mailOptions = {
      from: getFromAddress(),
      to: patientEmail,
      replyTo: 'contact@doclink.life',
      subject: 'Appointment Request Submitted - DocLink',
      html: `
        <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;">
          <div style="background-color: #38b6ff; padding: 30px; text-align: center;">
            <h1 style="color: white; margin: 0; font-size: 24px;">Request Received Successfully!</h1>
          </div>
          <div style="padding: 30px; background-color: #ffffff;">
            <p style="font-size: 16px; color: #475569;">Hello <strong>${patientName}</strong>,</p>
            <p style="font-size: 16px; color: #475569; line-height: 1.6;">
              Your appointment request for <strong>Dr. ${doctorName}</strong> has been successfully received. The doctor will review your request and confirm your session shortly.
            </p>

            <div style="background-color: #f8fafc; border-radius: 8px; padding: 20px; margin: 25px 0;">
              <h3 style="color: #38b6ff; margin-top: 0; margin-bottom: 15px; border-bottom: 1px solid #e2e8f0; padding-bottom: 10px;">Request Summary</h3>
              <p style="margin: 5px 0; color: #1e293b;"><strong>Doctor:</strong> Dr. ${doctorName}</p>
              <p style="margin: 5px 0; color: #1e293b;"><strong>Requested Date:</strong> ${formattedDate}</p>
              <p style="margin: 5px 0; color: #1e293b;"><strong>Requested Time:</strong> ${appointmentTime || 'To be confirmed'}</p>
            </div>

            <p style="font-size: 14px; color: #64748b; margin-top: 25px;">
              You will receive a confirmation email once the doctor approves this request. You can also view the status of this request in your "My Appointments" section.
            </p>
          </div>
          <div style="background-color: #f8fafc; padding: 20px; text-align: center; border-top: 1px solid #e2e8f0;">
            <p style="margin: 0; font-size: 12px; color: #94a3b8;">
              &copy; ${new Date().getFullYear()} DocLink Medical Services. All rights reserved.
            </p>
          </div>
        </div>
      `
    };

    const info = await transporter.sendMail(mailOptions);
    console.log('Appointment request email sent:', info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('Error sending appointment request email:', error);
    return { success: false, error: error.message };
  }
};

// Send appointment reminder email (24h before)
export const sendAppointmentReminderEmail = async (patientEmail, patientName, doctorName, appointmentDate, appointmentTime) => {
  if (!transporter) {
    console.warn('Email service not configured. Skipping reminder email.');
    return { success: false, error: 'Email service not configured' };
  }

  try {
    const formattedDate = new Date(appointmentDate).toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });

    const mailOptions = {
      from: getFromAddress(),
      to: patientEmail,
      replyTo: 'contact@doclink.life',
      subject: 'Reminder: Upcoming Appointment Tomorrow - DocLink',
      html: `
        <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;">
          <div style="background-color: #38b6ff; padding: 30px; text-align: center;">
            <h1 style="color: white; margin: 0; font-size: 24px;">Appointment Reminder</h1>
          </div>
          <div style="padding: 30px; background-color: #ffffff;">
            <p style="font-size: 16px; color: #475569;">Hello <strong>${patientName}</strong>,</p>
            <p style="font-size: 16px; color: #475569; line-height: 1.6;">
              This is a friendly reminder that you have an appointment scheduled for tomorrow with <strong>Dr. ${doctorName}</strong>.
            </p>

            <div style="background-color: #f0f9ff; border-radius: 8px; padding: 20px; margin: 25px 0; border: 1px solid #bae6fd;">
              <h3 style="color: #0369a1; margin-top: 0; margin-bottom: 15px; border-bottom: 1px solid #bae6fd; padding-bottom: 10px;">Appointment Details</h3>
              <p style="margin: 5px 0; color: #0c4a6e;"><strong>Date:</strong> ${formattedDate}</p>
              <p style="margin: 5px 0; color: #0c4a6e;"><strong>Time:</strong> ${appointmentTime}</p>
            </div>

            <p style="font-size: 14px; color: #64748b; margin-top: 25px;">
              Please ensure you are available at the scheduled time. If you need to reschedule, please visit your dashboard as soon as possible.
            </p>
          </div>
          <div style="background-color: #f8fafc; padding: 20px; text-align: center; border-top: 1px solid #e2e8f0;">
            <p style="margin: 0; font-size: 12px; color: #94a3b8;">
              &copy; ${new Date().getFullYear()} DocLink Medical Services. All rights reserved.
            </p>
          </div>
        </div>
      `
    };

    const info = await transporter.sendMail(mailOptions);
    console.log('Reminder email sent:', info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('Error sending reminder email:', error);
    return { success: false, error: error.message };
  }
};

// Send OTP email
export const sendOTPEmail = async (email, name, otp) => {
  if (!transporter) {
    console.warn('Email service not configured. Skipping OTP email.');
    return { success: false, error: 'Email service not configured' };
  }
  try {
    const html = primaryIsGmail
      ? `<div style="font-family: Arial, sans-serif; font-size: 15px; color: #1e293b; line-height: 1.6;">
           <p>Hi ${escapeHtml(name)},</p>
           <p>Your DocLink verification code is: <strong style="font-size: 18px; letter-spacing: 2px;">${otp}</strong></p>
           <p>This code expires in 10 minutes.</p>
           <p style="color: #64748b; font-size: 13px;">— DocLink</p>
         </div>`
      : `
        <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;">
          <div style="background-color: #38b6ff; padding: 30px; text-align: center;">
            <h1 style="color: white; margin: 0; font-size: 24px;">DocLink</h1>
          </div>
          <div style="padding: 40px 30px; background-color: #ffffff; text-align: center;">
            <p style="font-size: 16px; color: #475569; margin-bottom: 25px;">Hello <strong>${escapeHtml(name)}</strong>,</p>
            <p style="font-size: 16px; color: #475569; line-height: 1.6; margin-bottom: 30px;">
              Here is the 6-digit code to verify your identity:
            </p>
            <div style="background-color: #f8fafc; border: 2px dashed #cbd5e1; border-radius: 12px; padding: 20px; display: inline-block; margin-bottom: 30px;">
              <span style="font-size: 32px; font-weight: 800; letter-spacing: 10px; color: #1e293b; font-family: monospace;">${otp}</span>
            </div>
            <p style="font-size: 14px; color: #64748b; margin-top: 10px;">
              This code will expire in 10 minutes.
            </p>
            <p style="font-size: 14px; color: #ef4444; font-weight: 600; margin-top: 25px;">
              If you did not request this code, please secure your account immediately.
            </p>
          </div>
          <div style="background-color: #f8fafc; padding: 20px; text-align: center; border-top: 1px solid #e2e8f0;">
            <p style="margin: 0; font-size: 12px; color: #94a3b8;">
              &copy; ${new Date().getFullYear()} DocLink Medical Services. All rights reserved.
            </p>
          </div>
        </div>
      `;

    const mailOptions = {
      from: getFromAddress(),
      to: email,
      // No reply-to: a Reply-To on a domain we do not authenticate alongside
      // the From domain is a phishing signal to spam filters, and a 6-digit
      // code mail is not something anyone replies to.
      subject: 'Your DocLink verification code',
      html
    };
    const info = await transporter.sendMail(mailOptions);
    console.log('OTP email sent to', email, ':', info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('Error sending OTP email:', error);
    return { success: false, error: error.message };
  }
};

// Send Welcome email to patient
export const sendPatientWelcomeEmail = async (patientEmail, patientName) => {
  if (!transporter) return { success: false, error: 'Email service not configured' };
  try {
    const mailOptions = {
      from: getFromAddress(),
      to: patientEmail,
      subject: 'Welcome to DocLink! - Account Created',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #eee; padding: 20px; border-radius: 10px;">
          <h2 style="color: #38b6ff;">Welcome, ${patientName}!</h2>
          <p>Your patient account on <strong>DocLink</strong> has been successfully created.</p>
          <p>You can now book appointments with our top doctors, manage your medical records, and more.</p>
          <div style="margin-top: 30px; text-align: center;">
            <a href="${process.env.FRONTEND_URL || 'https://doclink.life'}/login" 
               style="background-color: #38b6ff; color: white; padding: 12px 30px; text-decoration: none; border-radius: 25px; font-weight: bold;">
              Sign In to Your Dashboard
            </a>
          </div>
          <p style="margin-top: 40px; color: #777; font-size: 12px; border-top: 1px solid #eee; padding-top: 20px;">
            If you did not sign up for this account, please ignore this email.
          </p>
        </div>
      `
    };
    await transporter.sendMail(mailOptions);
    return { success: true };
  } catch (error) {
    console.error('Error sending patient welcome email:', error);
    return { success: false, error: error.message };
  }
};

// Send patient credentials email
export const sendPatientCredentialsEmail = async (patientEmail, patientName, clinicName, doctorName, tempPassword) => {
  if (!transporter) {
    console.warn('Email service not configured. Skipping credentials email.');
    return { success: false, error: 'Email service not configured' };
  }
  try {
    const mailOptions = {
      from: getFromAddress(),
      to: patientEmail,
      subject: `Welcome to DocLink! - Account Created at ${clinicName}`,
      html: `
        <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; background-color: #ffffff;">
          <div style="background-color: #38b6ff; padding: 30px; text-align: center;">
            <h1 style="color: white; margin: 0; font-size: 24px;">Welcome to DocLink!</h1>
            <p style="color: white; margin: 5px 0 0 0; font-size: 14px;">Your digital health partner</p>
          </div>
          <div style="padding: 30px; color: #475569;">
            <p style="font-size: 16px; margin-top: 0;">Dear <strong>${patientName}</strong>,</p>
            <p style="font-size: 15px; line-height: 1.6;">
              Your patient account has been successfully created by the staff at <strong>${clinicName}</strong> (Dr. ${doctorName}).
            </p>
            <p style="font-size: 15px; line-height: 1.6;">
              You can now log in to the patient portal to view your upcoming appointments, medical history, prescriptions, and more.
            </p>
            
            <div style="background-color: #f8fafc; border-radius: 8px; padding: 20px; margin: 25px 0; border: 1px solid #e2e8f0;">
              <h3 style="color: #38b6ff; margin-top: 0; margin-bottom: 15px; border-bottom: 1px solid #e2e8f0; padding-bottom: 10px;">Your Login Credentials</h3>
              <p style="margin: 5px 0; color: #1e293b;"><strong>Login URL:</strong> <a href="${process.env.FRONTEND_URL || 'https://doclink.life'}/patient/login" style="color: #38b6ff; text-decoration: none;">${process.env.FRONTEND_URL || 'https://doclink.life'}/patient/login</a></p>
              <p style="margin: 5px 0; color: #1e293b;"><strong>Username/Email:</strong> ${patientEmail}</p>
              <p style="margin: 5px 0; color: #1e293b;"><strong>Temporary Password:</strong> <code style="background-color: #cbd5e1; padding: 2px 6px; border-radius: 4px; font-weight: bold; font-family: monospace;">${tempPassword}</code></p>
            </div>

            <p style="font-size: 14px; color: #ef4444; font-weight: bold;">
              * Note: You will be prompted to change your temporary password upon your first login.
            </p>

            <div style="text-align: center; margin-top: 30px;">
              <a href="${process.env.FRONTEND_URL || 'https://doclink.life'}/patient/login" 
                 style="background-color: #38b6ff; color: white; padding: 12px 24px; text-decoration: none; border-radius: 8px; display: inline-block; font-weight: 600;">
                Log In to Your Account
              </a>
            </div>
          </div>
          <div style="background-color: #f8fafc; padding: 20px; text-align: center; border-top: 1px solid #e2e8f0;">
            <p style="margin: 0; font-size: 12px; color: #94a3b8;">
              &copy; ${new Date().getFullYear()} DocLink Medical Services. All rights reserved.
            </p>
          </div>
        </div>
      `
    };
    const info = await transporter.sendMail(mailOptions);
    console.log('Patient credentials email sent:', info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('Error sending patient credentials email:', error);
    return { success: false, error: error.message };
  }
};

// Send email update notification
export const sendEmailUpdateNotification = async (oldEmail, newEmail, name, role) => {
  if (!transporter) {
    console.warn('Email service not configured. Skipping email update notification.');
    return { success: false, error: 'Email service not configured' };
  }

  try {
    const mailOptions = {
      from: getFromAddress(),
      to: [oldEmail, newEmail], // Send to both old and new email
      replyTo: 'contact@doclink.life',
      subject: 'Account Email Updated - DocLink',
      html: `
        <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;">
          <div style="background-color: #38b6ff; padding: 30px; text-align: center;">
            <h1 style="color: white; margin: 0; font-size: 24px;">Email Updated Successfully</h1>
          </div>
          <div style="padding: 30px; background-color: #ffffff;">
            <p style="font-size: 16px; color: #475569;">Hello <strong>${name}</strong>,</p>
            <p style="font-size: 16px; color: #475569; line-height: 1.6;">
              This is to inform you that your account email address has been updated by an administrator.
            </p>
            
            <div style="background-color: #f8fafc; border-radius: 8px; padding: 20px; margin: 25px 0;">
              <p style="margin: 5px 0; color: #1e293b;"><strong>Role:</strong> ${role.charAt(0).toUpperCase() + role.slice(1)}</p>
              <p style="margin: 5px 0; color: #64748b;"><strong>Old Email:</strong> ${oldEmail}</p>
              <p style="margin: 5px 0; color: #1e293b;"><strong>New Email:</strong> ${newEmail}</p>
            </div>

            <p style="font-size: 16px; color: #475569; line-height: 1.6;">
              Please use your <strong>new email address</strong> to log in from now on. Your password remains unchanged.
            </p>

            <div style="text-align: center; margin-top: 30px;">
              <a href="${process.env.FRONTEND_URL || 'https://doclink.life'}/login" 
                 style="background-color: #38b6ff; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; display: inline-block; font-weight: 600;">
                Login to Your Account
              </a>
            </div>

            <p style="font-size: 14px; color: #ef4444; font-weight: 600; margin-top: 25px;">
              If you did not authorize this change or have any concerns, please contact our support team immediately at <a href="mailto:contact@doclink.life">contact@doclink.life</a>.
            </p>
          </div>
          <div style="background-color: #f8fafc; padding: 20px; text-align: center; border-top: 1px solid #e2e8f0;">
            <p style="margin: 0; font-size: 12px; color: #94a3b8;">
              &copy; ${new Date().getFullYear()} DocLink Medical Services. All rights reserved.
            </p>
          </div>
        </div>
      `
    };

    const info = await transporter.sendMail(mailOptions);
    console.log('Email update notification sent:', info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('Error sending email update notification:', error);
    return { success: false, error: error.message };
  }
};

// Send Broadcast Email to any recipient(s) — used for announcements
export const sendBroadcastEmail = async (recipients, title, message, type = 'info') => {
  if (!transporter) return { success: false, error: 'Email service not configured' };

  // Custom colors for different broadcast types
  const typeColors = {
    urgent: '#ef4444', // Red
    warning: '#ff914d', // DocLink Orange
    info: '#38b6ff',    // DocLink Blue
    success: '#7ed957'  // DocLink Green
  };
  const accentColor = typeColors[type.toLowerCase()] || '#38b6ff';

  try {
    const mailOptions = {
      from: `DocLink Portal <${senderAddress()}>`,
      to: senderAddress(), // Send to self
      bcc: recipients, // Hide all recipients from each other (Privacy)
      replyTo: 'contact@doclink.life',
      subject: `[DocLink Broadcast] ${title}`,
      html: `
        <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; background-color: #ffffff;">
          <div style="background-color: ${accentColor}; padding: 30px; text-align: center;">
            <p style="text-transform: uppercase; letter-spacing: 2px; font-weight: 800; color: white; margin-bottom: 5px; font-size: 10px;">Official Broadcast</p>
            <h1 style="color: white; margin: 0; font-size: 24px; font-weight: 800;">${title}</h1>
          </div>
          <div style="padding: 40px 30px;">
            <p style="font-size: 16px; color: #475569; line-height: 1.8; white-space: pre-line;">
              ${message}
            </p>
            
            <div style="margin-top: 40px; text-align: center;">
              <a href="${process.env.FRONTEND_URL || 'https://doclink.life'}/doctor/login" 
                 style="background-color: ${accentColor}; color: white; padding: 14px 30px; text-decoration: none; border-radius: 25px; font-weight: bold; font-size: 14px; box-shadow: 0 4px 12px rgba(0,0,0,0.1);">
                View Details on Dashboard
              </a>
            </div>
          </div>
          <div style="background-color: #f8fafc; padding: 25px; text-align: center; border-top: 1px solid #e2e8f0;">
            <p style="margin: 0; font-size: 11px; color: #94a3b8; font-weight: 500;">
              This is a mandatory broadcast message sent to all DocLink professionals.
            </p>
            <p style="margin: 5px 0 0; font-size: 11px; color: #cbd5e1;">
              &copy; ${new Date().getFullYear()} DocLink Medical Portal. All rights reserved.
            </p>
          </div>
        </div>
      `
    };

    const info = await transporter.sendMail(mailOptions);
    console.log(`[BROADCAST EMAIL] Sent to ${Array.isArray(recipients) ? recipients.length : 1} recipients.`);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('Error sending broadcast email:', error);
    return { success: false, error: error.message };
  }
};

export const sendDoctorWelcomeEmail = async (doctorEmail, doctorName) => {
  if (!transporter) return { success: false, error: 'Email service not configured' };
  try {
    const mailOptions = {
      from: getFromAddress(),
      to: doctorEmail,
      subject: 'DocLink Registration Received - Pending Approval',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #eee; padding: 20px; border-radius: 10px;">
          <h2 style="color: #1e293b;">Hello Dr. ${doctorName},</h2>
          <p>Thank you for registering on <strong>DocLink</strong>. We have received your application.</p>
          <p>Your account is currently <strong style="color: #f59e0b;">pending admin approval</strong>. This process typically takes 24-48 hours while we verify your credentials.</p>
          <p>Once approved, you will receive a second email with login instructions.</p>
          <p style="margin-top: 40px; color: #777; font-size: 12px; border-top: 1px solid #eee; padding-top: 20px;">
            Thank you for choosing DocLink. Together, we can provide better medical access to everyone.
          </p>
        </div>
      `
    };
    await transporter.sendMail(mailOptions);
    return { success: true };
  } catch (error) {
    console.error('Error sending doctor welcome email:', error);
    return { success: false, error: error.message };
  }
};

// Send chat message notification email (doctor or patient)
export const sendChatNotificationEmail = async ({
  toEmail,
  toName,
  subject = 'New message - DocLink',
  preview = '',
  urgent = false,
  ctaUrl = '/doctor/chats'
}) => {
  if (!transporter) {
    console.warn('Email service not configured. Skipping chat notification email.');
    return { success: false, error: 'Email service not configured' };
  }
  if (!toEmail) return { success: false, error: 'No recipient email' };

  const accent = urgent ? '#dc2626' : '#38b6ff';
  const headline = urgent ? 'URGENT message' : 'New message';
  const baseUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
  const link = `${baseUrl}${ctaUrl}`;
  const snippet = (preview || '').slice(0, 240);

  try {
    const mailOptions = {
      from: `DocLink <${senderAddress()}>`,
      to: toEmail,
      replyTo: 'contact@doclink.life',
      subject,
      html: `
        <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; background-color: #ffffff;">
          <div style="background-color: ${accent}; padding: 30px; text-align: center;">
            <h1 style="color: white; margin: 0; font-size: 24px;">${headline}</h1>
          </div>
          <div style="padding: 30px; color: #475569;">
            <p style="font-size: 16px; margin-top: 0;">Hello <strong>${toName}</strong>,</p>
            <p style="font-size: 15px; line-height: 1.6;">
              You have a new message in your DocLink health chat.
              ${urgent ? '<strong style="color: #dc2626;">Please open it as soon as possible.</strong>' : ''}
            </p>
            ${snippet ? `
              <div style="background-color: #f8fafc; border-left: 4px solid ${accent}; border-radius: 8px; padding: 16px; margin: 24px 0; color: #334155; font-size: 14px; line-height: 1.6; white-space: pre-line;">
                ${snippet}
              </div>
            ` : ''}
            <div style="text-align: center; margin-top: 30px;">
              <a href="${link}" style="background-color: ${accent}; color: white; padding: 12px 28px; text-decoration: none; border-radius: 8px; display: inline-block; font-weight: 600;">
                Open Chat
              </a>
            </div>
            <p style="font-size: 13px; color: #94a3b8; margin-top: 28px;">
              For medical emergencies, always call 1122 immediately instead of waiting for a chat reply.
            </p>
          </div>
          <div style="background-color: #f8fafc; padding: 20px; text-align: center; border-top: 1px solid #e2e8f0;">
            <p style="margin: 0; font-size: 12px; color: #94a3b8;">
              &copy; ${new Date().getFullYear()} DocLink Medical Services. All rights reserved.
            </p>
          </div>
        </div>
      `
    };
    const info = await transporter.sendMail(mailOptions);
    console.log('Chat notification email sent to', toEmail, ':', info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('Error sending chat notification email:', error);
    return { success: false, error: error.message };
  }
};

const escapeHtml = (v = '') => String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/** 6-digit code for signing in on a new device. */
export const sendDeviceCodeEmail = async (email, name, code, deviceLabel) => {
  if (!transporter) {
    console.warn('Email service not configured. Cannot send device sign-in code.');
    return { success: false, error: 'Email service not configured' };
  }
  try {
    await transporter.sendMail({
      from: getFromAddress(),
      to: email,
      replyTo: 'contact@doclink.life',
      subject: `${code} is your DocLink sign-in code`,
      html: `
        <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;">
          <div style="background-color: #0f172a; padding: 28px; text-align: center;">
            <h1 style="color: white; margin: 0; font-size: 22px;">Sign-in from a new device</h1>
          </div>
          <div style="padding: 36px 30px; background-color: #ffffff; text-align: center;">
            <p style="font-size: 16px; color: #475569;">Hello <strong>${escapeHtml(name)}</strong>,</p>
            <p style="font-size: 15px; color: #475569; line-height: 1.6;">Someone entered your correct password on <strong>${escapeHtml(deviceLabel)}</strong>. To finish signing in, enter this code:</p>
            <div style="background-color: #f8fafc; border: 2px dashed #cbd5e1; border-radius: 12px; padding: 18px 26px; display: inline-block; margin: 16px 0 22px;">
              <span style="font-size: 32px; font-weight: 800; letter-spacing: 10px; color: #1e293b; font-family: monospace;">${code}</span>
            </div>
            <p style="font-size: 14px; color: #64748b;">The code expires in 10 minutes. DocLink staff will never ask you for it.</p>
            <p style="font-size: 14px; color: #ef4444; font-weight: 600; margin-top: 22px;">Not you? Do not share this code, and change your password now.</p>
          </div>
        </div>`
    });
    return { success: true };
  } catch (error) {
    console.error('Device code email error:', error.message);
    return { success: false, error: error.message };
  }
};

/** Alert after a new device finished signing in. */
export const sendNewDeviceAlertEmail = async (email, deviceLabel, ip, when) => {
  if (!transporter) return { success: false, error: 'Email service not configured' };
  try {
    const time = new Date(when).toLocaleString('en-PK', { timeZone: 'Asia/Karachi', dateStyle: 'medium', timeStyle: 'short' });
    await transporter.sendMail({
      from: getFromAddress(),
      to: email,
      replyTo: 'contact@doclink.life',
      subject: 'New sign-in to your DocLink account',
      html: `
        <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;">
          <div style="background-color: #0f172a; padding: 24px; text-align: center;">
            <h1 style="color: white; margin: 0; font-size: 20px;">New device signed in</h1>
          </div>
          <div style="padding: 30px; background-color: #ffffff; color: #475569; font-size: 15px; line-height: 1.6;">
            <p>Your DocLink account was just signed in on a new device:</p>
            <p><strong>Device:</strong> ${escapeHtml(deviceLabel)}<br/><strong>Time:</strong> ${escapeHtml(time)} (Pakistan time)<br/><strong>Network address:</strong> ${escapeHtml(ip || 'unknown')}</p>
            <p>If this was you, you don't need to do anything.</p>
            <p style="color: #ef4444; font-weight: 600;">If it wasn't you, change your password now and use "Sign out all other devices" in your profile.</p>
          </div>
        </div>`
    });
    return { success: true };
  } catch (error) {
    console.error('New device alert email error:', error.message);
    return { success: false, error: error.message };
  }
};

export default transporter;

