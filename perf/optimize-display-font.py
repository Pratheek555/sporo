"""Build the display font with fewer subpixel distress contours.

Requires fonttools[woff], fontPens and shapely. The source font is preserved.
"""

from array import array
from pathlib import Path

from fontPens.flattenPen import FlattenPen
from fontTools.pens.recordingPen import RecordingPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont
from fontTools.ttLib.tables._g_l_y_f import GlyphCoordinates
from shapely import LinearRing

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "public/fonts/AkzidenzFreena-BoldCondense.woff2"
OUTPUT = ROOT / "public/fonts/AkzidenzFreena-BoldCondense-web.woff2"
MIN_AREA = 32


def contour_area(points):
    return abs(sum(
        x * points[(i + 1) % len(points)][1]
        - points[(i + 1) % len(points)][0] * y
        for i, (x, y) in enumerate(points)
    )) / 2


def simplify_outlines(font):
    # At the homepage heading's maximum size, 1.25 font units is about 0.26 CSS px.
    # Keep each contour, including counters and distressed edges, in the same order.
    glyph_set = font.getGlyphSet()
    for name in font.getGlyphOrder():
        if font["glyf"][name].numberOfContours <= 0:
            continue
        outline = RecordingPen()
        glyph_set[name].draw(FlattenPen(outline, approximateSegmentLength=3))
        pen = TTGlyphPen(glyph_set)
        points = []
        for command, args in outline.value:
            if command == "moveTo":
                points = [args[0]]
            elif command == "lineTo":
                points.append(args[0])
            elif command == "closePath":
                ring = LinearRing(points).simplify(1.25)
                pen.moveTo(ring.coords[0])
                for point in ring.coords[1:-1]:
                    pen.lineTo(point)
                pen.closePath()
        font["glyf"][name] = pen.glyph()


def main():
    font = TTFont(SOURCE)
    glyphs = font["glyf"]
    before = 0
    for name in font.getGlyphOrder():
        glyph = glyphs[name]
        glyph.removeHinting()
        if glyph.isComposite() or not glyph.numberOfContours:
            continue
        coordinates, ends, flags = glyph.getCoordinates(glyphs)
        before += len(coordinates)
        kept_coordinates = GlyphCoordinates()
        kept_flags = array("B")
        kept_ends = []
        start = 0
        for end in ends:
            points = coordinates[start:end + 1]
            if contour_area(points) >= MIN_AREA:
                kept_coordinates.extend(points)
                kept_flags.extend(flags[start:end + 1])
                kept_ends.append(len(kept_coordinates) - 1)
            start = end + 1
        glyph.coordinates = kept_coordinates
        glyph.flags = kept_flags
        glyph.endPtsOfContours = kept_ends
        glyph.numberOfContours = len(kept_ends)
    for table in ("fpgm", "prep", "cvt "):
        if table in font:
            del font[table]
    simplify_outlines(font)
    after = sum(len(glyphs[name].coordinates) for name in glyphs.keys() if glyphs[name].numberOfContours > 0)
    font.save(OUTPUT)
    print(f"Outline points: {before:,} -> {after:,}")
    print(f"Font bytes: {SOURCE.stat().st_size:,} -> {OUTPUT.stat().st_size:,}")


if __name__ == "__main__":
    main()
