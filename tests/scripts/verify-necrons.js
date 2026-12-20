// Run from the repository root with Node.js. Exercise the registry and import
// hooks with parsed metadata, independent of browser XML and layout APIs.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const hooks = [];
const context = vm.createContext({
  state: {importedUnits: []},
  addEventListener(event, callback) {
    if (event === 'DOMContentLoaded') hooks.push(callback);
  },
  applyImportedRoster(data) {
    context.state.importedMeta = data;
    context.state.importedUnits = data.units;
  },
  factionNameFor: () => 'Adeptus Astartes',
  canUseArtworkPrintPage: () => true,
  canUseAdaptiveDatasheetArtwork: () => true
});
context.window = context;
const html = fs.readFileSync('index.html', 'utf8');
for (const [,path] of html.matchAll(/<script src="(src\/libraries\/[^"]+)"/g)) {
  if (/chapter-library|chapter-visual-registry|factions\/.*registry/.test(path))
    vm.runInContext(fs.readFileSync(path, 'utf8'), context, {filename:path});
}
// Only invoke the chapter library import hook. Other hooks require a DOM.
hooks[0]();
const library = context.ASTARTES_FACTION_LIBRARY;
for (const input of [{catalogue:'Xenos - Necrons'}, {faction:'NECRONS'},
                     {categories:['Faction: Necrons']}, {catalogue:'Necrons'}])
  assert.equal(library.detect(input)?.id, 'necrons');
assert.equal(library.detect({tags:['Anti-Necrons']}), null);
assert.equal(context.ASTARTES_CHAPTER_VISUAL_REGISTRY.frameAsset('necrons'), '');
for (const [id,label] of [['necrons','Necrons'],['orks','Orks'],['tyranids','Tyranids'],
                          ['adeptus-astartes','Adeptus Astartes'],['necrons','Necrons']]) {
  context.applyImportedRoster({catalogue:label, units:[{tags:['Faction: '+label]}]});
  assert.equal(context.ASTARTES_ACTIVE_FACTION(), id);
  assert.equal(context.factionNameFor({}), label);
  assert.equal(context.canUseArtworkPrintPage(), id !== 'necrons');
  assert.equal(context.canUseAdaptiveDatasheetArtwork(), id !== 'necrons');
  if (id !== 'adeptus-astartes') assert.equal(context.state.theme.chapter, id);
}
console.log('PASS: Necrons detection, faction switching, labels, palette and artwork gating');
