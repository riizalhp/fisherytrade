# Panduan Deploy FisheryTrade ke VPS (`fishery-vps`)

Arsitektur deploy mengikuti pola **Employr**:
1. **GitHub Actions (`ci.yml`)**: `prisma validate` → `typecheck` → DB schema check → `pnpm build` → `docker build` (`web` & `admin`).
2. **GitHub Actions (`deploy.yml`)**: Setelah `CI` di branch `main` hijau, image `web` dan `admin` di-build & push ke **GHCR**, lalu Actions SSH ke VPS untuk backup Postgres, migrasi, `docker compose pull`, recreate container, reload Caddy, dan smoke test `/api/health`.
3. **SeaweedFS** berjalan sebagai container di VPS untuk menyimpan foto produk, banner, dan bukti bayar secara persisten.

---

## 1. Persiapan Pertama Kali di VPS (`fishery-vps`)

Login ke VPS lalu siapkan folder aplikasi `/opt/fisherytrade`:

```bash
mkdir -p /opt/fisherytrade/deploy/vps
cd /opt/fisherytrade
```

Buat file `/opt/fisherytrade/.env` (lihat `.env.example`):

```env
# PostgreSQL (pastikan host = fisherytrade-postgres karena terhubung di fisherytrade_net)
DATABASE_URL=postgresql://postgres:PASSWORD_DB@fisherytrade-postgres:5432/fisherytrade

# Domain produksi untuk Caddy
WEB_DOMAIN=fisherytrade.com
ADMIN_DOMAIN=admin.fisherytrade.com

# Public URLs
NEXT_PUBLIC_SITE_URL=https://fisherytrade.com
NEXT_PUBLIC_WEB_URL=https://fisherytrade.com
NEXT_PUBLIC_ADMIN_URL=https://admin.fisherytrade.com
NEXT_PUBLIC_WHATSAPP_NUMBER=6282241114959

# Auth & Admin
ADMIN_USERNAME=admin
ADMIN_PASSWORD=GANTI_PASSWORD_KUAT
ADMIN_SESSION_SECRET=GANTI_MINIMAL_32_KARAKTER_ACAK
BETTER_AUTH_SECRET=GANTI_MINIMAL_32_KARAKTER_ACAK
BETTER_AUTH_URL=https://fisherytrade.com

# SeaweedFS (Otomatis di-override oleh docker-compose ke http://seaweedfs:8888)
SEAWEEDFS_FILER_URL=http://seaweedfs:8888
SEAWEEDFS_NAMESPACE=fisherytrade

# SMTP OTP
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_SECURE=true
SMTP_USER=
SMTP_PASS=
SMTP_FROM=
```

> **Catatan Database:** Cek nama user & nama database pada container `fisherytrade-postgres` di VPS dengan:
> `docker exec fisherytrade-postgres env | grep POSTGRES_`

---

## 2. GitHub Repository Secrets & Variables

Tambahkan di **GitHub Repo → Settings → Secrets and variables → Actions**:

### Secrets (Wajib untuk SSH Deploy)
| Name | Contoh / Keterangan |
|---|---|
| `VPS_HOST` | `177.202.249.27` |
| `VPS_USER` | `root` (atau user deploy yang masuk grup `docker`) |
| `VPS_SSH_KEY` | Private key SSH yang public key-nya sudah ada di `~/.ssh/authorized_keys` VPS |
| `VPS_KNOWN_HOSTS` | Output dari `ssh-keyscan -H 177.202.249.27` (opsional, disarankan untuk pinning) |
| `GHCR_READ_TOKEN` | GitHub PAT (`read:packages`) jika repo private agar VPS bisa `docker pull` dari GHCR |

### Variables (Opsional, jika domain/DB berbeda dari default)
| Name | Default |
|---|---|
| `VPS_APP_DIR` | `/opt/fisherytrade` |
| `DB_CONTAINER` | `fisherytrade-postgres` |
| `DB_USER` | `postgres` |
| `DB_NAME` | `fisherytrade` |
| `NEXT_PUBLIC_SITE_URL` | `https://fisherytrade.com` |
| `NEXT_PUBLIC_WEB_URL` | `https://fisherytrade.com` |
| `NEXT_PUBLIC_ADMIN_URL` | `https://admin.fisherytrade.com` |
| `NEXT_PUBLIC_WHATSAPP_NUMBER` | `6282241114959` |

---

## 3. Inisialisasi Baseline Migrasi Prisma (Disarankan Sebelum Auto-Migrate)

Saat ini `packages/db/prisma` belum memiliki folder `migrations/` (masih memakai `db push`). Agar `deploy.yml` bisa menjalankan `prisma migrate deploy` dengan aman di produksi:

1. Di lokal (dengan tunnel DB aktif atau DB dev), buat migrasi awal:
   ```bash
   mkdir -p packages/db/prisma/migrations/00000000000000_init
   pnpm --filter @fisherytrade/db exec prisma migrate diff \
     --from-empty \
     --to-schema-datamodel packages/db/prisma/schema.prisma \
     --script > packages/db/prisma/migrations/00000000000000_init/migration.sql
   ```
2. Tandai baseline di database produksi (`fishery-vps`) sebagai sudah diterapkan (sekali saja lewat tunnel `pnpm db:tunnel`):
   ```bash
   pnpm --filter @fisherytrade/db exec prisma migrate resolve --applied 00000000000000_init
   ```
3. Commit `packages/db/prisma/migrations/` ke GitHub. Setelah itu setiap deploy otomatis menjalankan `prisma migrate deploy`.

---

## 4. DNS Cloudflare / Domain

Arahkan **A record** kedua domain ke IP VPS (`177.202.249.27`):
- `fisherytrade.com` (atau domain storefront pilihanmu) → `177.202.249.27`
- `admin.fisherytrade.com` → `177.202.249.27`

Caddy akan otomatis menerbitkan sertifikat SSL Let's Encrypt begitu DNS mengarah ke VPS (jika pakai Cloudflare Proxy orange cloud, set SSL mode Cloudflare ke **Full (strict)**).
