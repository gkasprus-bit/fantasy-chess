"""
Shrinks the textures inside .glb models so the game runs smoothly on phones.

What it does, for every .glb in public/models/ that has not been shrunk yet:
  1. copies the original file to modele-zrodlowe/ (kept on this computer, not in git),
  2. converts each texture inside to a JPEG of at most SIZE x SIZE pixels (uses macOS `sips`),
  3. writes the smaller model back to public/models/ under the same name.

Run from the project folder:   python3 narzedzia/zmniejsz-modele.py
Only standard Python and macOS tools are used (no extra installs).
"""
import glob
import json
import os
import shutil
import struct
import subprocess
import sys
import tempfile

SIZE = 1024
QUALITY = 88
MODELS = 'public/models'
ORIGINALS = 'modele-zrodlowe'
MARK = 'szachy-zmniejszone'  # written into the file, so it is never shrunk twice


def pad4(b: bytes, fill: bytes) -> bytes:
    return b + fill * ((4 - len(b) % 4) % 4)


def shrink_image(data: bytes, tmp: str) -> bytes:
    src = os.path.join(tmp, 'in.png')
    dst = os.path.join(tmp, 'out.jpg')
    with open(src, 'wb') as f:
        f.write(data)
    subprocess.run(['sips', '-Z', str(SIZE), '-s', 'format', 'jpeg', '-s', 'formatOptions', str(QUALITY), src, '--out', dst],
                   check=True, capture_output=True)
    with open(dst, 'rb') as f:
        return f.read()


def shrink(path: str) -> None:
    data = open(path, 'rb').read()
    json_len = struct.unpack('<I', data[12:16])[0]
    gltf = json.loads(data[20:20 + json_len])
    if gltf.get('asset', {}).get('extras', {}).get(MARK):
        print('  już zmniejszony:', os.path.basename(path))
        return
    bin_start = 20 + json_len + 8
    views = gltf['bufferViews']
    chunks = [data[bin_start + v.get('byteOffset', 0): bin_start + v.get('byteOffset', 0) + v['byteLength']] for v in views]

    with tempfile.TemporaryDirectory() as tmp:
        for image in gltf.get('images', []):
            i = image['bufferView']
            chunks[i] = shrink_image(chunks[i], tmp)
            image['mimeType'] = 'image/jpeg'

    # Lay all pieces out again one after another (each starting at a multiple of 4 bytes).
    out_bin = b''
    for v, chunk in zip(views, chunks):
        out_bin = pad4(out_bin, b'\0')
        v['byteOffset'] = len(out_bin)
        v['byteLength'] = len(chunk)
        out_bin += chunk
    out_bin = pad4(out_bin, b'\0')
    gltf['buffers'] = [{'byteLength': len(out_bin)}]
    gltf.setdefault('asset', {}).setdefault('extras', {})[MARK] = SIZE

    json_bytes = pad4(json.dumps(gltf, separators=(',', ':')).encode(), b' ')
    total = 12 + 8 + len(json_bytes) + 8 + len(out_bin)
    glb = (struct.pack('<4sII', b'glTF', 2, total)
           + struct.pack('<I4s', len(json_bytes), b'JSON') + json_bytes
           + struct.pack('<I4s', len(out_bin), b'BIN\0') + out_bin)

    os.makedirs(ORIGINALS, exist_ok=True)
    original = os.path.join(ORIGINALS, os.path.basename(path))
    if not os.path.exists(original):
        shutil.copy2(path, original)
    with open(path, 'wb') as f:
        f.write(glb)
    print(f'  {os.path.basename(path)}: {len(data) / 1e6:.1f} MB -> {len(glb) / 1e6:.1f} MB')


if __name__ == '__main__':
    files = sys.argv[1:] or sorted(glob.glob(os.path.join(MODELS, '*.glb')))
    for p in files:
        shrink(p)
