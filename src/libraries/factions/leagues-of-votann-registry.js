/* Leagues of Votann. Roster facts and keywords come from New Recruit.
 * Register before app.js snapshots the visual registry. */
(function(global){
  'use strict';
  const id='leagues-of-votann';
  const name='Leagues of Votann';
  const theme={
    primary:'#27434c', accent:'#a74120', paper:'#f6f2e7', ink:'#202932',
    pattern:'chapter', chapter:id, decorations:false, decorationIntensity:0,
    emblem:false, weathering:false, bannerDepth:false, illustrations:false,
    watermark:false
  };
  const printSurface='#e6e5da';
  global.ASTARTES_FACTION_LIBRARY.factions[id]={
    id, name, family:'xenos', chapterSystem:false, presentationFallback:id,
    cataloguePatterns:[/^(?:xenos\s*[-–—]\s*)?leagues\s+of\s+votann$/i],
    factionPatterns:[/^leagues\s+of\s+votann$/i],
    categoryPatterns:[/^faction:\s*leagues\s+of\s+votann$/i],
    presentation:Object.freeze({...theme,id,chapterSurface:printSurface})
  };
  global.ASTARTES_CHAPTER_VISUAL_REGISTRY.profiles[id]={
    id,name,aliases:[name,'Xenos - Leagues of Votann'],theme,printSurface,
    emblem:{remoteFile:'',local:''},
    artwork:{frameReady:false,candidateFrame:false,a4Frame:'',validationStatus:'PENDING'}
  };
})(window);
