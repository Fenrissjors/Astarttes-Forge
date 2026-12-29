"""Run from the root with a local directory containing the nine December exports."""
import sys,json,subprocess,tempfile,zipfile
from pathlib import Path
import xml.etree.ElementTree as ET
def tree(e):
    return [e.tag.split('}')[-1],e.attrib,e.text or '',list(map(tree,e))]
cases={'Black Templars':2945,'Blood Angels':3245,'Dark Angels':2915,'Imperial Fists':955,'NEcron':2000,'Orks':3000,'Space wolves':2430,'Tyranids':1995,'Ultra marines':2000}
with tempfile.TemporaryDirectory() as tmp:
    files=[]
    for i,(name,total) in enumerate(cases.items()):
        f=max(Path(sys.argv[1]).glob(f'{name}*{total}pts*.rosz'),key=lambda path:('(2)' in path.name,'(1)' in path.name,path.stat().st_mtime_ns))
        files.append(str(f.resolve()))
        with zipfile.ZipFile(f) as z:data=z.read(z.namelist()[0])
        root=ET.fromstring(data)
        assert int(root.find('./{*}costs/{*}cost[@name="pts"]').get('value'))==total
        for e in root.iter():e.tag=e.tag.split('}')[-1]
        assert root.get('gameSystemRevision')=='32'
        rows=root.findall('./forces/force/selections/selection')
        profiles=root.findall('.//profile')
        expected=dict(points=total,warlords=len(root.findall('.//selection[@name="Warlord"]')),models=sum(e.get('typeName')=='Unit' for e in profiles),
            weapons=sum(e.get('typeName') in ['Melee Weapons','Ranged Weapons'] for e in profiles),
            upgrades=len(root.findall('.//cost[@name="Enhancements"]')),
            units=len([e for e in rows if e.get('type') in ['unit','model']]),
            links=[[e.get('id'),a.get('name'),a.get('to')] for e in rows for a in e.findall('./associations/association')])
        prefix=Path(tmp)/f'test{i}'
        prefix.with_suffix('.xml').write_bytes(data)
        prefix.with_suffix('.json').write_text(json.dumps(tree(root)))
        prefix.with_suffix('.expected').write_text(json.dumps(expected))
    (Path(tmp)/'files.json').write_text(json.dumps(files))
    subprocess.run(['node','tests/scripts/check-import.cjs',tmp,'9','datasheets'],check=True)
