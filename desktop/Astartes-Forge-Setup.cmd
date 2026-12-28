@echo off
setlocal EnableExtensions DisableDelayedExpansion
title Astartes Forge Beta - Windows 64-bit
set "REPO=Fenrissjors/Astarttes-Forge"
set "GH_HOST=github.com"
set "DIR=%LOCALAPPDATA%\AstartesForgeSetup"
echo Astartes Forge Beta 4.3.0 - eenmalige installatie voor de beheerder
echo Deze setup gebruikt GitHub CLI en Node.js. Ontbrekende tools worden via winget geinstalleerd.
echo De setup maakt zo nodig een lokale updatesleutel en een GitHub Actions-secret aan.
echo Hierna start een lege buildcommit op beta. De installatie kan 10-40 minuten duren.
echo De installer wordt opgehaald uit de release desktop-beta van %REPO%.
choice /C JN /M "Doorgaan"
if errorlevel 2 exit /b 0
if not exist "%DIR%" mkdir "%DIR%"
cd /d "%DIR%" || goto fail
set "PATH=%ProgramFiles%\GitHub CLI;%ProgramFiles%\nodejs;%PATH%"
where gh.exe >nul 2>nul || winget install --id GitHub.cli -e --source winget
where gh.exe >nul 2>nul || goto fail
gh auth status --hostname github.com >nul 2>nul || gh auth login --hostname github.com --web --git-protocol https
if errorlevel 1 goto fail
gh api repos/%REPO% --jq .permissions.admin > admin.txt || goto fail
findstr /x "true" admin.txt >nul || goto fail
gh api repos/%REPO%/actions/permissions --jq .enabled > enabled.txt || goto checkkeys
findstr /x "true" enabled.txt >nul || goto disabled
:checkkeys
gh secret list --repo %REPO% --json name --jq ".[].name" > secrets.txt || goto fail
gh variable list --repo %REPO% --json name --jq ".[].name" > vars.txt || goto fail
findstr /x "TAURI_SIGNING_PRIVATE_KEY" secrets.txt >nul && goto existing
findstr /x "FORGE_UPDATE_PUBKEY" vars.txt >nul && goto conflict
findstr /x "TAURI_SIGNING_PRIVATE_KEY_PASSWORD" secrets.txt >nul && goto conflict
where npx.cmd >nul 2>nul || winget install --id OpenJS.NodeJS.LTS -e --source winget
where npx.cmd >nul 2>nul || goto fail
if not exist keys mkdir keys
if not exist "keys\forge" call npx.cmd --yes @tauri-apps/cli@2 signer generate --ci -w "%DIR%\keys\forge"
if not exist "keys\forge.pub" goto fail
if not exist "keys\forge" goto fail
gh secret set TAURI_SIGNING_PRIVATE_KEY --repo %REPO% < "keys\forge" || goto fail
gh variable set FORGE_UPDATE_PUBKEY --repo %REPO% < "keys\forge.pub" || goto fail
echo Bewaar een beveiligde reservekopie van de map "%DIR%\keys". Deel deze bestanden nooit.
goto build
:existing
findstr /x "FORGE_UPDATE_PUBKEY" vars.txt >nul && goto build
if not exist "keys\forge.pub" goto conflict
echo Een geheime sleutel bestaat al, de openbare sleutel ontbreekt.
echo Herstel de openbare sleutel alleen als deze pc de oorspronkelijke sleutel heeft aangemaakt.
choice /C JN /M "Lokale openbare sleutel herstellen"
if errorlevel 2 goto conflict
gh variable set FORGE_UPDATE_PUBKEY --repo %REPO% < "keys\forge.pub" || goto fail
:build
echo Windows-build starten op de beta-branch...
set "PARENT="
set "TREE="
set "BUILD="
gh api repos/%REPO%/commits/beta --jq .sha > parent.txt || goto fail
set /p PARENT=<parent.txt
if not defined PARENT goto fail
gh api repos/%REPO%/git/commits/%PARENT% --jq .tree.sha > tree.txt || goto fail
set /p TREE=<tree.txt
if not defined TREE goto fail
gh api --method POST repos/%REPO%/git/commits -f message="Build signed Windows beta" -f tree=%TREE% -f "parents[]=%PARENT%" --jq .sha > build.txt || goto fail
set /p BUILD=<build.txt
if not defined BUILD goto fail
gh api --method PATCH repos/%REPO%/git/refs/heads/beta -f sha=%BUILD% >nul || goto fail
set "RUN="
for /L %%I in (1,1,24) do (
  timeout /t 5 /nobreak >nul
  gh api "repos/%REPO%/actions/runs?head_sha=%BUILD%" --jq ".workflow_runs[] | select(.name==\"Windows desktop beta\") | .id" > run.txt
  set /p RUN=<run.txt
  if defined RUN goto watch
)
goto fail
:watch
gh run watch %RUN% --repo %REPO% --exit-status --interval 20 || goto fail
mkdir "%BUILD%" || goto fail
gh release download desktop-beta --repo %REPO% --pattern "latest.json" --dir "%BUILD%" || goto fail
powershell.exe -NoProfile -Command "$ErrorActionPreference='Stop'; $p=Join-Path $env:DIR $env:BUILD; $m=Get-Content -Raw (Join-Path $p latest.json) | ConvertFrom-Json; if($m.version -notmatch '^[0-9]+[.][0-9]+[.][0-9]+$'){throw 'Invalid version'}; $file='Astartes-Forge-'+$m.version+'-x64-setup.exe'; gh release download desktop-beta --repo $env:REPO --pattern $file --dir $p; if($LASTEXITCODE){exit 1}; Start-Process -FilePath (Join-Path $p $file) -Wait"
if errorlevel 1 goto fail
echo De installatiewizard is afgesloten.
pause
exit /b 0
:disabled
echo GitHub Actions is uitgeschakeld. Controleer https://github.com/%REPO%/settings/actions
goto fail
:conflict
echo Onvolledige sleutelconfiguratie gevonden. Er zijn geen sleutels overschreven.
:fail
echo Installatie gestopt. Controleer de melding hierboven en https://github.com/%REPO%/actions
pause
exit /b 1
