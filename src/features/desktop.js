(() => {
  const api=window.__TAURI__;
  if (!api) return;
  const invoke=api.core.invoke;
  const panel=document.createElement('div');
  panel.className='beta-update';
  panel.innerHTML='<small role="status" aria-live="polite"></small> <button type="button">Check updates</button>';
  document.querySelector('.points-box').before(panel);
  const label=panel.querySelector('small'), button=panel.querySelector('button');
  let ready=false;
  async function check(install=false) {
    if(button.disabled)return;
    button.disabled=true;
    label.textContent=install?'Installing signed update…':'Checking beta…';
    try {
      const result=await invoke('beta_update',{install});
      ready=!['current','unconfigured'].includes(result);
      label.textContent=ready?'Beta '+result+' available':result==='current'?'Up to date':'Update signing not configured';
    } catch {
      label.textContent=install?'Update failed. Current version kept.':'Could not reach the beta feed';
      ready=false;
    } finally {
      button.disabled=false;
      button.textContent=ready?'Update and restart':'Check updates';
    }
  }
  button.addEventListener('click',()=>check(ready));
  async function openRoster(){
    try {
      const data=await invoke('take_roster');
      if(!data)return;
      const bytes=Uint8Array.from(atob(data.data),c=>c.charCodeAt(0));
      await handleNewRecruitImport({target:{files:[new File([bytes],data.name)]}});
    } catch {setImportStatus('Unable to open the roster file.','error');}
  }
  api.event.listen('roster-ready',openRoster).then(openRoster).catch(openRoster);
  check();
})();
