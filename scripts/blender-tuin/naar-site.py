# Zet de beelden van de vlucht klaar voor de site.
# gebruik: naar-site.py <liggende jpg's> <staande jpg's> <stap in seconden> <public/tuinvlucht>
import cv2, glob, os, sys
from multiprocessing import Pool

BREED, STAAND, STAP, UIT = sys.argv[1], sys.argv[2], float(sys.argv[3]), sys.argv[4]
STIL = {"zonsopgang": 0.3, "begin": 1.2, "ontwerp": 1.6, "graven": 2.4, "water": 5.4, "leven": 9, "rust": 14.6, "uitnodiging": 16.4}
SOORTEN = {"b": (BREED, 1600, 62), "s": (STAAND, 640, 58)}

def schrijf(im, breed, kwaliteit, pad):
    h = round(im.shape[0] * breed / im.shape[1])
    cv2.imwrite(pad, cv2.resize(im, (breed, h), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_WEBP_QUALITY, kwaliteit])

def doe(werk):
    bron, breed, kwaliteit, pad = werk
    schrijf(cv2.imread(bron), breed, kwaliteit, pad)

if __name__ == "__main__":
    rijen = []
    for naam, (bron, breed, kwaliteit) in SOORTEN.items():
        os.makedirs(f"{UIT}/{naam}", exist_ok=True)
        rijen += [(f, breed, kwaliteit, f"{UIT}/{naam}/{i:03d}.webp") for i, f in enumerate(sorted(glob.glob(bron + "/*")))]
    with Pool() as p:
        p.map(doe, rijen)
    breed = sorted(glob.glob(BREED + "/*"))
    for naam, t in STIL.items():
        im = cv2.imread(breed[min(len(breed) - 1, round(t / STAP))])
        schrijf(im, 1600, 72, f"{UIT}/stil-{naam}.webp")
        h = im.shape[0]; b = round(h * 1.6); x = (im.shape[1] - b) // 2
        schrijf(im[:, x:x + b], 144, 70, f"{UIT}/balk-{naam}.webp")
    os.remove(f"{UIT}/stil-uitnodiging.webp")
