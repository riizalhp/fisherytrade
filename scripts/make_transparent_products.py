import os
from PIL import Image, ImageChops

def remove_light_background(img):
    img = img.convert('RGBA')
    r, g, b, a = img.split()
    gray = img.convert('L')
    lut = [int(max(0.0, min(1.0, (245.0 - br) / 30.0)) * 255) for br in range(256)]
    mask = gray.point(lut)
    new_a = ImageChops.darker(a, mask)
    img.putalpha(new_a)
    return img

prods = [
    '02-cakalang-utuh-beku.webp',
    '08-yellowfin-tuna-loin-beku.webp',
    '06-udang-vaname-beku-fresh.webp',
    '05-kakap-merah-utuh-beku.webp',
    '09-gurita-beku-ball-shape.webp',
    '03-cumi-tube-kupas-bersih.webp'
]

for p in prods:
    src = os.path.join('apps/web/public/images/products', p)
    if os.path.exists(src):
        img = Image.open(src)
        clean = remove_light_background(img)
        for dest_dir in ['apps/web/public/images/products/transparent', 'apps/admin/public/images/products/transparent']:
            os.makedirs(dest_dir, exist_ok=True)
            dest = os.path.join(dest_dir, p)
            clean.save(dest, 'WEBP', quality=95)
        print('Saved transparent product:', p)
