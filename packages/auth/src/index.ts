/// <reference path="./nodemailer.d.ts" />
import { betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { nextCookies } from 'better-auth/next-js';
import { emailOTP } from 'better-auth/plugins/email-otp';
import { prisma } from '@fisherytrade/db';
import { sendOtpEmail } from './mailer.js';

export const auth = betterAuth({
  database: prismaAdapter(prisma, {
    provider: 'postgresql',
  }),
  baseURL: process.env.BETTER_AUTH_URL || process.env.NEXT_PUBLIC_WEB_URL || 'http://localhost:4001',
  basePath: '/api/auth',
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    autoSignIn: false,
    sendResetPassword: async ({ user, url, token }) => {
      console.log(`[AUTH] Password reset requested for ${user.email}`);
      console.log(`[AUTH] Reset URL: ${url}`);
      console.log(`[AUTH] Reset Token: ${token}`);

      const resendApiKey = process.env.RESEND_API_KEY;
      if (resendApiKey) {
        try {
          await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${resendApiKey}`,
            },
            body: JSON.stringify({
              from: process.env.EMAIL_FROM || 'FisheryTrade <no-reply@fisherytrade.com>',
              to: user.email,
              subject: 'Atur Ulang Kata Sandi Akun FisheryTrade Anda / Reset Your Password',
              html: `
                <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 32px 20px; background-color: #ffffff;">
                  <div style="margin-bottom: 24px; text-align: center;">
                    <h2 style="color: #0f172a; margin: 0 0 8px; font-size: 24px;">FisheryTrade</h2>
                    <p style="color: #64748b; margin: 0; font-size: 14px;">B2B Seafood Export Portal</p>
                  </div>
                  <div style="border: 1px solid #e2e8f0; border-radius: 16px; padding: 32px; background-color: #f8fafc;">
                    <h3 style="color: #0f172a; margin: 0 0 16px; font-size: 18px; font-weight: 700;">Atur Ulang Kata Sandi</h3>
                    <p style="color: #475569; font-size: 14px; line-height: 1.6; margin: 0 0 24px;">
                      Halo <strong>${user.name || user.email}</strong>,<br/><br/>
                      Kami menerima permintaan untuk mengatur ulang kata sandi akun buyer Anda di FisheryTrade. Klik tautan di bawah ini untuk membuat kata sandi baru:
                    </p>
                    <div style="text-align: center; margin: 28px 0;">
                      <a href="${url}" style="background-color: #0284c7; color: #ffffff; padding: 12px 28px; text-decoration: none; border-radius: 10px; font-weight: 600; font-size: 15px; display: inline-block;">
                        Atur Ulang Kata Sandi
                      </a>
                    </div>
                    <p style="color: #64748b; font-size: 12px; line-height: 1.5; margin: 20px 0 0; border-top: 1px solid #e2e8f0; padding-top: 16px;">
                      Tautan ini hanya berlaku selama 1 jam. Jika Anda tidak merasa mengajukan permintaan ini, silakan abaikan email ini dengan aman.
                    </p>
                  </div>
                </div>
              `,
            }),
          });
        } catch (err) {
          console.error('[AUTH] Gagal mengirim email reset sandi via Resend:', err);
        }
      }
    },
  },
  user: {
    additionalFields: {
      // input: false mencegah pendaftar mengirim role atau companyId sendiri,
      // misalnya mendaftar langsung sebagai ADMIN.
      role: {
        type: 'string',
        defaultValue: 'BUYER',
        input: false,
      },
      companyId: {
        type: 'string',
        required: false,
        input: false,
      },
    },
  },
  emailVerification: {
    autoSignInAfterVerification: true,
  },
  plugins: [
    // OTP email untuk konfirmasi email saat pendaftaran akun buyer.
    // Pengiriman memakai SMTP yang sama dengan konfigurasi OTP Employr.
    emailOTP({
      otpLength: 6,
      expiresIn: 300,
      allowedAttempts: 3,
      // Jangan buat akun baru lewat jalur masuk OTP; pendaftaran tetap lewat /daftar.
      disableSignUp: true,
      storeOTP: 'hashed',
      sendVerificationOTP: async ({ email, otp, type }) => {
        const user = await prisma.user.findUnique({
          where: { email },
          select: { name: true },
        });
        const result = await sendOtpEmail({
          to: email,
          name: user?.name ?? '',
          otp,
          purpose: type,
        });
        if (!result.success) {
          throw new Error(result.error || 'Gagal mengirim kode verifikasi.');
        }
      },
    }),
    // Harus menjadi plugin terakhir: menulis cookie sesi saat auth.api dipanggil dari server action.
    nextCookies(),
  ],
});

export { toNextJsHandler } from 'better-auth/next-js';
export { APIError } from 'better-auth/api';

export type Session = typeof auth.$Infer.Session;
export type User = typeof auth.$Infer.Session.user;
