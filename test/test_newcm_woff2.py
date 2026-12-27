"""Optional local converter checks. No installed or downloaded fonts required."""

from pathlib import Path
import runpy
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

from fontTools.fontBuilder import FontBuilder
from fontTools.otlLib.builder import buildMathTable
from fontTools.pens.t2CharStringPen import T2CharStringPen
from fontTools.ttLib import TTFont


convert = runpy.run_path(str(Path(__file__).parents[1] / "tools/convert-newcm-woff2.py"))["convert"]


def make_font(path, *, name="NewCMMath-Regular", math=True, style="Regular"):
    builder = FontBuilder(1000, isTTF=False)
    glyphs = [".notdef", "x"]
    builder.setupGlyphOrder(glyphs)
    builder.setupCharacterMap({120: "x"})
    builder.setupCFF(name, {"FamilyName": "Example", "FullName": "Example Regular"}, {
        glyph: T2CharStringPen(500, None).getCharString() for glyph in glyphs
    }, {})
    builder.setupHorizontalMetrics({glyph: (500, 0) for glyph in glyphs})
    builder.setupHorizontalHeader(ascent=800, descent=-200)
    builder.setupNameTable({
        0: "Example copyright", 1: "Example", 2: style, 4: "Example Regular",
        5: "Version 1.2", 6: name, 13: "Example license", 14: "https://example.org/",
        16: "Example", 18: "Example Regular", 21: "Example",
    })
    builder.setupOS2()
    builder.setupPost()
    if math:
        buildMathTable(builder.font, constants={"ScriptPercentScaleDown": 70})
    builder.font.recalcTimestamp = False
    builder.font["head"].modified = 3800000000
    builder.save(path)


class ConverterTest(unittest.TestCase):
    def setUp(self):
        tmp = TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.source = Path(tmp.name) / "source.otf"
        self.output = Path(tmp.name) / "web" / "font.woff2"
        make_font(self.source)

    def test_round_trip(self):
        original = self.source.read_bytes()
        convert(self.source, self.output)
        encoded = self.output.read_bytes()
        self.assertEqual(self.source.read_bytes(), original)
        with TTFont(self.source) as src, TTFont(self.output) as font:
            self.assertEqual(font.flavor, "woff2")
            self.assertEqual(font["head"].modified, src["head"].modified)
            for tag in ("MATH", "cmap", "hmtx"):
                self.assertEqual(font.getTableData(tag), src.getTableData(tag))
            for key in (0, 2, 5, 13, 14):
                self.assertEqual(font["name"].getDebugName(key), src["name"].getDebugName(key))
            family = "NewCMMathCustom"
            name = family + "-Regular"
            for record in font["name"].names:
                if record.nameID in (1, 16, 21):
                    self.assertEqual(record.toUnicode(), family)
                if record.nameID in (4, 6, 18):
                    self.assertEqual(record.toUnicode(), name)
            cff = font["CFF "].cff
            self.assertEqual(cff.fontNames, [name])
            self.assertEqual(cff.topDictIndex[0].FamilyName, family)
            self.assertEqual(cff.topDictIndex[0].FullName, name)
        with self.assertRaises(FileExistsError):
            convert(self.source, self.output)
        convert(self.source, self.output, force=True)
        self.assertEqual(self.output.read_bytes(), encoded)

    def test_absent_license_stays_absent_and_source_changes_id(self):
        convert(self.source, self.output)
        with TTFont(self.output) as font:
            first_id = font["name"].getDebugName(3)
        with TTFont(self.source, recalcTimestamp=False) as font:
            font["name"].removeNames(nameID=13)
            font["name"].removeNames(nameID=14)
            other = self.source.with_name("other.otf")
            font.save(other)
        convert(other, self.output, force=True)
        with TTFont(self.output) as font:
            self.assertNotEqual(first_id, font["name"].getDebugName(3))
            self.assertIsNone(font["name"].getDebugName(13))
            self.assertIsNone(font["name"].getDebugName(14))

    def test_reject_unrelated_fonts(self):
        for options in ({"math": False}, {"name": "Example-Regular"}, {"style": "Bold"}):
            with self.subTest(options=options):
                make_font(self.source, **options)
                with self.assertRaises(ValueError):
                    convert(self.source, self.output)
                self.assertFalse(self.output.exists())

    def test_protect_source_and_unrelated_files_even_with_force(self):
        original = self.source.read_bytes()
        self.output.parent.mkdir()
        self.output.write_bytes(b"unrelated")
        for target in (self.source, self.output, self.source.with_name("other.otf")):
            with self.assertRaises(ValueError):
                convert(self.source, target, force=True)
        self.assertEqual(self.output.read_bytes(), b"unrelated")
        self.assertEqual(self.source.read_bytes(), original)

    def test_failed_save_keeps_existing_files(self):
        convert(self.source, self.output)
        original = self.output.read_bytes()
        neighbor = self.output.with_suffix(".tmp.woff2")
        neighbor.write_bytes(b"unrelated")
        with patch.object(TTFont, "save", side_effect=OSError("out of space")):
            with self.assertRaises(OSError):
                convert(self.source, self.output, force=True)
        self.assertEqual(self.output.read_bytes(), original)
        self.assertEqual(neighbor.read_bytes(), b"unrelated")
        self.assertCountEqual(self.output.parent.iterdir(), [self.output, neighbor])


if __name__ == "__main__":
    unittest.main()
