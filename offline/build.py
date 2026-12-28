from pathlib import Path
import gzip,hashlib,json,re
folder=Path(__file__).resolve().parent
repo=folder.parent
history=json.loads((folder/'history.json').read_text())
version=history[0]['version']
def original():
    return (repo/'index.html').read_text().replace('v4.3.0 Beta','v4.3.0 Beta - Offline').replace('<script src="src/features/desktop.js"></script>','')
def asset(m):
    data=(repo/m[1]).read_text().replace("const APP_VERSION = '4.3.0-beta';",f"const APP_VERSION = '{version}-offline';")
    assert '</script>' not in data.lower()
    return '<script>\n'+data+'\n</script>'
def build():
    html=original().replace('v4.3.0 Beta',f'v{version} Beta')
    html=re.sub('<script src="([^"]+)"></script>',asset,html)
    html=re.sub('<link rel="stylesheet" href="([^"]+)" />',lambda m:'<style>\n'+(repo/m[1]).read_text().replace('../ornaments/','assets/ornaments/')+'\n</style>',html)
    assert 'script src=' not in html and f"'{version}-offline'" in html
    # The 4.3.1 host calls forgeControls after writing the downloaded page.
    runtime=(folder/'updater.js').read_text().split('// Host only')[0]+'})();'
    assert '</script>' not in runtime and '</body>' not in runtime
    html=html.replace('</body>','<script data-forge-update>'+runtime+'</script></body>')
    bundle=gzip.compress(html.encode(),mtime=0)
    info={'channel':'offline-beta','version':version,'history':history,'size':len(bundle),'sha256':hashlib.sha256(bundle).hexdigest()}
    (folder/f'forge-{version}.bin').write_bytes(bundle)
    (folder/'latest.json').write_text(json.dumps(info,indent=2)+'\n')
    return html,info
if __name__=='__main__':build()
