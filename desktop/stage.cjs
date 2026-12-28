const fs=require('node:fs'),path=require('node:path');
process.chdir(path.join(__dirname,'..'));
const config=require('../src-tauri/tauri.conf.json');
const version=config.version;
if(!fs.readFileSync('index.html','utf8').includes('v'+version+' Beta') ||
   !fs.readFileSync('src/core/app.js','utf8').includes("'"+version+"-beta'"))throw Error('Release version mismatch');
fs.rmSync('dist',{recursive:true,force:true});
fs.mkdirSync('dist');
for(const item of ['assets','src','index.html'])fs.cpSync(item,'dist/'+item,{recursive:true});
for(const [,p] of fs.readFileSync('dist/index.html','utf8').matchAll(/(?:src|href)="((?:assets|src)\/[^"]+)"/g))fs.accessSync('dist/'+p);
console.log('Staged Beta '+version);
