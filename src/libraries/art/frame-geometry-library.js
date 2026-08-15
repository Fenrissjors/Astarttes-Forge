(function(){
  const CONTRACT='artwork-geometry-px-v1';
  const MASTER='blood-angels-master-skeleton-v1';
  const MASTER_CHAPTER='blood-angels';
  const geometries=Object.freeze({
    'space-wolves': Object.freeze({"titleBoxPx":{"x":380,"y":259,"width":1714,"height":180},"canvasPx":{"width":2480,"height":3508},"titlePaddingPx":{"top":21,"right":76,"bottom":21,"left":76},"titleTypography":{"maxTitlePt":15.0,"minTitlePt":8.5,"kickerPt":6.5,"pointsPt":9.0,"singleLine":true},"panelBoxPx":{"x":292,"y":598,"width":1896,"bottom":3490}}),
    'ultramarines': Object.freeze({"titleBoxPx":{"x":380,"y":259,"width":1714,"height":180},"canvasPx":{"width":2480,"height":3508},"titlePaddingPx":{"top":21,"right":76,"bottom":21,"left":76},"titleTypography":{"maxTitlePt":15.0,"minTitlePt":8.5,"kickerPt":6.5,"pointsPt":9.0,"singleLine":true},"panelBoxPx":{"x":292,"y":598,"width":1896,"bottom":3490}}),
    'blood-angels': Object.freeze({"titleBoxPx":{"x":380,"y":259,"width":1714,"height":180},"canvasPx":{"width":2480,"height":3508},"titlePaddingPx":{"top":21,"right":76,"bottom":21,"left":76},"titleTypography":{"maxTitlePt":15.0,"minTitlePt":8.5,"kickerPt":6.5,"pointsPt":9.0,"singleLine":true},"panelBoxPx":{"x":292,"y":598,"width":1896,"bottom":3490}}),
    'dark-angels': Object.freeze({"titleBoxPx":{"x":380,"y":259,"width":1714,"height":180},"canvasPx":{"width":2480,"height":3508},"titlePaddingPx":{"top":21,"right":76,"bottom":21,"left":76},"titleTypography":{"maxTitlePt":15.0,"minTitlePt":8.5,"kickerPt":6.5,"pointsPt":9.0,"singleLine":true},"panelBoxPx":{"x":292,"y":598,"width":1896,"bottom":3490}}),
    'black-templars': Object.freeze({"titleBoxPx":{"x":380,"y":259,"width":1714,"height":180},"canvasPx":{"width":2480,"height":3508},"titlePaddingPx":{"top":21,"right":76,"bottom":21,"left":76},"titleTypography":{"maxTitlePt":15.0,"minTitlePt":8.5,"kickerPt":6.5,"pointsPt":9.0,"singleLine":true},"panelBoxPx":{"x":292,"y":598,"width":1896,"bottom":3490}}),
    'imperial-fists': Object.freeze({"titleBoxPx":{"x":380,"y":259,"width":1714,"height":180},"canvasPx":{"width":2480,"height":3508},"titlePaddingPx":{"top":21,"right":76,"bottom":21,"left":76},"titleTypography":{"maxTitlePt":15.0,"minTitlePt":8.5,"kickerPt":6.5,"pointsPt":9.0,"singleLine":true},"panelBoxPx":{"x":292,"y":598,"width":1896,"bottom":3490}})
  });
  function pxToMmX(px,canvas=2480){ return Number(px||0)/canvas*210; }
  function pxToMmY(px,canvas=3508){ return Number(px||0)/canvas*297; }
  function boxToMm(box,canvas={width:2480,height:3508}){ if(!box) return null; return {x:pxToMmX(box.x,canvas.width),y:pxToMmY(box.y,canvas.height),width:pxToMmX(box.width,canvas.width),height:pxToMmY(box.height,canvas.height)}; }
  function resolve(chapter=''){ const key=String(chapter||'').toLowerCase().trim().replace(/\s+/g,'-'); return geometries[key]||null; }
  function manifestPath(chapter=''){ const key=String(chapter||'').toLowerCase().trim().replace(/\s+/g,'-'); return geometries[key]?`assets/art/${key}/frames/frame-manifest.json`:''; }
  window.ASTARTES_FRAME_GEOMETRY_LIBRARY={version:'3.0.56',contract:CONTRACT,master:MASTER,masterChapter:MASTER_CHAPTER,geometries,resolve,manifestPath,boxToMm,pxToMmX,pxToMmY};
})();
