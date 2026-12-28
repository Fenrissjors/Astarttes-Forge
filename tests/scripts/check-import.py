"""Run from repo root with Python 3 and Node 24. Optionally supply the December and August Space Wolves ROSZ files, in that order."""
from pathlib import Path
import tempfile,subprocess,sys,json,zipfile,xml.etree.ElementTree as ET

def tree(e):
    return [e.tag.split('}')[-1],e.attrib,e.text or '',list(map(tree,e))]

def write_case(folder,name,data):
    (folder/(name+'.xml')).write_bytes(data)
    (folder/(name+'.json')).write_text(json.dumps(tree(ET.fromstring(data))))

files=sorted(Path('tests/rosters').glob('*/*.rosz'))
count=len(files)
assert count and len(sys.argv) in (1,3)
files.extend(map(Path,sys.argv[1:]))
with tempfile.TemporaryDirectory() as tmp:
    folder=Path(tmp)
    # Minimal synthetic XML checks the mapping, not list legality or live faction data.
    catalogue=Path('src/libraries/factions/current-rules-library.js').read_text()
    for line in catalogue.splitlines():
        if not line.startswith(('["Orks",','["Tyranids",')): continue
        faction,name,dp,*_=json.loads(line.rstrip(','))
        root=ET.fromstring('''<roster name="Fixture" gameSystemName="Warhammer 40,000 11th Edition">
          <costs><cost name="pts" value="100"/></costs><forces><force name="Matched Play"><selections>
          <selection id="config" name="Detachment" type="upgrade"><selections><selection id="det" type="upgrade" /></selections></selection>
          <selection id="test" name="Test model" number="1" type="model"><costs><cost name="pts" value="100"/></costs>
          <profiles><profile name="Test model" typeName="Unit"><characteristics><characteristic name="M">6"</characteristic></characteristics></profile></profiles>
          </selection></selections></force></forces></roster>''')
        root.find('.//force').set('catalogueName','Xenos - '+faction)
        root.find('.//selection[@id="det"]').set('name',name)
        temp=folder/('af-synthetic-'+str(len(files))+'.rosz')
        with zipfile.ZipFile(temp,'w',zipfile.ZIP_DEFLATED) as z:z.writestr('fixture.ros',ET.tostring(root))
        files.append(temp)
    for i,p in enumerate(files):
        with zipfile.ZipFile(p) as z:
            data=z.read(z.namelist()[0])
        write_case(folder,'test'+str(i),data)
        if i==count:
            for mode in ('incoming','outgoing','mismatch'):
                root=ET.fromstring(data)
                if mode=='mismatch':
                    root.find('./{*}costs/{*}cost[@name="pts"]').set('value','2440')
                else:
                    remove='associations' if mode=='incoming' else 'incomingAssociations'
                    for s in root.findall('.//{*}selection'):
                        for a in s.findall('{*}'+remove):
                            s.remove(a)
                write_case(folder,mode,ET.tostring(root,encoding='utf-8'))
    (folder/'files.json').write_text(json.dumps(list(map(str,files))))
    subprocess.run(['node','tests/scripts/check-import.cjs',tmp,str(count)],check=True)
