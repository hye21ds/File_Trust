"""Synthetic PNG with GPS, transparency, UTF-8 and compressed attributes."""
from pathlib import Path
from PIL import Image,ImageDraw,PngImagePlugin
root=Path(__file__).resolve().parents[1]/"samples"
jpeg=Image.open(root/"field.jpg")
img=Image.new("RGBA",(640,400),(0,0,0,0))
draw=ImageDraw.Draw(img)
draw.rounded_rectangle((30,30,610,370),radius=48,fill="#13495d")
draw.ellipse((82,81,174,173),fill="#27b9a6")
draw.text((80,215),"FileTrust   /   PNG",font_size=44,fill="white")
draw.text((80,290),"Synthetic transparency test",font_size=23,fill="#93d6ce")
meta=PngImagePlugin.PngInfo()
meta.add_text("Author","test.user@example.com")
meta.add_itxt("Description","가상 투명 이미지")
meta.add_text("Comment","Sample only",zip=True)
meta.add_text("Software","Demo Editor")
tags=Image.Exif()
tags[34853]=jpeg.getexif().get_ifd(34853)
tags[274]=1
img.save(root/"badge.png",pnginfo=meta,exif=tags)
