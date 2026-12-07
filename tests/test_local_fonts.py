import pathlib
import unittest

ROOT = pathlib.Path(__file__).resolve().parents[1]


class LocalFontTests(unittest.TestCase):
    def test_published_page_and_template_use_local_fonts(self):
        for page in ("index.html", "template.html"):
            with self.subTest(page=page):
                content = (ROOT / page).read_text(encoding="utf-8")
                self.assertNotIn("fonts." + "googleapis.com", content)
                self.assertNotIn("fonts." + "gstatic.com", content)
                self.assertIn('href="assets/fonts/fonts.css"', content)
