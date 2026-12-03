"""Run after replacing images/photo.jpg:   python update_photo.py"""
import base64
from pathlib import Path

root = Path(__file__).parent
data = base64.b64encode((root / "images" / "photo.jpg").read_bytes()).decode()
(root / "photo.js").write_text(f'const PHOTO_DATA = "data:image/jpeg;base64,{data}";\n')
print("photo.js updated. Refresh the browser.")
