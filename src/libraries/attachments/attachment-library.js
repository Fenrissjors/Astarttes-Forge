(function(global){
  const aliases = Object.freeze({
    // Keep this table for spelling variants only. Eligibility itself comes from New Recruit.
    '1st company task force':'first company task force'
  });
  function normalize(value=''){
    return String(value||'')
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g,'')
      .replace(/\u00a0/g,' ')
      .toLowerCase()
      .replace(/&/g,' and ')
      .replace(/\bthe\b/g,' ')
      .replace(/[^a-z0-9]+/g,' ')
      .replace(/\s+/g,' ')
      .trim();
  }
  function canonical(value=''){
    const key=normalize(value);
    return aliases[key] || key;
  }
  function parseDescription(text=''){
    const source=String(text||'').replace(/\r/g,'').replace(/\u00a0/g,' ');
    const marker=/this model can be attached to the following units\s*:/i;
    const match=marker.exec(source);
    if(!match){
      // Some New Recruit profiles put eligible hosts on one labelled line.
      const line=source.split('\n').find(row=>/(?:support:\s*can join|leader of|attachable to|attach target \(optional\):)/i.test(row.replace(/\*/g,'')));
      if(!line)return [];
      const names=line.replace(/\*{2}|\^{2}/g,'').replace(/^.*?(?:support:\s*can join|leader of|attachable to|attach target \(optional\):)\s*/i,'').replace(/\s+units only[.]?$/i,'').trim();
      return names?parseDescription('This model can be attached to the following units: '+names):[];
    }
    const tail=source.slice(match.index+match[0].length);
    const out=[];
    for(const raw of tail.split('\n')){
      const line=raw.replace(/^[\s■•▪◼◆●➤►*-]+/,'').trim();
      if(!line) {
        if(out.length) break;
        continue;
      }
      if(/^(you can attach|if you do|unless otherwise|before the battle)/i.test(line)) break;
      // New Recruit can put several hosts on one line. Keep commas inside
      // parenthesised qualifiers and do not assume any faction's unit suffixes.
      let depth=0, start=0;
      for(let i=0;i<=line.length;i++){
        if(line[i]==='(') depth++;
        if(line[i]===')' && depth) depth--;
        if(i===line.length || (line[i]===',' && !depth)){
          const name=line.slice(start,i).replace(/^[\s■•▪◼◆●➤►*-]+/,'').trim();
          if(canonical(name)) out.push(name);
          start=i+1;
        }
      }
    }
    return [...new Map(out.map(name=>[canonical(name),name])).values()];
  }
  function matches(eligibleName, unitName){
    return canonical(eligibleName)===canonical(unitName);
  }
  global.ATTACHMENT_LIBRARY=Object.freeze({version:'2.5.0-attachment-profiles',normalize,canonical,parseDescription,matches});
})(window);
