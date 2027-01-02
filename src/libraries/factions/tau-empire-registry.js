/* T’au Empire. Roster facts and keywords come from New Recruit.
 * Register before app.js snapshots the visual registry. */
(function(global){
  'use strict';
  const id='tau-empire';
  const name="T'au Empire";
  const theme={
    primary:'#234553', accent:'#a25319', paper:'#f7f4ec', ink:'#192229',
    pattern:'chapter', chapter:id, decorations:false, decorationIntensity:0,
    emblem:false, weathering:false, bannerDepth:false, illustrations:false,
    watermark:false
  };
  const printSurface='#efeae0';
  global.ASTARTES_FACTION_LIBRARY.factions[id]={
    id, name, family:'xenos', chapterSystem:false, presentationFallback:id,
    cataloguePatterns:[/^(?:xenos\s*[-–—]\s*)?t['’‘ʼ]?au\s+empire$/i],
    factionPatterns:[/^t['’‘ʼ]?au\s+empire$/i],
    categoryPatterns:[/^faction:\s*t['’‘ʼ]?au\s+empire$/i],
    presentation:Object.freeze({...theme,id,chapterSurface:printSurface})
  };
  global.ASTARTES_CHAPTER_VISUAL_REGISTRY.profiles[id]={
    id,name,aliases:[name,"Xenos - T'au Empire","T’au Empire","Tau Empire"],theme,printSurface,
    emblem:{remoteFile:'',local:''},
    artwork:{frameReady:false,candidateFrame:false,a4Frame:'',validationStatus:'PENDING'}
  };
})(window);
