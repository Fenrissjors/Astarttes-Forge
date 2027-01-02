// Original, high-contrast cutouts for reliable offline printing at 9–12 mm.
// All coordinates are local constants. No imported strings enter an SVG.
const forgeInsignia=(()=>{
  const path=d=>'<path fill-rule="evenodd" d="'+d+'"/>';
  const mirror=d=>path(d)+'<g transform="translate(64 0) scale(-1 1)">'+path(d)+'</g>';
  const wing=mirror('M24 24 4 14 7 22 24 29Z M23 32 8 26 12 33 23 37Z M23 40 14 37 22 47Z');
  const blade=path('M32 5 37 15 34 39H42V44H34V54H30V44H22V39H30L27 15Z');
  const skull=path('M20 24 24 18H40L44 24V35L39 38V45H35V40H33V45H31V40H29V45H25V38L20 35Z M23 26 30 29 28 33 23 31Z M41 26 34 29 36 33 41 31Z M32 32 30 37H34Z');
  const shapes={
    'generic-astartes':wing+path('M25 14H39L34 20 39 23 36 37 40 52 32 46 24 52 28 37 25 23 30 20Z'),
    'space-wolves':path('M9 10 24 18 42 13 38 22 44 29 59 34 53 43 40 42 47 49 32 46 24 55 21 43 11 47 16 34 6 36 16 25Z M28 26 38 27 35 31Z M49 35 55 36 52 39Z'),
    'blood-angels':wing+path('M32 8Q28 22 24 32Q19 49 32 53Q45 49 40 32Z M27 34Q25 44 32 48Q24 47 27 34Z'),
    'dark-angels':wing+blade,
    'black-templars':path('M16 7H48L38 26 57 16V48L38 38 48 57H16L26 38 7 48V16L26 26Z'),
    'ultramarines':path('M8 12H26V18H22V33Q22 45 32 45Q42 45 42 33V18H38V12H56V18H52V34Q52 54 32 54Q12 54 12 34V18H8Z'),
    'imperial-fists':path('M12 18H20V32H12Z M22 12H30V30H22Z M32 10H40V30H32Z M42 14H50V30H42Z M12 35 21 33H38L33 40H26V43H35L43 32H52L47 45 42 48V55H21V49L12 42Z'),
    'iron-hands':path('M10 19H17V34H19V11H26V31H28V7H35V31H37V10H44V33H46V18H53V40L44 51V56H22V52L10 42Z M24 36H40V46H24Z'),
    'white-scars':path('M34 6H49L34 26H48L17 58 26 35H13Z'),
    'raven-guard':mirror('M30 28 12 8 5 9 12 24 23 32 9 27 16 37 25 40 20 47 30 43Z')+path('M28 20 34 16 43 22 35 23 33 37 39 55 32 51 25 55 31 37Z'),
    'salamanders':path('M10 11 25 19 39 10 38 19 50 21 57 33 49 38 40 32 29 35 38 42 49 41 38 51 25 55 10 43 16 40 7 28 18 29Z M27 24 39 24 33 29Z'),
    deathwatch:mirror('M20 8H31V17H27V47H31V56H20V50H23V14H20Z M8 22H19V26H8Z M8 30H19V34H8Z M8 38H19V42H8Z')+'<rect x="18" y="16" width="28" height="31" fill="#121923"/>'+skull,
    necrons:mirror('M8 12 28 19V24L14 20V35L23 43V50L8 38Z M19 26 28 30V36L19 32Z')+path('M32 5 38 11 32 17 26 11Z M30 20H34V58H30Z'),
    orks:mirror('M6 17 21 12 31 20V32L25 39 15 37Z M13 22 26 25 23 31 17 29Z M5 32 17 44 22 40 26 46 31 41V55L12 50Z'),
    tyranids:mirror('M28 7 14 23 18 39 5 29 13 47 28 54 23 27Z M27 22 31 18V45L28 38Z')+path('M32 5 37 13 32 18 27 13Z M27 47H37L32 60Z')
  };
  return key=>{
    const mark=Object.hasOwn(shapes,key)?shapes[key]:shapes['generic-astartes'];
    const svg='<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 64 64" fill="#fff5db"><rect x="1" y="1" width="62" height="62" rx="12" fill="#121923" stroke="#dfc585" stroke-width="2"/>'+mark+'</svg>';
    return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
  };
})();
function forgeLocalEmblem(entry,unit){
  const meta=state.importedMeta||{};
  const faction=window.ASTARTES_FACTION_LIBRARY?.detect?.({catalogue:meta.catalogue,faction:meta.faction})?.id||state.factionKey;
  if(faction==='tau-empire'||faction==='leagues-of-votann'||faction==='genestealer-cults')return '';
  const key=faction&&faction!=='adeptus-astartes'?faction:forgeFrameFor(entry,unit)?.key||artworkChapterKeyForEntry(entry,unit);
  return '<img class="chapter-emblem-image" width="48" height="48" src="'+forgeInsignia(key)+'" alt="'+escapeHtml(key.replace(/-/g,' '))+'">';
}
