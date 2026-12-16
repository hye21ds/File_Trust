"""Generate synthetic fixtures only. Never read a participant's files."""
from pathlib import Path
from io import BytesIO
from PIL import Image, ImageDraw, TiffImagePlugin
from reportlab.pdfgen import canvas
from pypdf import PdfWriter, PdfReader
from pypdf.generic import DecodedStreamObject, NameObject

out = Path(__file__).resolve().parents[1] / "samples"
out.mkdir(exist_ok=True)
pic = Image.new("RGB", (960, 600), "#d2f0fa")
draw = ImageDraw.Draw(pic)
draw.ellipse((670, 70, 805, 205), fill="#ffbd68")
draw.polygon([(0,410),(300,135),(760,550),(0,600)],fill="#5eafa1")
draw.polygon([(960,250),(470,480),(0,420),(0,600),(960,600)],fill="#154d61")
draw.text((45,512),"FileTrust   /   FICTIONAL SAMPLE   01",fill="white",font_size=32)
exif = Image.Exif()
R = TiffImagePlugin.IFDRational
zero = (R(0), R(0), R(0))
exif[34853] = {1:"N",2:zero,3:"E",4:zero}
exif[271], exif[272], exif[274] = "Demo Camera", "Sample One", 1
exif[315], exif[305] = "test.user@example.com", "Mock Editor"
exif[34665] = {36867:"2000:01:01 00:00:00",34855:100}
pic.save(out / "field.jpg", quality=90, exif=exif)
buffer = BytesIO()
page = canvas.Canvas(buffer,pagesize=(520,680),invariant=True)
page.setFillColorRGB(.05,.22,.32)
page.setFont("Helvetica-Bold",30)
page.drawString(36,580,"FileTrust  /  Sample 02")
page.setFont("Helvetica",14)
page.drawString(36,530,"Fictional field notes. Keep this sentence after removal.")
page.save()
writer = PdfWriter()
writer.add_page(PdfReader(buffer).pages[0])
writer.metadata = None
writer.add_metadata({"/Author":"김테스트","/Title":"가상 관찰 기록","/Subject":"파일 공유 연습",
"/Keywords":"test.user@example.com","/Creator":"Demo Writer","/Producer":"Sample Press",
"/CreationDate":"D:20000101000000Z","/ModDate":"D:20000102000000Z","/Trapped":"False"})
stream = DecodedStreamObject()
stream.set_data(b'<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"><rdf:Description xmlns:demo="urn:test" demo:note="DemoXmpOnly"/></rdf:RDF></x:xmpmeta>')
stream[NameObject("/Type")]=NameObject("/Metadata")
stream[NameObject("/Subtype")]=NameObject("/XML")
writer.root_object[NameObject("/Metadata")]=writer._add_object(stream)
writer.write(out / "notes.pdf")
