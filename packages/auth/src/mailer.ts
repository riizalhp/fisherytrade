import nodemailer from 'nodemailer';

export type OtpPurpose = 'sign-in' | 'email-verification' | 'forget-password' | 'change-email';

export interface SmtpConfig {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
  from: string;
}

/**
 * Konfigurasi SMTP untuk pengiriman OTP email (default: Gmail SMTP).
 */
export function getSmtpConfig(): SmtpConfig {
  const port = Number.parseInt(process.env.SMTP_PORT || '465', 10);
  const user = (process.env.SMTP_USER || '').trim();
  const pass = (process.env.SMTP_PASS || '').trim();

  return {
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: Number.isFinite(port) ? port : 465,
    secure: process.env.SMTP_SECURE
      ? process.env.SMTP_SECURE === 'true'
      : port === 465,
    user,
    pass,
    from: process.env.SMTP_FROM || `"FisheryTrade" <${user || 'no-reply@fisherytrade.com'}>`,
  };
}

let cachedTransporter: nodemailer.Transporter | null = null;
let cachedSignature = '';

function getTransporter(config: SmtpConfig): nodemailer.Transporter | null {
  if (!config.user || !config.pass) return null;

  const signature = `${config.host}:${config.port}:${config.user}:${config.pass}`;
  if (!cachedTransporter || cachedSignature !== signature) {
    cachedTransporter = nodemailer.createTransport({
      host: config.host,
      port: config.port,
      secure: config.secure,
      // Pengiriman OTP ditunggu oleh server action, jadi SMTP yang menggantung
      // tidak boleh menahan respons pengguna.
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 20_000,
      auth: { user: config.user, pass: config.pass },
      tls: { rejectUnauthorized: process.env.NODE_ENV === 'production' },
    });
    cachedSignature = signature;
  }

  return cachedTransporter;
}

function purposeCopy(purpose: OtpPurpose, name: string) {
  const greeting = name ? `Halo ${name},` : 'Halo,';
  switch (purpose) {
    case 'sign-in':
      return {
        subject: 'Kode masuk FisheryTrade Anda',
        intro: `${greeting}<br/><br/>Gunakan kode di bawah ini untuk masuk ke akun buyer FisheryTrade Anda.`,
      };
    case 'email-verification':
      return {
        subject: 'Verifikasi email akun FisheryTrade Anda',
        intro: `${greeting}<br/><br/>Terima kasih sudah mendaftar. Gunakan kode di bawah ini untuk memverifikasi email dan mengaktifkan akun buyer Anda.`,
      };
    case 'forget-password':
      return {
        subject: 'Kode atur ulang kata sandi FisheryTrade',
        intro: `${greeting}<br/><br/>Gunakan kode di bawah ini untuk mengatur ulang kata sandi akun buyer Anda.`,
      };
    default:
      return {
        subject: 'Kode verifikasi FisheryTrade',
        intro: `${greeting}<br/><br/>Gunakan kode di bawah ini untuk memverifikasi perubahan pada akun Anda.`,
      };
  }
}

export function buildOtpEmail(purpose: OtpPurpose, name: string, otp: string) {
  const { subject, intro } = purposeCopy(purpose, name);

  const html = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>${subject}</title>
</head>
<body style="margin:0;padding:0;background-color:#F1F5F6;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#102741;">
  <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#F1F5F6;padding:40px 16px;">
    <tr>
      <td align="center">
        <table width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:540px;background-color:#FFFFFF;border-radius:10px;border:1px solid #E2E8F0;overflow:hidden;">
          <tr>
            <td style="padding:28px 32px 22px 32px;text-align:center;border-bottom:4px solid #086C72;">
              <div style="font-size:20px;font-weight:800;letter-spacing:-0.3px;color:#102741;">FisheryTrade</div>
              <div style="margin-top:8px;font-size:11px;font-weight:700;letter-spacing:1.4px;text-transform:uppercase;color:#086C72;">B2B Seafood Export Portal</div>
            </td>
          </tr>
          <tr>
            <td style="padding:30px 34px;">
              <p style="margin:0 0 22px 0;font-size:14px;line-height:1.65;color:#4A606C;">${intro}</p>
              <div style="background-color:#DCF2EF;border:1px dashed #086C72;border-radius:10px;padding:20px;text-align:center;margin-bottom:22px;">
                <span style="font-family:'Courier New',Courier,monospace;font-size:34px;font-weight:800;letter-spacing:8px;color:#104E52;display:inline-block;padding-left:8px;">${otp}</span>
                <p style="margin:10px 0 0 0;font-size:12px;color:#104E52;font-weight:600;">Berlaku selama 5 menit</p>
              </div>
              <p style="margin:0 0 16px 0;font-size:13px;line-height:1.6;color:#64748B;">
                Demi keamanan akun Anda, jangan bagikan kode ini kepada siapa pun. Jika Anda tidak merasa melakukan permintaan ini, abaikan email ini.
              </p>
              <div style="margin-top:26px;padding-top:18px;border-top:1px solid #F1F5F6;font-size:12px;color:#94A3B8;text-align:center;">
                &copy; ${new Date().getFullYear()} FisheryTrade &bull; Indonesian frozen seafood, direct from the stock owner
              </div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const text = `Kode FisheryTrade Anda: ${otp}\n\nKode ini berlaku selama 5 menit. Jangan bagikan kode ini kepada siapa pun.`;

  return { subject, html, text };
}

export async function sendOtpEmail({
  to,
  name = '',
  otp,
  purpose,
}: {
  to: string;
  name?: string;
  otp: string;
  purpose: OtpPurpose;
}): Promise<{ success: boolean; simulated?: boolean; messageId?: string; error?: string }> {
  const config = getSmtpConfig();
  const transporter = getTransporter(config);
  const { subject, html, text } = buildOtpEmail(purpose, name, otp);

  if (!transporter) {
    // Tanpa kredensial SMTP, OTP hanya ditulis ke log server saat pengembangan
    // agar alur tetap bisa diuji tanpa mengirim email sungguhan.
    if (process.env.NODE_ENV === 'production') {
      return { success: false, error: 'SMTP belum dikonfigurasi (SMTP_USER/SMTP_PASS kosong).' };
    }

    console.log('\n======================================================');
    console.log(`[AUTH OTP] Tujuan   : ${to}`);
    console.log(`[AUTH OTP] Kode     : ${otp}`);
    console.log('[AUTH OTP] Berlaku  : 5 menit');
    console.log('======================================================\n');

    return { success: true, simulated: true };
  }

  try {
    const info = await transporter.sendMail({
      from: config.from,
      to,
      subject,
      html,
      text,
    });
    return { success: true, messageId: info.messageId };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Gagal mengirim email OTP.';
    console.error('[AUTH OTP] Gagal mengirim email:', message);
    return { success: false, error: message };
  }
}
