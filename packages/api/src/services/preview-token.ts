import crypto from 'node:crypto';

function getPreviewSecret(): string {
  return (
    process.env.PREVIEW_TOKEN_SECRET?.trim() ||
    process.env.ADMIN_SESSION_SECRET?.trim() ||
    process.env.BETTER_AUTH_SECRET?.trim() ||
    'fisherytrade-dev-preview-secret'
  );
}

/**
 * Membuat token HMAC berjangka pendek agar URL ?preview=draft hanya bisa dibuka dari admin.
 */
export function createPreviewToken(scope = 'landing-page', ttlSec = 900): string {
  const exp = Math.floor(Date.now() / 1000) + Math.max(60, ttlSec);
  const payload = `${scope}:${exp}`;
  const sig = crypto.createHmac('sha256', getPreviewSecret()).update(payload).digest('hex');
  return `${exp}.${sig}`;
}

export function verifyPreviewToken(token: string | undefined | null, scope = 'landing-page'): boolean {
  if (!token) return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;

  const [expStr, sig] = parts;
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || exp < Math.floor(Date.now() / 1000)) return false;

  const payload = `${scope}:${exp}`;
  const expectedSig = crypto.createHmac('sha256', getPreviewSecret()).update(payload).digest('hex');

  const sigBuf = Buffer.from(sig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expectedBuf.length) return false;

  return crypto.timingSafeEqual(sigBuf, expectedBuf);
}
