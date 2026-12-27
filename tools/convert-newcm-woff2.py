"""Build the optional NewCM Math Regular webfont from a local OpenType file."""

from __future__ import annotations

import argparse
import hashlib
from io import BytesIO
import os
from pathlib import Path
import sys
from tempfile import TemporaryDirectory

try:
    from fontTools.ttLib import TTFont, TTLibError, woff2
except ModuleNotFoundError as error:
    FONTTOOLS_IMPORT_ERROR = error
else:
    FONTTOOLS_IMPORT_ERROR = None


SOURCE_NAME = "NewCMMath-Regular"
CUSTOM_FAMILY = "NewCMMathCustom"
CUSTOM_NAME = f"{CUSTOM_FAMILY}-Regular"


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input", type=Path, required=True, help="Local NewCMMath-Regular.otf")
    parser.add_argument(
        "--output", type=Path, help="Destination (default: input path with a .woff2 suffix)"
    )
    parser.add_argument(
        "--force", action="store_true", help="Replace an existing WOFF2 file"
    )
    return parser.parse_args()


def validate_font(font: TTFont) -> None:
    if (
        font.flavor is not None
        or font.sfntVersion != "OTTO"
        or not all(tag in font for tag in ("name", "CFF ", "MATH"))
        or font["name"].getDebugName(6) != SOURCE_NAME
        or font["name"].getBestSubFamilyName() != "Regular"
        or font["CFF "].cff.fontNames != [SOURCE_NAME]
    ):
        raise ValueError("Expected a NewCMMath-Regular OpenType font with a MATH table.")


def rewrite_metadata(font: TTFont, source_id: str) -> None:
    # Preserve the source's copyright, license, version and style records.
    # Versions in the name, head and CFF tables can disagree across releases.
    names = font["name"]
    replacements = {1: CUSTOM_FAMILY, 3: f"{CUSTOM_NAME};{source_id}", 4: CUSTOM_NAME, 6: CUSTOM_NAME}
    for record in names.names:
        if record.nameID in replacements:
            record.string = replacements[record.nameID]
        elif record.nameID in (16, 21):  # Optional typographic and WWS family names.
            record.string = CUSTOM_FAMILY
        elif record.nameID == 18:
            record.string = CUSTOM_NAME
    for name_id, value in replacements.items():
        names.setName(value, name_id, 3, 1, 0x409)
        names.setName(value, name_id, 1, 0, 0)

    cff = font["CFF "].cff
    cff.fontNames[0] = CUSTOM_NAME
    cff.topDictIndex[0].FamilyName = CUSTOM_FAMILY
    cff.topDictIndex[0].FullName = CUSTOM_NAME


def convert(input_path: Path, output_path: Path, *, force: bool = False) -> None:
    if not input_path.is_file():
        raise ValueError(f"Input font not found: {input_path} (see https://ctan.org/pkg/newcomputermodern)")
    if output_path.is_symlink():
        raise ValueError("The output path must not be a symbolic link.")
    if output_path.exists() and input_path.samefile(output_path):
        raise ValueError("Input and output must be different files.")
    if output_path.suffix.lower() != ".woff2":
        raise ValueError("The output filename must end in .woff2.")
    if output_path.exists():
        if not force:
            raise FileExistsError(f"{output_path} already exists. Use --force to replace it.")
        with output_path.open("rb") as existing:
            if existing.read(4) != b"wOF2":
                raise ValueError("Refusing to replace a file without a WOFF2 signature.")

    data = input_path.read_bytes()
    with TTFont(BytesIO(data), recalcTimestamp=False, recalcBBoxes=False) as font:
        validate_font(font)
        rewrite_metadata(font, hashlib.sha256(data).hexdigest()[:16])
        font.flavor = "woff2"
        output_path.parent.mkdir(parents=True, exist_ok=True)
        # Publish only a completed font. A private directory also avoids
        # touching a caller's existing .tmp.woff2 file on failure.
        with TemporaryDirectory(dir=output_path.parent) as directory:
            staged = Path(directory) / "font.woff2"
            font.save(staged)
            if force:
                staged.replace(output_path)
            elif os.name == "nt":
                # Windows rename fails if the target exists, even on FAT.
                staged.rename(output_path)
            else:
                # Atomic create without replacing a concurrent writer.
                os.link(staged, output_path)


def main() -> int:
    args = parse_args()
    if FONTTOOLS_IMPORT_ERROR is not None or not woff2.haveBrotli:
        print("Install the converter dependencies: python -m pip install fonttools brotli", file=sys.stderr)
        return 1

    output = args.output or args.input.with_suffix(".woff2")
    try:
        convert(args.input, output, force=args.force)
    except (OSError, ValueError, TTLibError) as error:
        print(f"Cannot convert {args.input}: {error}", file=sys.stderr)
        return 1

    print(f"Wrote {output}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
