#!/usr/bin/env python3
"""Makes the site's pictures lighter without touching a pixel.

Every PNG or JPG under content/ and assets/images/ gets a lossless .webp
copy beside it when that is smaller, and pages send the copy
(layouts/partials/picture.html). The original stays: it is the fallback,
and what a click on the picture opens.

A copy carries a piece of its original's checksum in its name, like
stp-roles.3f2a9c1b.webp. Replace a screenshot and the old copy no longer
matches, so the page shows the new original straight away, and this script
swaps the copy. Forgetting to run it breaks nothing.

Run from the repo root after adding or changing pictures:

  python3 scripts/webp.py

Needs Pillow (pip install pillow)."""
import glob, hashlib, io, os, sys
from PIL import Image, ImageChops

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")


def flat(im):
    """RGB, or RGBA when something is see-through."""
    im = im.convert("RGBA")
    return im if im.getextrema()[3][0] < 255 else im.convert("RGB")


def copy_of(src):
    """The picture as lossless WebP, checked against the original."""
    with Image.open(src) as im:
        picture, buf = flat(im), io.BytesIO()
        picture.save(buf, "WEBP", lossless=True, quality=100, method=6, exact=True, icc_profile=im.info.get("icc_profile"))
    with Image.open(io.BytesIO(buf.getvalue())) as check:
        check = flat(check)
        if check.mode != picture.mode or ImageChops.difference(check, picture).getbbox(alpha_only=False):
            sys.exit("%s: the copy is not identical, stopping" % src)
    return buf.getvalue()


def main():
    before = after = made = 0
    for top in ("content", os.path.join("assets", "images")):
        for folder, _, files in sorted(os.walk(os.path.join(ROOT, top))):
            for name in sorted(files):
                base, ext = os.path.splitext(name)
                if ext.lower() not in (".png", ".jpg", ".jpeg"):
                    continue
                src = os.path.join(folder, name)
                with open(src, "rb") as f:
                    data = f.read()
                dst = os.path.join(folder, "%s.%s.webp" % (base, hashlib.md5(data).hexdigest()[:8]))
                for old in glob.glob(os.path.join(folder, glob.escape(base) + ".????????.webp")):
                    if old != dst:
                        os.remove(old)
                if not os.path.exists(dst):
                    new = copy_of(src)
                    if len(new) < len(data) * 0.95:
                        with open(dst, "wb") as f:
                            f.write(new)
                        made += 1
                before += len(data)
                after += os.path.getsize(dst) if os.path.exists(dst) else len(data)
    print("%d new; the pictures are %.1f MB instead of %.1f MB" % (made, after / 1e6, before / 1e6))


if __name__ == "__main__":
    main()
