import fs from 'node:fs';
import path from 'node:path';

export type MediaFolder = 'products' | 'banners' | 'proofs' | 'warehouses';

const ALLOWED_FOLDERS = new Set<MediaFolder>(['products', 'banners', 'proofs', 'warehouses']);

export function isSeaweedEnabled(): boolean {
  return Boolean(process.env.SEAWEEDFS_FILER_URL?.trim());
}

export function getSeaweedFilerUrl(): string {
  return (process.env.SEAWEEDFS_FILER_URL || 'http://127.0.0.1:8888').trim().replace(/\/+$/, '');
}

export function getSeaweedNamespace(): string {
  return (process.env.SEAWEEDFS_NAMESPACE || 'fisherytrade').trim().replace(/^\/+|\/+$/g, '');
}

export function sanitizeMediaSegments(segments: string[]): {
  folder: MediaFolder;
  relativePath: string;
  safeKey: string;
} | null {
  if (!Array.isArray(segments) || segments.length < 2) return null;

  const cleaned = segments.map((s) => s.trim()).filter(Boolean);
  if (cleaned.length < 2) return null;
  if (cleaned.some((s) => s === '.' || s === '..' || s.includes('\\') || s.includes('\0'))) {
    return null;
  }

  const folder = cleaned[0] as MediaFolder;
  if (!ALLOWED_FOLDERS.has(folder)) return null;

  const rest = cleaned.slice(1).join('/');
  return {
    folder,
    relativePath: rest,
    safeKey: `${folder}/${rest}`,
  };
}

export function getRepoRoot(): string {
  let curr = process.cwd();
  while (curr !== path.dirname(curr)) {
    if (fs.existsSync(path.join(curr, 'pnpm-workspace.yaml'))) {
      return curr;
    }
    curr = path.dirname(curr);
  }
  return process.cwd();
}

export async function uploadToSeaweed(params: {
  key: string;
  body: Buffer;
  contentType: string;
  filename: string;
}): Promise<void> {
  const filerUrl = getSeaweedFilerUrl();
  const namespace = getSeaweedNamespace();
  const cleanKey = params.key.replace(/^\/+/, '');
  const targetUrl = `${filerUrl}/${namespace}/${cleanKey}`;

  const formData = new FormData();
  const blob = new Blob([new Uint8Array(params.body)], {
    type: params.contentType || 'application/octet-stream',
  });
  formData.append('file', blob, params.filename);

  const res = await fetch(targetUrl, {
    method: 'POST',
    body: formData,
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    throw new Error(`SeaweedFS upload gagal (${res.status}): ${detail || res.statusText}`);
  }
}

export async function fetchFromSeaweed(key: string): Promise<Response> {
  const filerUrl = getSeaweedFilerUrl();
  const namespace = getSeaweedNamespace();
  const cleanKey = key.replace(/^\/+/, '');
  return fetch(`${filerUrl}/${namespace}/${cleanKey}`, {
    method: 'GET',
    cache: 'no-store',
  });
}

export async function deleteFromSeaweed(key: string): Promise<void> {
  if (!isSeaweedEnabled()) return;
  const filerUrl = getSeaweedFilerUrl();
  const namespace = getSeaweedNamespace();
  const cleanKey = key.replace(/^\/+/, '');
  await fetch(`${filerUrl}/${namespace}/${cleanKey}`, {
    method: 'DELETE',
  }).catch(() => undefined);
}

export async function readMediaResponse(
  segments: string[],
  options?: { isAuthorizedForProofs?: () => Promise<boolean> }
): Promise<Response> {
  const parsed = sanitizeMediaSegments(segments);
  if (!parsed) {
    return new Response('Invalid media path', { status: 400 });
  }

  if (parsed.folder === 'proofs') {
    const allowed = options?.isAuthorizedForProofs ? await options.isAuthorizedForProofs() : false;
    if (!allowed) {
      return new Response('Unauthorized', { status: 401 });
    }
  }

  const cacheControl =
    parsed.folder === 'proofs'
      ? 'private, no-store'
      : 'public, max-age=31536000, immutable';

  if (isSeaweedEnabled()) {
    const upstream = await fetchFromSeaweed(parsed.safeKey);
    if (upstream.ok && upstream.body) {
      const contentType =
        upstream.headers.get('content-type') || inferContentType(parsed.relativePath);
      return new Response(upstream.body, {
        status: 200,
        headers: {
          'Content-Type': contentType,
          'Cache-Control': cacheControl,
        },
      });
    }
  }

  const root = getRepoRoot();
  const candidates = [
    path.join(root, 'apps', 'web', 'public', 'images', parsed.safeKey),
    path.join(root, 'apps', 'admin', 'public', 'images', parsed.safeKey),
  ];

  for (const candidate of candidates) {
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
      const data = fs.readFileSync(candidate);
      return new Response(new Uint8Array(data), {
        status: 200,
        headers: {
          'Content-Type': inferContentType(candidate),
          'Cache-Control': cacheControl,
        },
      });
    }
  }

  return new Response('Not found', { status: 404 });
}

export async function saveMediaAsset(params: {
  folder: MediaFolder;
  filename: string;
  body: Buffer;
  contentType: string;
  /** Khusus hero default: simpan juga sebagai /images/banner-hero-16-9.webp di mode lokal. */
  localSubdirOverride?: string;
}): Promise<{ url: string; filename: string; storage: 'seaweedfs' | 'local' }> {
  const key = `${params.folder}/${params.filename}`;

  if (isSeaweedEnabled()) {
    await uploadToSeaweed({
      key,
      body: params.body,
      contentType: params.contentType,
      filename: params.filename,
    });
    return {
      url: `/api/media/${key}`,
      filename: params.filename,
      storage: 'seaweedfs',
    };
  }

  const root = getRepoRoot();
  const subdir = params.localSubdirOverride ?? params.folder;
  const webPath = subdir
    ? path.join(root, 'apps', 'web', 'public', 'images', subdir, params.filename)
    : path.join(root, 'apps', 'web', 'public', 'images', params.filename);
  const adminPath = subdir
    ? path.join(root, 'apps', 'admin', 'public', 'images', subdir, params.filename)
    : path.join(root, 'apps', 'admin', 'public', 'images', params.filename);

  fs.mkdirSync(path.dirname(webPath), { recursive: true });
  fs.writeFileSync(webPath, params.body);

  if (fs.existsSync(path.join(root, 'apps', 'admin'))) {
    fs.mkdirSync(path.dirname(adminPath), { recursive: true });
    fs.writeFileSync(adminPath, params.body);
  }

  const url = subdir ? `/images/${subdir}/${params.filename}` : `/images/${params.filename}`;
  return {
    url,
    filename: params.filename,
    storage: 'local',
  };
}

export function inferContentType(filename: string): string {
  const ext = path.extname(filename).toLowerCase();
  switch (ext) {
    case '.webp':
      return 'image/webp';
    case '.png':
      return 'image/png';
    case '.jpg':
    case '.jpeg':
      return 'image/jpeg';
    case '.avif':
      return 'image/avif';
    case '.pdf':
      return 'application/pdf';
    default:
      return 'application/octet-stream';
  }
}
