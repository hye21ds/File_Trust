from pathlib import Path
from PIL import Image
from pypdf import PdfReader

folder = Path("test-results/downloads")

def test_photo():
    original = Image.open("samples/field.jpg")
    for name in ("partial.jpg", "clean.jpg"):
        image = Image.open(folder / name)
        assert image.size == (960,600)
        assert image.tobytes() == original.tobytes()
        tags = image.getexif()
        assert 34853 not in tags and tags[274] == 1
        if name == "partial.jpg":
            assert tags[315] == 'test.user@example.com'
            assert tags.get_ifd(34665)[34855] == 100
        else:
            assert set(tags) == {274}
            assert b'test.user' not in (folder / name).read_bytes()

def test_pdf():
    doc = PdfReader(folder / "clean.pdf", strict=True)
    assert not doc.metadata and not doc.xmp_metadata
    assert len(doc.pages) == 1
    assert doc.pages[0].extract_text() == PdfReader("samples/notes.pdf").pages[0].extract_text()
    assert "Keep this sentence" in doc.pages[0].extract_text()
    assert list(doc.pages[0].mediabox) == [0,0,520,680]

def test_png():
    original = Image.open("samples/badge.png")
    image = Image.open(folder / "clean.png")
    assert image.mode == original.mode == "RGBA"
    assert image.size == original.size
    assert image.tobytes() == original.tobytes()
    assert original.text and not image.text
    assert 34853 in original.getexif() and not image.getexif().get_ifd(34853)
    assert set(image.getexif()).issubset({274})
