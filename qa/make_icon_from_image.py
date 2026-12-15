"""Rebuild DutySched's icon set from Dr. Navarro's pixel-art image (Gemini_Generated_Image_56rt7o56rt7o56rt.png, 1024x1024,
rounded square at x 170-854, y 106-807 on a grey backdrop). Crops a 684px square inside it, rounds the corners, writes
icons/icon-source.png, then runs the design skill's make_icons.py with a yellow maskable background.
Usage: python3 qa/make_icon_from_image.py <image.png> <DutySched checkout> <path to isaymotion-app-design skill>"""
import sys, subprocess, os
from PIL import Image, ImageDraw
src, app, skill = sys.argv[1:4]
im = Image.open(src).convert('RGBA')
c = im.crop((170, 114, 854, 798)).resize((1024, 1024), Image.LANCZOS)
m = Image.new('L', (1024, 1024), 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, 1023, 1023), radius=150, fill=255)
c.putalpha(m); out = os.path.join(app, 'icons', 'icon-source.png'); c.save(out)
subprocess.run([sys.executable, os.path.join(skill, 'scripts', 'make_icons.py'), out, '--out', os.path.join(app, 'icons'), '--bg', '#F3DE74'], check=True)
