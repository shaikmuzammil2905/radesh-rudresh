import nodemailer from 'nodemailer';

function getSmtpConfig() {
  const host = process.env.SMTP_HOST || 'smtp.gmail.com';
  const port = parseInt(process.env.SMTP_PORT || '465', 10);
  const user = process.env.SMTP_USER || 'rudreshradhesh@gmail.com';
  const pass = (process.env.SMTP_PASS || '').replace(/\s+/g, '');
  const from = process.env.SMTP_FROM || `Radhesh & Rudresh <${user}>`;
  return { host, port, user, pass, from };
}

export function isSmtpConfigured(): boolean {
  const { user, pass } = getSmtpConfig();
  return Boolean(user && pass);
}

function createTransporter() {
  const { host, port, user, pass } = getSmtpConfig();
  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });
}

export async function sendOtpEmail(
  toEmail: string,
  otpCode: string,
  purpose: 'login' | 'signup' | 'verify' = 'verify'
): Promise<{ sent: boolean; error?: string }> {
  const { from, pass } = getSmtpConfig();
  if (!pass) {
    return { sent: false, error: 'SMTP_PASS is not configured on the server.' };
  }

  const label =
    purpose === 'signup'
      ? 'Account Registration'
      : purpose === 'login'
      ? 'Sign In Verification'
      : 'Email Verification';

  try {
    const transporter = createTransporter();
    await transporter.sendMail({
      from,
      to: toEmail,
      subject: `Your Radhesh & Rudresh OTP Code: ${otpCode}`,
      html: `
        <div style="font-family:Segoe UI,Arial,sans-serif;max-width:480px;margin:0 auto;padding:24px;border:1px solid #e2e8f0;border-radius:16px;background:#ffffff;">
          <h2 style="margin:0 0 8px;color:#0f172a;font-size:20px;">Radhesh &amp; Rudresh</h2>
          <p style="margin:0 0 16px;color:#64748b;font-size:13px;">${label} OTP</p>
          <p style="color:#334155;font-size:14px;line-height:1.5;">
            Use the one-time password below to verify your email address. This code expires in <strong>10 minutes</strong>.
          </p>
          <div style="margin:20px 0;padding:16px;text-align:center;background:#fdf2f8;border:1px solid #fbcfe8;border-radius:12px;">
            <span style="font-size:28px;font-weight:800;letter-spacing:6px;color:#db2777;">${otpCode}</span>
          </div>
          <p style="color:#94a3b8;font-size:12px;margin:0;">
            If you did not request this code, you can safely ignore this email.
          </p>
        </div>
      `,
    });
    return { sent: true };
  } catch (err: any) {
    console.error('SMTP sendOtpEmail error:', err?.message);
    return { sent: false, error: err?.message || 'Failed to send OTP email.' };
  }
}

export async function sendPasswordResetEmail(
  toEmail: string,
  resetUrl: string
): Promise<{ sent: boolean; error?: string }> {
  const { from, pass } = getSmtpConfig();
  if (!pass) {
    return { sent: false, error: 'SMTP_PASS is not configured on the server.' };
  }

  try {
    const transporter = createTransporter();
    await transporter.sendMail({
      from,
      to: toEmail,
      subject: 'Reset Your Radhesh & Rudresh Password',
      html: `
        <div style="font-family:Segoe UI,Arial,sans-serif;max-width:480px;margin:0 auto;padding:24px;border:1px solid #e2e8f0;border-radius:16px;background:#ffffff;">
          <h2 style="margin:0 0 8px;color:#0f172a;font-size:20px;">Password Reset Request</h2>
          <p style="color:#334155;font-size:14px;line-height:1.6;">
            We received a request to reset the password for your Radhesh &amp; Rudresh account (<strong>${toEmail}</strong>).
            Click the button below to set a new password. This link expires in <strong>15 minutes</strong>.
          </p>
          <div style="margin:24px 0;text-align:center;">
            <a href="${resetUrl}" style="display:inline-block;padding:12px 24px;background:#db2777;color:#ffffff;text-decoration:none;font-weight:700;border-radius:10px;font-size:14px;">
              Reset Password
            </a>
          </div>
          <p style="color:#64748b;font-size:12px;word-break:break-all;">
            Or copy this link: ${resetUrl}
          </p>
          <p style="color:#94a3b8;font-size:12px;margin-top:16px;">
            If you did not request a password reset, please ignore this email.
          </p>
        </div>
      `,
    });
    return { sent: true };
  } catch (err: any) {
    console.error('SMTP sendPasswordResetEmail error:', err?.message);
    return { sent: false, error: err?.message || 'Failed to send password reset email.' };
  }
}
