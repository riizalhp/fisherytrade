import os
import sys
import json
import argparse
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageEnhance, ImageChops

def get_repo_root():
    curr = os.path.dirname(os.path.abspath(__file__))
    while curr != os.path.dirname(curr):
        if os.path.exists(os.path.join(curr, 'pnpm-workspace.yaml')):
            return curr
        curr = os.path.dirname(curr)
    return os.getcwd()

def resolve_path(repo_root, rel_or_abs):
    if not rel_or_abs:
        return None
    if os.path.isabs(rel_or_abs):
        return rel_or_abs
    # Check if starts with leading slash
    cleaned = rel_or_abs.lstrip("/\\")
    # Try direct relative to repo root
    p1 = os.path.join(repo_root, cleaned)
    if os.path.exists(p1):
        return p1
    # Try inside apps/web/public
    p2 = os.path.join(repo_root, "apps", "web", "public", cleaned)
    if os.path.exists(p2):
        return p2
    # Try inside apps/admin/public
    p3 = os.path.join(repo_root, "apps", "admin", "public", cleaned)
    if os.path.exists(p3):
        return p3
    return p1

def remove_light_background(img):
    img = img.convert("RGBA")
    r, g, b, a = img.split()
    gray = img.convert("L")
    # Lookup table for smooth alpha falloff on bright/white background
    lut = [int(max(0.0, min(1.0, (245.0 - br) / 30.0)) * 255) for br in range(256)]
    mask = gray.point(lut)
    new_a = ImageChops.darker(a, mask)
    img.putalpha(new_a)
    return img

def generate_banner(config):
    repo_root = get_repo_root()

    badge_text = config.get("badgeText", "PLATFORM EKSPOR RESMI INDONESIA")
    title_line1 = config.get("titleLine1", "EKSPOR PRODUK PERIKANAN")
    title_line2 = config.get("titleLine2", "INDONESIA KE SELURUH DUNIA")
    sub_line1 = config.get("subtitleLine1", "Direct Supply Cold Storage · Sertifikasi HACCP & Ekspor Resmi")
    sub_line2 = config.get("subtitleLine2", "Jaminan Rantai Dingin Terintegrasi (-20°C) Siap Muat ke Pasar Global")
    btn_p = config.get("btnPrimary", "EKSPOR SEKARANG →")
    btn_s = config.get("btnSecondary", "STOK DINGIN READY")
    meta_text = config.get("metaText", "Stok Aktif: 48.500+ kg Tersedia di 4 Fasilitas Cold Storage Berizin")

    bg_input = config.get("bgPath", "apps/web/public/images/hero-processing-room.webp")
    fish_input = config.get("fishPath", "apps/web/public/images/products/02-cakalang-utuh-beku.webp")
    output_filename = config.get("outputFilename", "banner-hero-16-9.webp")

    # 16:9 Banner Dimensions: 1600 x 900
    W, H = 1600, 900

    # Base oceanic background
    base = Image.new("RGBA", (W, H), (6, 20, 38, 255))
    draw = ImageDraw.Draw(base)

    # Rich gradient from dark navy (#030e1c) to deep ocean blue (#092b4d)
    for x in range(W):
        ratio = x / W
        r = int(3 * (1 - ratio) + 9 * ratio)
        g = int(14 * (1 - ratio) + 43 * ratio)
        b = int(28 * (1 - ratio) + 77 * ratio)
        draw.line([(x, 0), (x, H)], fill=(r, g, b, 255))

    # Background texture
    proc_path = resolve_path(repo_root, bg_input)
    if proc_path and os.path.exists(proc_path):
        try:
            proc = Image.open(proc_path).convert("RGBA")
            proc = proc.resize((W, H), Image.Resampling.LANCZOS)
            alpha = proc.split()[3]
            alpha = ImageEnhance.Brightness(alpha).enhance(0.15)
            proc.putalpha(alpha)
            base = Image.alpha_composite(base, proc)
        except Exception as e:
            sys.stderr.write(f"Warning: Failed to process background: {e}\n")

    # Process fish / product foreground image
    tuna_path = resolve_path(repo_root, fish_input)
    if tuna_path and os.path.exists(tuna_path):
        try:
            fish_raw = Image.open(tuna_path)
            fish_clean = remove_light_background(fish_raw)

            # Resize fish cleanly
            fw = 800
            fh = int(fw * (fish_clean.height / max(fish_clean.width, 1)))
            fish_resized = fish_clean.resize((fw, fh), Image.Resampling.LANCZOS)

            # Position fish comfortably on the right side
            fx = W - fw + 70
            fy = (H - fh) // 2 + 25

            # Soft radial glow behind fish
            glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
            glow_draw = ImageDraw.Draw(glow)
            gcx, gcy = fx + fw // 2 - 30, fy + fh // 2
            for rad in range(360, 0, -15):
                op = int(40 * (1 - rad / 360))
                glow_draw.ellipse([(gcx - rad, gcy - rad), (gcx + rad, gcy + rad)], fill=(14, 165, 233, op))
            glow = glow.filter(ImageFilter.GaussianBlur(35))
            base = Image.alpha_composite(base, glow)

            # Soft vignette on left side so text is 100% crisp
            vig = Image.new("RGBA", (W, H), (0, 0, 0, 0))
            vdraw = ImageDraw.Draw(vig)
            for x in range(0, 950):
                ratio = x / 950.0
                op = int(220 * (1 - ratio))
                vdraw.line([(x, 0), (x, H)], fill=(3, 14, 28, op))
            base = Image.alpha_composite(base, vig)

            # Paste clean fish
            base.paste(fish_resized, (fx, fy), fish_resized)
        except Exception as e:
            sys.stderr.write(f"Warning: Failed to process foreground image: {e}\n")

    # Typography on left
    draw = ImageDraw.Draw(base)

    font_dir = "C:/Windows/Fonts"
    bold_font_path = os.path.join(font_dir, "segoeuib.ttf")
    regular_font_path = os.path.join(font_dir, "segoeui.ttf")

    if not os.path.exists(bold_font_path):
        bold_font_path = os.path.join(font_dir, "arialbd.ttf")
    if not os.path.exists(regular_font_path):
        regular_font_path = os.path.join(font_dir, "arial.ttf")

    f_badge = ImageFont.truetype(bold_font_path, 25) if os.path.exists(bold_font_path) else ImageFont.load_default()
    f_title = ImageFont.truetype(bold_font_path, 56) if os.path.exists(bold_font_path) else ImageFont.load_default()
    f_sub = ImageFont.truetype(regular_font_path, 29) if os.path.exists(regular_font_path) else ImageFont.load_default()
    f_btn = ImageFont.truetype(bold_font_path, 26) if os.path.exists(bold_font_path) else ImageFont.load_default()
    f_meta = ImageFont.truetype(bold_font_path, 23) if os.path.exists(bold_font_path) else ImageFont.load_default()

    # Badge
    if badge_text:
        bx, by = 80, 130
        bw = max(len(badge_text) * 16 + 80, 360)
        bh = 48
        draw.rounded_rectangle([(bx, by), (bx + bw, by + bh)], radius=24, fill=(14, 165, 233, 40), outline=(56, 189, 248, 140), width=2)
        draw.ellipse([(bx + 18, by + 16), (bx + 34, by + 32)], fill=(56, 189, 248, 255))
        draw.text((bx + 46, by + 8), badge_text, font=f_badge, fill=(224, 242, 254, 255))

    # Headlines
    ty = 215
    if title_line1:
        draw.text((80, ty), title_line1, font=f_title, fill=(255, 255, 255, 255))
    if title_line2:
        draw.text((80, ty + 70), title_line2, font=f_title, fill=(56, 189, 248, 255))

    # Subtitles
    if sub_line1:
        draw.text((80, ty + 165), sub_line1, font=f_sub, fill=(226, 232, 240, 255))
    if sub_line2:
        draw.text((80, ty + 215), sub_line2, font=f_sub, fill=(148, 163, 184, 255))

    # CTA Button: Primary
    btn_x, btn_y = 80, 540
    btn_w, btn_h = 300, 72
    if btn_p:
        draw.rounded_rectangle([(btn_x, btn_y), (btn_x + btn_w, btn_y + btn_h)], radius=16, fill=(2, 132, 199, 255))
        draw.text((btn_x + 32, btn_y + 20), btn_p, font=f_btn, fill=(255, 255, 255, 255))

    # Secondary Button: Outline
    if btn_s:
        p2_x = btn_x + btn_w + 18
        p2_w = 270
        draw.rounded_rectangle([(p2_x, btn_y), (p2_x + p2_w, btn_y + btn_h)], radius=16, fill=(15, 23, 42, 200), outline=(255, 255, 255, 80), width=2)
        draw.text((p2_x + 28, btn_y + 20), btn_s, font=f_btn, fill=(241, 245, 249, 255))

    # Divider & Live Telemetry
    if meta_text:
        draw.line([(80, 665), (760, 665)], fill=(255, 255, 255, 35), width=2)
        draw.ellipse([(80, 696), (94, 710)], fill=(74, 222, 128, 255))
        draw.text((106, 690), meta_text, font=f_meta, fill=(148, 163, 184, 255))

    # Determine save locations
    if output_filename == "banner-hero-16-9.webp":
        web_out = os.path.join(repo_root, "apps", "web", "public", "images", "banner-hero-16-9.webp")
        admin_out = os.path.join(repo_root, "apps", "admin", "public", "images", "banner-hero-16-9.webp")
        public_url = "/images/banner-hero-16-9.webp"
    else:
        # Save to banners directory
        web_banners_dir = os.path.join(repo_root, "apps", "web", "public", "images", "banners")
        admin_banners_dir = os.path.join(repo_root, "apps", "admin", "public", "images", "banners")
        os.makedirs(web_banners_dir, exist_ok=True)
        os.makedirs(admin_banners_dir, exist_ok=True)
        web_out = os.path.join(web_banners_dir, output_filename)
        admin_out = os.path.join(admin_banners_dir, output_filename)
        public_url = f"/images/banners/{output_filename}"

    os.makedirs(os.path.dirname(web_out), exist_ok=True)
    os.makedirs(os.path.dirname(admin_out), exist_ok=True)

    rgb = base.convert("RGB")
    rgb.save(web_out, "WEBP", quality=95)
    rgb.save(admin_out, "WEBP", quality=95)

    result = {
        "success": True,
        "publicUrl": public_url,
        "webPath": web_out,
        "adminPath": admin_out,
        "badge": badge_text,
        "title": f"{title_line1} {title_line2}".strip()
    }
    return result

def main():
    parser = argparse.ArgumentParser(description="Generate Hero Banner for FisheryTrade")
    parser.add_argument("--config", type=str, help="JSON config string or file path")
    args = parser.parse_args()

    config = {}
    if args.config:
        if os.path.isfile(args.config):
            with open(args.config, "r", encoding="utf-8") as f:
                config = json.load(f)
        else:
            try:
                config = json.loads(args.config)
            except Exception:
                config = {}

    res = generate_banner(config)
    print(json.dumps(res))

if __name__ == "__main__":
    main()
