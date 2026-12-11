import nodemailer from "nodemailer";
import { env } from "@/src/lib/env";
import { formatDateTime } from "@/src/lib/format";

type ConfirmationEmailInput = {
  to: string;
  fullName: string;
  eventName: string;
  startAt: Date;
  endAt: Date;
  venueLabel: string;
  registrationCode: string;
  ticketCategory: string;
};

let transporter: ReturnType<typeof nodemailer.createTransport> | null = null;

function getTransporter() {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_PORT === 465,
      auth: {
        user: env.SMTP_USER,
        pass: env.SMTP_PASS,
      },
    });
  }
  return transporter;
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function buildConfirmationEmail(input: ConfirmationEmailInput) {
  const start = formatDateTime(input.startAt);
  const end = formatDateTime(input.endAt);
  const safe = {
    fullName: escapeHtml(input.fullName),
    eventName: escapeHtml(input.eventName),
    venueLabel: escapeHtml(input.venueLabel),
    registrationCode: escapeHtml(input.registrationCode),
    ticketCategory: escapeHtml(input.ticketCategory),
    start: escapeHtml(start),
    end: escapeHtml(end),
  };

  const subject = `Registration confirmed: ${input.eventName}`;
  const text = [
    `Hi ${input.fullName},`,
    "",
    `Your registration for ${input.eventName} is confirmed.`,
    `Registration ID: ${input.registrationCode}`,
    `Ticket: ${input.ticketCategory}`,
    `Date & time: ${start} to ${end} (IST)`,
    `Venue: ${input.venueLabel}`,
    "",
    "See you there.",
  ].join("\n");

  const html = `<!doctype html>
<html>
  <body style="margin:0;padding:0;background:#f6f7f8;font-family:Arial,sans-serif;color:#1f2937;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:24px 12px;">
      <tr><td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:620px;background:#ffffff;border:1px solid #e5e7eb;border-radius:14px;overflow:hidden;">
          <tr><td style="padding:28px 28px 10px;">
            <p style="margin:0 0 10px;font-size:12px;letter-spacing:0.12em;text-transform:uppercase;color:#0f766e;font-weight:700;">Registration confirmed</p>
            <h1 style="margin:0;font-size:28px;line-height:1.2;color:#111827;">${safe.eventName}</h1>
            <p style="margin:14px 0 0;font-size:15px;line-height:1.7;color:#4b5563;">Hi ${safe.fullName}, your seat is confirmed.</p>
          </td></tr>
          <tr><td style="padding:8px 28px 28px;">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #e5e7eb;border-radius:10px;">
              <tr><td style="padding:14px 16px;border-bottom:1px solid #eef0f2;font-size:13px;color:#6b7280;width:170px;">Registration ID</td><td style="padding:14px 16px;border-bottom:1px solid #eef0f2;font-size:15px;font-weight:700;color:#111827;">${safe.registrationCode}</td></tr>
              <tr><td style="padding:14px 16px;border-bottom:1px solid #eef0f2;font-size:13px;color:#6b7280;">Ticket</td><td style="padding:14px 16px;border-bottom:1px solid #eef0f2;font-size:14px;color:#111827;">${safe.ticketCategory}</td></tr>
              <tr><td style="padding:14px 16px;border-bottom:1px solid #eef0f2;font-size:13px;color:#6b7280;">Date &amp; time</td><td style="padding:14px 16px;border-bottom:1px solid #eef0f2;font-size:14px;color:#111827;">${safe.start} to ${safe.end} (IST)</td></tr>
              <tr><td style="padding:14px 16px;font-size:13px;color:#6b7280;">Venue</td><td style="padding:14px 16px;font-size:14px;color:#111827;">${safe.venueLabel}</td></tr>
            </table>
            <p style="margin:18px 0 0;font-size:13px;line-height:1.7;color:#6b7280;">Keep this registration ID for check-in.</p>
          </td></tr>
        </table>
      </td></tr>
    </table>
  </body>
</html>`;

  return { subject, text, html };
}

export async function sendRegistrationConfirmation(input: ConfirmationEmailInput) {
  const { subject, text, html } = buildConfirmationEmail(input);
  await getTransporter().sendMail({
    from: env.EMAIL_FROM,
    to: input.to,
    subject,
    text,
    html,
  });
}

export async function sendSignupOtpEmail(to: string, code: string) {
  const safeCode = escapeHtml(code);
  const subject = "Your Evently verification code";
  const text = [
    "Your Evently verification code is:",
    code,
    "",
    "This code expires in 10 minutes.",
    "If you did not request this, you can ignore this email.",
  ].join("\n");
  const html = `<!doctype html>
<html>
  <body style="margin:0;padding:0;background:#f6f7f8;font-family:Arial,sans-serif;color:#1f2937;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:24px 12px;">
      <tr><td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:1px solid #e5e7eb;border-radius:14px;overflow:hidden;">
          <tr><td style="padding:28px;">
            <p style="margin:0 0 10px;font-size:12px;letter-spacing:0.12em;text-transform:uppercase;color:#0f766e;font-weight:700;">Verify your email</p>
            <h1 style="margin:0;font-size:26px;line-height:1.2;color:#111827;">Evently verification code</h1>
            <p style="margin:14px 0 18px;font-size:15px;line-height:1.7;color:#4b5563;">Use this code to finish creating your organization account.</p>
            <div style="display:inline-block;padding:14px 18px;border-radius:10px;background:#f3f4f6;border:1px solid #e5e7eb;font-size:28px;font-weight:700;letter-spacing:0.18em;color:#111827;">${safeCode}</div>
            <p style="margin:18px 0 0;font-size:13px;line-height:1.7;color:#6b7280;">This code expires in 10 minutes. If you did not request this, you can ignore this email.</p>
          </td></tr>
        </table>
      </td></tr>
    </table>
  </body>
</html>`;
  await getTransporter().sendMail({ from: env.EMAIL_FROM, to, subject, text, html });
}
