"""Count pixels that change when the arrow layer is hidden, and how many of them are arrow-coloured.
Usage: count-arrow-pixels.py visible.png hidden.png kill|aim
Prints: changed coloured total
"""
import sys
from PIL import Image

a = Image.open(sys.argv[1]).convert("RGB")
b = Image.open(sys.argv[2]).convert("RGB")
kind = sys.argv[3]
changed = colored = 0
for (r, g, bl), (r2, g2, b2) in zip(a.getdata(), b.getdata()):
    if abs(r - r2) + abs(g - g2) + abs(bl - b2) > 60:
        changed += 1
        if (r > 190 and g < 150 and bl < 150) if kind == "kill" else (r > 190 and g > 140 and bl < 140):
            colored += 1
print(changed, colored, a.width * a.height)
