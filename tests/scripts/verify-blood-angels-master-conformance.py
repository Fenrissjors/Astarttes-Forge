#!/usr/bin/env python3
from pathlib import Path
from PIL import Image
import hashlib,json,sys
import numpy as np
ROOT=Path(__file__).resolve().parents[2]
MASTER_ID='blood-angels-master-skeleton-v1'
CHAPTERS=['space-wolves','ultramarines','blood-angels','dark-angels','black-templars','imperial-fists']
ms=json.loads((ROOT/'docs/design/BLOOD-ANGELS-MASTER-SKELETON-v1.json').read_text()); mp=ROOT/ms['masterAsset']; master=np.array(Image.open(mp).convert('RGBA')); ma=master[:,:,3]; fail=[]
def ck(ok,msg):
 print(('PASS: ' if ok else 'FAIL: ')+msg)
 if not ok: fail.append(msg)
def sha(data): return hashlib.sha256(data).hexdigest()
ck(ms['id']==MASTER_ID,'master standard id is locked'); ck(sha(mp.read_bytes())==ms['masterAssetSha256'],'Blood Angels master PNG hash is unchanged'); ck(sha(ma.tobytes())==ms['masterAlphaSha256'],'Blood Angels master alpha hash is unchanged'); ck(master.shape[:2]==(3508,2480),'master raster is exact A4 2480x3508')
mg=json.loads((mp.parent/'frame-manifest.json').read_text())['artworkGeometry']
for ch in CHAPTERS:
 p=ROOT/f'assets/art/{ch}/frames/{ch}-a4-portrait.png'; mf=ROOT/f'assets/art/{ch}/frames/frame-manifest.json'; ck(p.exists(),f'{ch}: frame asset exists')
 if not p.exists(): continue
 arr=np.array(Image.open(p).convert('RGBA')); ck(arr.shape==(3508,2480,4),f'{ch}: frame raster exactly matches master dimensions'); ck(np.array_equal(arr[:,:,3],ma),f'{ch}: alpha channel equals Blood Angels master pixel-for-pixel'); ck(np.all(arr[0,:,3]==255) and np.all(arr[-1,:,3]==255) and np.all(arr[:,0,3]==255) and np.all(arr[:,-1,3]==255),f'{ch}: all four page edges are fully opaque')
 d=json.loads(mf.read_text()); ck(d.get('geometryMaster')==MASTER_ID,f'{ch}: manifest declares Blood Angels master skeleton'); ck(d.get('masterConformant') is True,f'{ch}: manifest is masterConformant'); ck(d.get('openingMode')=='blood-angels-master',f'{ch}: old chapter-native opening is disabled'); ck(d.get('artworkGeometry')==mg,f'{ch}: title/panel geometry exactly equals Blood Angels'); ck(d.get('titleOverlayPolicy')=='runtime-transparent-only',f'{ch}: title helper is runtime-transparent only'); ck(d.get('chapterNameBakedIn') is False,f'{ch}: manifest forbids baked Chapter name'); ck(d.get('visibleHelperSurfaceBakedIn') is False,f'{ch}: manifest forbids visible baked helper surfaces')
css=(ROOT/'assets/css/styles.css').read_text(); ck('Blood Angels Master title-overlay lock' in css,'explicit runtime title overlay lock exists'); ck('background-color:transparent!important' in css and 'background-image:none!important' in css,'runtime title container is fully transparent')
reg=(ROOT/'src/libraries/chapters/chapter-visual-registry.js').read_text(); ck("const A4_GEOMETRY_MASTER='blood-angels-master-skeleton-v1';" in reg,'registry points at Blood Angels geometry master')
geo=(ROOT/'src/libraries/art/frame-geometry-library.js').read_text(); ck("MASTER='blood-angels-master-skeleton-v1'" in geo,'runtime geometry library declares master')
sys.exit(1 if fail else 0)
