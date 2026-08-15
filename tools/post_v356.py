#!/usr/bin/env python3
from pathlib import Path
import json,re
ROOT=Path(__file__).resolve().parents[1]
CHAPTERS=['space-wolves','ultramarines','blood-angels','dark-angels','black-templars','imperial-fists']
MASTER='blood-angels-master-skeleton-v1'
VERSION='3.0.56'

for ch in CHAPTERS:
    p=ROOT/f'assets/art/{ch}/frames/frame-manifest.json'
    d=json.loads(p.read_text())
    d['geometrySpec']='docs/design/BLOOD-ANGELS-MASTER-SKELETON-v1.json'
    p.write_text(json.dumps(d,indent=2,ensure_ascii=False)+'\n')

validator='''#!/usr/bin/env python3
from pathlib import Path
from PIL import Image
import json,sys
import numpy as np
ROOT=Path(__file__).resolve().parents[2]
MASTER_ID='blood-angels-master-skeleton-v1'
master_spec=json.loads((ROOT/'docs/design/BLOOD-ANGELS-MASTER-SKELETON-v1.json').read_text())
master_path=ROOT/master_spec['masterAsset']
master=np.array(Image.open(master_path).convert('RGBA'))
master_alpha=master[:,:,3]
master_geom=master_spec['artworkGeometry']
fail=[]
def report(ok,msg):
 print(('PASS ' if ok else 'FAIL ')+msg)
 if not ok: fail.append(msg)
for manifest in sorted(ROOT.glob('assets/art/*/frames/frame-manifest.json')):
 d=json.loads(manifest.read_text()); ch=d.get('chapter') or manifest.parents[1].name
 frame=d.get('frames',{}).get('a4Portrait',{}); asset=frame.get('asset','')
 if not asset: continue
 p=ROOT/asset
 report(p.exists(),f'{ch}/a4Portrait: asset exists')
 if not p.exists(): continue
 arr=np.array(Image.open(p).convert('RGBA'))
 report(arr.shape==(3508,2480,4),f'{ch}/a4Portrait: exact 2480x3508 RGBA raster')
 if arr.shape!=(3508,2480,4): continue
 a=arr[:,:,3]
 report(np.all(a[0,:]==255) and np.all(a[-1,:]==255) and np.all(a[:,0]==255) and np.all(a[:,-1]==255),f'{ch}/a4Portrait: all four outer A4 edges fully closed')
 if d.get('geometryMaster')==MASTER_ID or d.get('masterConformant') is True:
  report(np.array_equal(a,master_alpha),f'{ch}/a4Portrait: opening alpha equals Blood Angels master pixel-for-pixel')
  report(d.get('artworkGeometry')==master_geom,f'{ch}/a4Portrait: title/panel geometry equals Blood Angels master')
  report(d.get('openingMode')=='blood-angels-master',f'{ch}/a4Portrait: master opening mode declared')
  report(d.get('titleOverlayPolicy')=='runtime-transparent-only',f'{ch}/a4Portrait: title overlay policy is runtime-transparent only')
  report(d.get('chapterNameBakedIn') is False,f'{ch}/a4Portrait: no baked Chapter name declared')
  report(d.get('visibleHelperSurfaceBakedIn') is False,f'{ch}/a4Portrait: no visible helper surface declared')
 safe=frame.get('safeZone',{}); x=int(safe.get('x',.21)*2480); y=int(safe.get('y',.15)*3508); w=int(safe.get('width',.58)*2480); h=int(safe.get('height',.70)*3508)
 trans=(a[y:y+h,x:x+w]<12).mean(); report(trans>=float(safe.get('minimumTransparency',.90)),f'{ch}/a4Portrait: central safe-zone transparency {trans:.3%}')
if fail:
 print(f'Frame validation failed: {len(fail)} issue(s).'); sys.exit(1)
print('All A4 frame assets conform to the Blood Angels master standard.')
'''
(ROOT/'tests/scripts/validate-frames.py').write_text(validator)

p=ROOT/'docs/design/A4-FRAME-MASTER-SKELETON.json'
if p.exists():
    d=json.loads(p.read_text())
    d['version']=VERSION
    d['supersededGeometryAuthority']=MASTER
    d['canonicalSpec']='docs/design/BLOOD-ANGELS-MASTER-SKELETON-v1.json'
    d['note']='Compatibility landmarks only. Blood Angels master alpha and artworkGeometry are authoritative.'
    p.write_text(json.dumps(d,indent=2,ensure_ascii=False)+'\n')

p=ROOT/'README.md'; s=p.read_text(); s=re.sub(r'^# Astartes Forge v3\.0\.55.*$', '# Astartes Forge v3.0.56 — Blood Angels Master Conformance', s, count=1, flags=re.M); p.write_text(s)
p=ROOT/'src/libraries/chapters/chapter-visual-registry.js'; s=p.read_text(); s=re.sub(r'\* v3\.0\.\d+[^\n]*', '* v3.0.56 — Blood Angels Master Conformance', s, count=1); p.write_text(s)
print('v3.0.56 post-migration standardization applied')
