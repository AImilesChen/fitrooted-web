"""Render selected internal pages from the private Kit PDFs for public previews."""

from pathlib import Path
import argparse
import shutil
import subprocess
import tempfile

from PIL import Image
from pypdf import PdfReader


ROOT = Path(__file__).resolve().parents[1]
PREVIEWS = [
    ("fat-loss-starter-kit", "fat-loss-starter-kit-workbook-v1.pdf", 2, "workbook-example.webp"),
    ("fat-loss-starter-kit", "fat-loss-starter-kit-quick-cards-v1.pdf", 1, "quick-cards-inside.webp"),
    ("beginner-strength-kit", "beginner-strength-kit-movement-learning-log-v1.pdf", 2, "learning-log-inside.webp"),
    ("beginner-strength-kit", "beginner-strength-kit-knowledge-map-v1.pdf", 3, "knowledge-map-inside.webp"),
    ("beginner-strength-kit", "beginner-strength-kit-applied-guide-v1.pdf", 3, "applied-guide-inside.webp"),
    ("consistency-restart-kit", "consistency-restart-kit-start-here-v1.pdf", 2, "start-route-inside.webp"),
    ("consistency-restart-kit", "consistency-restart-kit-barrier-cue-workbook-v1.pdf", 2, "barrier-workbook-inside.webp"),
    ("consistency-restart-kit", "consistency-restart-kit-knowledge-map-v1.pdf", 2, "knowledge-map-inside.webp"),
    ("consistency-restart-kit", "consistency-restart-kit-review-cards-v1.pdf", 1, "review-cards-inside.webp"),
    ("planning-progress-kit", "planning-progress-kit-start-here-v1.pdf", 2, "start-format-inside.webp"),
    ("planning-progress-kit", "planning-progress-kit-cardio-log-v1.pdf", 2, "cardio-log-inside.webp"),
]


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--pdftoppm", default=shutil.which("pdftoppm"))
    args = parser.parse_args()
    if not args.pdftoppm:
        parser.error("Pass --pdftoppm with the Poppler executable path")
    for product, filename, page_number, output_name in PREVIEWS:
        source = ROOT / "product-assets" / "private" / product / "1.0" / filename
        if not source.exists():
            raise FileNotFoundError(source)
        reader = PdfReader(source)
        if not 1 <= page_number <= len(reader.pages):
            raise ValueError(f"Invalid page {page_number} for {filename}")
        if len((reader.pages[page_number - 1].extract_text() or "").strip()) < 100:
            raise ValueError(f"Page {page_number} of {filename} may be empty")
        destination = ROOT / "public" / "images" / "shop" / product / "sample" / output_name
        destination.parent.mkdir(parents=True, exist_ok=True)
        with tempfile.TemporaryDirectory() as temporary:
            prefix = Path(temporary) / "page"
            subprocess.run(
                [args.pdftoppm, "-f", str(page_number), "-l", str(page_number),
                 "-scale-to", "1600", "-singlefile", "-png", str(source), str(prefix)],
                check=True,
            )
            with Image.open(prefix.with_suffix(".png")) as image:
                image.convert("RGB").save(destination, "WEBP", quality=84, method=6)
        print(f"{product}/{output_name}: {filename} page {page_number} of {len(reader.pages)}")


if __name__ == "__main__":
    main()
