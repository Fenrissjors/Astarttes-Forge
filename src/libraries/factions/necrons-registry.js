/* v4.2 preview. Roster facts and keywords come from New Recruit.
 * Register before app.js snapshots the visual registry. */
(function(global){
  'use strict';
  const id='necrons';
  const name='Necrons';
  const theme={
    primary:'#163c33', accent:'#23712d', paper:'#eff3ea', ink:'#131e1a',
    pattern:'chapter', chapter:id, decorations:false, decorationIntensity:0,
    emblem:false, weathering:false, bannerDepth:false, illustrations:false,
    watermark:false
  };
  const printSurface='#deebe0';
  global.ASTARTES_FACTION_LIBRARY.factions[id]={
    id, name, family:'xenos', chapterSystem:false, presentationFallback:id,
    cataloguePatterns:[/^(?:xenos\s*[-–—]\s*)?necrons$/i],
    factionPatterns:[/^necrons$/i],
    categoryPatterns:[/^faction:\s*necrons$/i],
    presentation:Object.freeze({...theme,id,chapterSurface:printSurface})
  };
  global.ASTARTES_CHAPTER_VISUAL_REGISTRY.profiles[id]={
    id,name,aliases:[name,'Xenos - Necrons'],theme,printSurface,
    emblem:{remoteFile:'',local:''},
    artwork:{frameReady:false,candidateFrame:false,a4Frame:'',validationStatus:'PENDING'}
  };
})(window);
