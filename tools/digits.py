"""Build the original bitmap-style numerals. Requires fonttools and brotli."""
from pathlib import Path
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen

# 5 x 7 cells. All digits share one advance so clocks never shift.
patterns = [
    [14,17,17,17,17,17,14],
    [4,12,20,4,4,4,31],
    [14,17,1,2,4,8,31],
    [30,1,1,14,1,1,30],
    [2,6,10,18,31,2,2],
    [31,16,16,30,1,1,30],
    [14,16,16,30,17,17,14],
    [31,1,2,4,8,8,8],
    [14,17,17,14,17,17,14],
    [14,17,17,15,1,1,14],
    [0,0,4,0,0,4,0]
]
fb = FontBuilder(1000, isTTF=True)
glyphs = {".notdef":TTGlyphPen(None).glyph()}
metrics = {".notdef":(590,0)}
mapping = {}
for i, rows in enumerate(patterns):
    name = "num" + str(i)
    mapping[48+i] = name
    pen = TTGlyphPen(None)
    for row, bits in enumerate(rows):
        for col in range(5):
            if not bits & (16 >> col):
                continue
            x = 52 + (col if i < 10 else 0) * 98
            y = (6-row)*94
            pen.moveTo((x,y))
            for point in [(x,y+106),(x+110,y+106),(x+110,y)]:
                pen.lineTo(point)
            pen.closePath()
    glyphs[name] = pen.glyph()
    metrics[name] = (594 if i < 10 else 202,52)
fb.setupGlyphOrder(list(glyphs))
fb.setupCharacterMap(mapping)
fb.setupGlyf(glyphs)
fb.setupHorizontalMetrics(metrics)
fb.setupHorizontalHeader(ascent=920,descent=-280)
fb.setupNameTable({"familyName":"Aquifer Digits","styleName":"Regular","psName":"AquiferDigits"})
fb.setupOS2(sTypoAscender=920,sTypoDescender=-280,usWinAscent=920,usWinDescent=280)
fb.setupPost()
fb.font.flavor="woff2"
fb.save(Path(__file__).resolve().parents[1] / "art" / "digits.woff2")
