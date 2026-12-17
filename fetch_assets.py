"""Restore public MediaPipe runtime using fixed URLs and pinned SHA-256."""
from pathlib import Path
from urllib.request import urlopen
from hashlib import sha256
from io import BytesIO
import tarfile
root=Path(__file__).resolve().parent/'assets'
root.mkdir(exist_ok=True)
src='https://registry.npmjs.org/@mediapipe/tasks-vision/-/tasks-vision-0.10.14.tgz'
model='https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task'
hashes={
 'hand_landmarker.task':'fbc2a30080c3c557093b5ddfc334698132eb341044ccee322ccf8bcf3607cde1',
 'vision_bundle.cjs':'52b84244bb64fd460faf89e0fa24711bafd32cfd26e830e574d0fc67bdad7ab7',
 'vision_wasm_internal.js':'9440cf0cc0cea21800e31581ec32aeedcc5fbf9df4509796bbc7d3f99e52ab9c',
 'vision_wasm_internal.wasm':'f82a8e6c05e08a44cc9f9e7ec5f845935bcbb1b1500ebe8c2f4812fb4e2917dc'}
archive=None
for name,checksum in hashes.items():
 path=root/name
 if path.exists() and sha256(path.read_bytes()).hexdigest()==checksum:continue
 if name.endswith('.task'):data=urlopen(model,timeout=90).read()
 else:
  if archive is None:archive=tarfile.open(fileobj=BytesIO(urlopen(src,timeout=90).read()),mode='r:gz')
  member='package/'+('wasm/' if 'wasm' in name else '')+name
  data=archive.extractfile(member).read()
 if sha256(data).hexdigest()!=checksum:raise ValueError('Checksum mismatch for '+name)
 path.write_bytes(data)
 print(name,'verified')
print('MediaPipe assets ready.')
