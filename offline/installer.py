"""One-time in-place upgrade for the original Windows offline installer."""
from build import original,build,folder,version
import json,hashlib,base64,sys
from pathlib import Path
assert version=='4.3.1'
old=original()
html,info=build()
def encode(obj):
    return json.dumps(obj,ensure_ascii=True).replace('<',r'\u003c')
boot='''<!doctype html><html lang="en"><meta charset="utf-8"><title>Astartes Forge Offline</title>
<body style="background:#111722;color:white;font:16px system-ui"><p>Starting Astartes Forge…</p>
<script>window.forgeBase=%s;
window.forgeOriginal=%s;
window.forgeCurrent=%s;
%s
</script></body></html>'''%(encode(info),encode(old),encode(html),(folder/'updater.js').read_text())
assert boot.count('</script>')==1
payload=boot.encode()
digest=lambda data:hashlib.sha256(data).hexdigest()
setup=r'''@echo off
setlocal EnableExtensions DisableDelayedExpansion
title Astartes Forge Offline - 4.3.1
set "AF_HOME=%LOCALAPPDATA%\AstartesForgeOffline\4.3.0"
set "AF_UPDATE=%~f0"
echo Astartes Forge Offline 4.3.1
echo Sluit eerst alle vensters van Astartes Forge.
echo De bestaande snelkoppeling, profielen en artwork blijven behouden.
echo Bij het starten wordt via GitHub gecontroleerd op nieuwe versies.
echo Je kiest zelf of je een beschikbare update wilt installeren.
choice /C JN /M "Nu bijwerken"
if errorlevel 2 exit /b 0
powershell.exe -NoProfile -Command "$ErrorActionPreference='Stop'; $homeDir=$env:AF_HOME; $page=Join-Path $homeDir 'index.html'; $backup=Join-Path $homeDir 'index-before-431.html'; $tmp=Join-Path $homeDir ([guid]::NewGuid().ToString()+'.tmp'); if(!(Test-Path -LiteralPath $page)){throw 'De bestaande offline installatie ontbreekt.'}; $old=(Get-FileHash -LiteralPath $page -Algorithm SHA256).Hash; if($old -eq 'NEW_SHA'){Write-Host 'De updater is al aanwezig.';exit 0}; if($old -ne 'OLD_SHA'){throw 'Onbekende versie. Uit veiligheid is niets overschreven.'}; if(Test-Path -LiteralPath $backup){throw 'Er bestaat al een reservekopie. Niets gewijzigd.'}; $reader=[IO.File]::OpenText($env:AF_UPDATE); try{while(($line=$reader.ReadLine()) -ne $null){if($line -eq '::FORGE_HTML'){break}}; $data=[Convert]::FromBase64String($reader.ReadToEnd())}finally{$reader.Dispose()}; try{[IO.File]::WriteAllBytes($tmp,$data); if((Get-FileHash -LiteralPath $tmp -Algorithm SHA256).Hash -ne 'NEW_SHA'){throw 'Download niet compleet.'}; [IO.File]::Replace($tmp,$page,$backup)}finally{if(Test-Path -LiteralPath $tmp){Remove-Item -LiteralPath $tmp}}"
if errorlevel 1 (
echo Update gestopt. Controleer de melding hierboven.
pause
exit /b 1
)
echo Gereed. Open Astartes Forge Offline via je bestaande snelkoppeling.
echo Je vindt Updates naast de puntenteller.
pause
exit /b 0
::FORGE_HTML
'''.replace('OLD_SHA',digest(old.encode())).replace('NEW_SHA',digest(payload)).replace('\n','\r\n').encode()
with Path(sys.argv[1]).open('wb') as f:
    f.write(setup)
    for i in range(0,len(payload),3072):f.write(base64.b64encode(payload[i:i+3072])+b'\r\n')
print(digest(old.encode()),digest(payload))
