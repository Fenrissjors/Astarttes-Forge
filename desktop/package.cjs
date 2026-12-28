const fs=require('node:fs'),path=require('node:path');
const dir='src-tauri/target/release/bundle/nsis';
const {version}=require('../src-tauri/tauri.conf.json');
const installers=fs.readdirSync(dir).filter(x=>x.endsWith('-setup.exe'));
if(installers.length!==1)throw Error('Expected exactly one NSIS setup');
const exe=path.join(dir,installers[0]);
const name='Astartes-Forge-'+version+'-x64-setup.exe';
fs.mkdirSync('release');
fs.copyFileSync(exe,'release/'+name);
if(process.env.FORGE_UPDATE_PUBKEY){
  const signature=fs.readFileSync(exe+'.sig','utf8').trim();
  if(!signature)throw Error('Missing update signature');
  fs.copyFileSync(exe+'.sig','release/'+name+'.sig');
  const url='https://github.com/Fenrissjors/Astarttes-Forge/releases/download/desktop-beta/'+name;
  fs.writeFileSync('release/latest.json',JSON.stringify({version,notes:'Astartes Forge Beta '+version,pub_date:new Date().toISOString(),platforms:{'windows-x86_64':{url,signature}}},null,2));
}
