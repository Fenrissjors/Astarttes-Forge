const assert=require('node:assert/strict'), fs=require('node:fs'),vm=require('node:vm');
const {unpack,validate,newer,rotate}=require('./updater.js');
const manifest=require('./latest.json');
const bytes=fs.readFileSync(__dirname+'/forge-'+manifest.version+'.bin');
(async()=>{
  assert(newer('4.3.10','4.3.9'));assert(!newer('4.3.1','4.4.0'));
  assert.throws(()=>validate({...manifest,version:'../invalid'}));
  assert.throws(()=>validate({...manifest,channel:'other'}));
  const html=await unpack(bytes,manifest);
  for(const [,js] of html.matchAll(/<script>([\s\S]*?)<\/script>/g))new vm.Script(js);
  await assert.rejects(unpack(bytes.subarray(5),manifest),/Checksum/);
  const old={active:'4.3.1',previous:'4.3.0'};
  assert.deepEqual(rotate(rotate(old,'4.3.2'),'4.3.1'),{active:'4.3.1',previous:'4.3.2'});
  console.log('PASS package, scripts, version ordering, corruption, channel checks and rollback');
})()
