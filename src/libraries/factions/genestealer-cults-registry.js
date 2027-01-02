/* Genestealer Cults. Roster facts and keywords come from New Recruit.
 * Register before app.js snapshots the visual registry. */
(function(global){
  'use strict';
  const id='genestealer-cults';
  const name='Genestealer Cults';
  const theme={
    primary:'#483657', accent:'#a34426', paper:'#f6f1e9', ink:'#24202c',
    pattern:'chapter', chapter:id, decorations:false, decorationIntensity:0,
    emblem:false, weathering:false, bannerDepth:false, illustrations:false,
    watermark:false
  };
  const printSurface='#e8e2eb';
  global.ASTARTES_FACTION_LIBRARY.factions[id]={
    id, name, family:'xenos', chapterSystem:false, presentationFallback:id,
    cataloguePatterns:[/^(?:xenos\s*[-–—]\s*)?genestealer\s+cults$/i],
    factionPatterns:[/^genestealer\s+cults$/i],
    categoryPatterns:[/^faction:\s*genestealer\s+cults$/i],
    presentation:Object.freeze({...theme,id,chapterSurface:printSurface})
  };
  global.ASTARTES_CHAPTER_VISUAL_REGISTRY.profiles[id]={
    id,name,aliases:[name,'Xenos - Genestealer Cults'],theme,printSurface,
    emblem:{remoteFile:'',local:''},
    artwork:{frameReady:false,candidateFrame:false,a4Frame:'',validationStatus:'PENDING'}
  };
})(window);
