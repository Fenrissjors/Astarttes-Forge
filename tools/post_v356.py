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

registry_test=r'''#!/usr/bin/env node
const fs=require('fs'),path=require('path'),vm=require('vm');
const root=path.resolve(__dirname,'../..'); global.window={};
function load(rel){vm.runInThisContext(fs.readFileSync(path.join(root,rel),'utf8'),{filename:rel});}
function assert(v,m){if(!v){console.error(`FAIL: ${m}`);process.exitCode=1;}else console.log(`PASS: ${m}`);}
load('src/libraries/chapters/chapter-visual-registry.js');
const r=window.ASTARTES_CHAPTER_VISUAL_REGISTRY;
const MASTER='blood-angels-master-skeleton-v1', STANDARD='a4-chapter-frame-gold-v1';
const approved=['space-wolves','ultramarines','blood-angels','dark-angels','black-templars','imperial-fists'];
const expected={
 'space-wolves':['#354a5f','#b31f2b','#efe4ca','#e4edf1'], 'ultramarines':['#164b9b','#d4af37','#f0e4c8','#e7edf8'],
 'blood-angels':['#9f171c','#f0c245','#f1e3c7','#f7e8e6'], 'dark-angels':['#173b2b','#d8c9a7','#eee2c8','#e6eee8'],
 'black-templars':['#17191d','#d8cbb0','#eee1c7','#ececed'], 'imperial-fists':['#c99f00','#a72820','#f1e4c4','#fbf3cf'],
 'salamanders':['#176f45','#151515','#ead9bd','#e5f1e9'], 'white-scars':['#e4e0d6','#b51f2e','#f0e4ca','#f4f2ed'],
 'raven-guard':['#1c2028','#aeb7c2','#ebe0c8','#eceef1'], 'iron-hands':['#17191d','#9ba5af','#e9dfca','#eceeef'],
 'deathwatch':['#111318','#aeb6bf','#ebe0c9','#eceeef'], 'crimson-fists':['#183d79','#b21f2d','#eee2c9','#e8edf6'],
 'flesh-tearers':['#68151b','#17191d','#ecddc5','#f3e6e7'], 'generic-astartes':['#334155','#b8963e','#eee2c8','#e9edf1']};
assert(!!r,'visual registry loads');
assert(r.version==='3.0.56-blood-angels-master-conformance','registry version is v3.0.56');
assert(r.a4GeometryMaster===MASTER,'Blood Angels skeleton is the shared A4 geometry master');
assert(r.a4FrameStandard===STANDARD,'A4 Golden Frame Standard id is preserved');
for(const [id,[primary,accent,paper,surface]] of Object.entries(expected)){
 const p=r.resolve(id); assert(p.id===id,`${id} resolves to its own profile`);
 assert(p.theme.primary===primary&&p.theme.accent===accent&&p.theme.paper===paper,`${id} palette remains unchanged`);
 assert(p.printSurface===surface,`${id} print surface remains unchanged`);
 assert(p.artwork.geometryMaster===MASTER,`${id} inherits the Blood Angels master geometry authority`);
}
const detectionCases=[[['Adeptus Astartes','Space Wolves'],'Space Wolves','space-wolves'],[['Space Marines - Ultramarines'],'Ultramarines','ultramarines'],[['Adeptus Astartes','Blood Angels'],'Blood Angels','blood-angels'],[['Adeptus Astartes','Dark Angels'],'Dark Angels','dark-angels'],[['Adeptus Astartes','Black Templars'],'Black Templars','black-templars'],[['Adeptus Astartes','Imperial Fists'],'Imperial Fists','imperial-fists'],[['Adeptus Astartes','Salamanders'],'Salamanders','salamanders'],[['Adeptus Astartes','White Scars'],'White Scars','white-scars'],[['Adeptus Astartes','Raven Guard'],'Raven Guard','raven-guard'],[['Adeptus Astartes','Iron Hands'],'Iron Hands','iron-hands'],[['Adeptus Astartes','Blood Ravens'],'Blood Ravens','generic-astartes'],[['Adeptus Astartes'],'Generic Adeptus Astartes','generic-astartes']];
for(const [values,name,key] of detectionCases){assert(r.detectName(values)===name,`detectName ${name}`);assert(r.detectKey(values)===key,`detectKey ${key}`);}
const masterManifest=JSON.parse(fs.readFileSync(path.join(root,'assets/art/blood-angels/frames/frame-manifest.json'),'utf8'));
for(const id of approved){
 const p=r.resolve(id), frame=r.frameAsset(id,'a4Portrait');
 assert(/^#[0-9a-f]{6}$/i.test(p.artwork.titleSurface||''),`${id} title contrast swatch exists`);
 assert(p.artwork.frameStandard===STANDARD,`${id} declares Golden Frame Standard`);
 assert(p.artwork.geometryMaster===MASTER,`${id} declares Blood Angels master`);
 assert(p.artwork.masterConformant===true,`${id} is marked master-conformant`);
 assert(p.artwork.renderer==='adaptive-datasheet',`${id} keeps adaptive A4 renderer`);
 assert(p.artwork.frameReady===true,`${id} remains frameReady`);
 assert(p.artwork.validationStatus==='PASS',`${id} remains PASS`);
 assert(p.artwork.geometryContract==='artwork-geometry-px-v1',`${id} keeps pixel geometry contract`);
 assert(p.artwork.titleOverlayPolicy==='runtime-transparent-only',`${id} title overlay is transparent-only`);
 assert(p.artwork.chapterNameBakedIn===false,`${id} forbids baked Chapter name`);
 assert(p.artwork.visibleHelperSurfaceBakedIn===false,`${id} forbids baked helper surface`);
 assert(!!frame&&fs.existsSync(path.join(root,frame)),`${id} A4 frame asset exists`);
 const mf=JSON.parse(fs.readFileSync(path.join(root,p.artwork.frameManifest),'utf8'));
 assert(JSON.stringify(mf.artworkGeometry)===JSON.stringify(masterManifest.artworkGeometry),`${id} manifest geometry exactly equals Blood Angels`);
 if(id==='blood-angels'){assert(p.artwork.goldenReference===true,'Blood Angels is sole golden/master reference');assert(p.artwork.masterReference===true,'Blood Angels references itself as master');}
 else {assert(p.artwork.goldenReference===false,`${id} is not an independent golden reference`);assert(p.artwork.masterReference==='blood-angels',`${id} points to Blood Angels master`);}
}
for(const id of Object.keys(expected).filter(x=>!approved.includes(x))) assert(r.frameAsset(id,'a4Portrait')==='',`${id} remains an empty future A4 slot`);
load('src/libraries/chapters/decoration-pack-library.js'); const d=window.ASTARTES_DECORATION_PACK_LIBRARY;
assert(d.version==='3.0.56','decoration library version is v3.0.56');
for(const id of approved){const p=r.resolve(id);assert(d.resolve(p.name).frameAssets.a4Portrait===r.frameAsset(id,'a4Portrait'),`${id} decoration pack exposes its frame`);assert(d.resolve(p.name).frameGeometryMaster===MASTER,`${id} decoration pack exposes Blood Angels master`);}
for(const p of r.list().filter(x=>x.artwork?.frameReady)){assert(p.artwork.frameStandard===STANDARD,`${p.id} cannot be frameReady outside Golden Standard`);assert(p.artwork.geometryMaster===MASTER,`${p.id} cannot be frameReady outside Blood Angels master`);assert(!!p.artwork.a4Frame,`${p.id} frameReady asset path exists`);}
if(process.exitCode) process.exit(process.exitCode); else console.log('Blood Angels master chapter registry verification complete.');
'''
(ROOT/'tests/scripts/verify-chapter-visual-registry.js').write_text(registry_test)

p=ROOT/'docs/design/A4-FRAME-MASTER-SKELETON.json'
if p.exists():
    d=json.loads(p.read_text()); d['version']=VERSION; d['supersededGeometryAuthority']=MASTER; d['canonicalSpec']='docs/design/BLOOD-ANGELS-MASTER-SKELETON-v1.json'; d['note']='Compatibility landmarks only. Blood Angels master alpha and artworkGeometry are authoritative.'; p.write_text(json.dumps(d,indent=2,ensure_ascii=False)+'\n')

p=ROOT/'README.md'; s=p.read_text(); s=re.sub(r'^# Astartes Forge v3\.0\.55.*$', '# Astartes Forge v3.0.56 — Blood Angels Master Conformance', s, count=1, flags=re.M); p.write_text(s)
p=ROOT/'src/libraries/chapters/chapter-visual-registry.js'; s=p.read_text(); s=re.sub(r'\* v3\.0\.\d+[^\n]*', '* v3.0.56 — Blood Angels Master Conformance', s, count=1); p.write_text(s)
print('v3.0.56 post-migration standardization applied')
