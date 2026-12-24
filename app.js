'use strict';
const $ = s => document.querySelector(s);
const initial = structuredClone(window.PORTFOLIO_DATA || {projects: [], experience: []});
let data = structuredClone(initial), base = JSON.stringify(initial), db, tabName = 'projects', editing = null;
const editor = $('#editor'), content = $('#editor-content'), status = $('#editor-status');
const element = (tag, cls, text) => { const n = document.createElement(tag); if(cls) n.className = cls; if(text != null) n.textContent = text; return n; };
function safeURL(value) { try { const u = new URL(value); return ['https:','http:'].includes(u.protocol) ? u.href : ''; } catch { return ''; } }
function imageURL(value) { return /^(data:image\/(jpeg|png|webp);base64,|assets\/[A-Za-z0-9/_-]+\.(png|jpe?g|webp)$)/i.test(value || '') ? value : ''; }
function message(text, error=false) { status.textContent = text; status.classList.toggle('status-error', error); }
function openDB() { return new Promise((resolve,reject) => { const r = indexedDB.open('sudais-portfolio',1); r.onupgradeneeded = () => r.result.createObjectStore('site'); r.onsuccess = () => resolve(r.result); r.onerror = () => reject(r.error); }); }
function readLocal() { return new Promise((resolve,reject) => { const r = db.transaction('site').objectStore('site').get('draft'); r.onsuccess=()=>resolve(r.result); r.onerror=()=>reject(r.error); }); }
function saveLocal() { return new Promise((resolve,reject) => { if(!db) return reject(new Error('Browser storage is unavailable')); const tx=db.transaction('site','readwrite'); tx.objectStore('site').put({data,base},'draft'); tx.oncomplete=resolve; tx.onerror=()=>reject(tx.error); }); }
function render() {
  const grid=$('#project-grid'); grid.replaceChildren();
  $('#project-count').textContent = `${String(data.projects.length).padStart(2,'0')} PROJECT${data.projects.length===1?'':'S'}`;
  data.projects.forEach((p,i) => {
    const card=element('article','project-card'+(p.featured?' featured':''));
    const art=element('div','project-art'); const img=imageURL(p.image);
    if(img) { art.classList.add('has-image'); const photo=element('img'); photo.src=img; photo.alt=`${p.title} screenshot`; art.append(photo); }
    else { const mock=element('div','mock-window'); mock.setAttribute('aria-hidden','true'); const bar=element('div','mock-bar'); for(let j=0;j<3;j++) bar.append(element('i')); const body=element('div','mock-content'); body.append(element('div','mock-kicker',`PROJECT / ${String(i+1).padStart(2,'0')}`),element('div','mock-title',p.title),element('div','mock-line'),element('div','mock-line short')); const boxes=element('div','mock-boxes'); for(let j=0;j<3;j++) boxes.append(element('i')); body.append(boxes); mock.append(bar,body); art.append(mock); }
    const body=element('div','project-body'); body.append(element('div','project-kicker',p.featured?'FEATURED PROJECT':`PROJECT ${String(i+1).padStart(2,'0')}`),element('h3','',p.title),element('p','',p.description));
    const tags=element('div','tags'); (p.tags||[]).forEach(t=>tags.append(element('span','tag',t))); body.append(tags);
    const url=safeURL(p.url); if(url) { const link=element('a','project-link','View project ↗'); link.href=url; link.target='_blank'; link.rel='noopener noreferrer'; body.append(link); }
    card.append(art,body); grid.append(card);
  });
  if(!data.projects.length) grid.append(element('p','empty-state','Projects will appear here as they are added.'));
  const list=$('#experience-list'); list.replaceChildren();
  if(!data.experience.length) { const box=element('div','empty-state'); box.append(element('strong','','Experience coming soon'),element('span','','Internships, practical work, and other experience will be added here.')); list.append(box); }
  data.experience.forEach(x=>{ const item=element('article','experience-item'); item.append(element('div','micro',x.dates||'EXPERIENCE'),element('h3','',x.title),element('p','',x.organization),element('p','',x.description)); const url=safeURL(x.url); if(url){const a=element('a','project-link','Learn more ↗');a.href=url;a.target='_blank';a.rel='noopener noreferrer';item.append(a);} list.append(item); });
}
function field(form,label,name,value='',options={}) { const wrap=element('label','',label); const input=element(options.multi?'textarea':'input'); input.name=name; if(!options.multi) input.type=options.type||'text'; if(options.required) input.required=true; if(options.max) input.maxLength=options.max; if(options.type!=='file') input.value=value||''; if(options.placeholder) input.placeholder=options.placeholder; if(options.accept) input.accept=options.accept; wrap.append(input); form.append(wrap); return input; }
function small(text,fn,cls='') { const b=element('button','small-btn '+cls,text); b.type='button'; b.addEventListener('click',fn); return b; }
function setTab(name) { tabName=name; editing=null; message(''); document.querySelectorAll('[data-tab]').forEach(b=>b.classList.toggle('active',b.dataset.tab===name)); if(name==='publish') renderPublish(); else renderEditor(); }
function renderEditor() {
  content.replaceChildren(); const list=element('div','editor-list');
  data[tabName].forEach((entry,index)=>{const row=element('div','editor-row'); const actions=element('div','row-actions'); actions.append(small('Edit',()=>{editing=index;renderEditor();}),small('Delete',async()=>{if(!confirm(`Delete ${entry.title} from this draft?`))return; data[tabName].splice(index,1); await persist('Entry removed from draft.'); editing=null;renderEditor();},'danger'));row.append(element('strong','',entry.title),actions);list.append(row);});
  if(list.childElementCount) content.append(list);
  const entry=editing===null?{}:data[tabName][editing]; const form=element('form','editor-form');
  form.append(element('h3','',`${editing===null?'Add':'Edit'} ${tabName==='projects'?'project':'experience'}`));
  field(form,'Title','title',entry.title,{required:true,max:100});
  if(tabName==='experience') {field(form,'Organization','organization',entry.organization,{required:true,max:120});field(form,'Dates','dates',entry.dates,{placeholder:'e.g. Jun 2026 – Aug 2026',max:80});}
  field(form,'Description','description',entry.description,{multi:true,required:true,max:1200});
  field(form,'Link (optional)','url',entry.url,{type:'url',placeholder:'https://github.com/...'});
  let imageInput, featured;
  if(tabName==='projects') { field(form,'Technologies (comma separated)','tags',(entry.tags||[]).join(', '),{max:160}); imageInput=field(form,'Screenshot (optional)','image','',{type:'file',accept:'image/jpeg,image/png,image/webp'}); form.append(element('p','editor-help','JPEG, PNG or WebP, up to 8 MB. Images are resized for publishing.')); const label=element('label','check-label');featured=element('input');featured.type='checkbox';featured.checked=!!entry.featured;label.append(featured,document.createTextNode('Feature this project'));form.append(label); }
  const submit=element('button','primary',editing===null?'Add to draft':'Save changes');submit.type='submit'; form.append(submit);
  if(editing!==null) form.append(small('Cancel editing',()=>{editing=null;renderEditor();}));
  form.addEventListener('submit',async e=>{e.preventDefault(); const f=new FormData(form); const url=String(f.get('url')||'').trim(); if(url&&!safeURL(url)){message('Enter a valid HTTP or HTTPS link.',true);return;} const next={id:entry.id||crypto.randomUUID(),title:String(f.get('title')).trim(),description:String(f.get('description')).trim(),url:safeURL(url)}; if(!next.title||!next.description){message('Title and description are required.',true);return;} try { if(tabName==='projects'){ next.tags=String(f.get('tags')||'').split(',').map(t=>t.trim()).filter(Boolean).slice(0,10);next.featured=featured.checked;next.image=entry.image||''; if(imageInput.files[0]) next.image=await resizeImage(imageInput.files[0]); } else {next.organization=String(f.get('organization')).trim();next.dates=String(f.get('dates')).trim();} if(editing===null)data[tabName].push(next);else data[tabName][editing]=next; await persist('Saved to this browser. Publish when ready.');editing=null;renderEditor(); } catch(err){message(err.message,true);} });
  content.append(form);
}
async function persist(ok) { render(); try {await saveLocal();message(ok);} catch {message('Changes are visible for this session, but browser storage could not be saved. Download a backup.',true);} }
function resizeImage(file) { return new Promise((resolve,reject)=>{ if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>8*1024*1024){reject(new Error('Choose a JPEG, PNG or WebP under 8 MB.'));return;} const url=URL.createObjectURL(file), img=new Image(); img.onload=()=>{try{const scale=Math.min(1,1400/Math.max(img.width,img.height));const c=document.createElement('canvas');c.width=Math.round(img.width*scale);c.height=Math.round(img.height*scale);c.getContext('2d').drawImage(img,0,0,c.width,c.height);resolve(c.toDataURL('image/jpeg',.82));}catch{reject(new Error('Could not resize image.'));}finally{URL.revokeObjectURL(url);}};img.onerror=()=>{URL.revokeObjectURL(url);reject(new Error('Could not read image.'));};img.src=url;}); }
function downloadBackup() { const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'}); const url=URL.createObjectURL(blob); const a=element('a');a.href=url;a.download='portfolio-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000); }
function validateBackup(obj) { if(!obj||!Array.isArray(obj.projects)||!Array.isArray(obj.experience)) throw new Error('Invalid portfolio backup.'); const clean=(e,project)=>{if(!e||typeof e.title!=='string'||typeof e.description!=='string')throw new Error('Invalid entry in backup.');return {id:typeof e.id==='string'?e.id:crypto.randomUUID(),title:e.title.slice(0,100),description:e.description.slice(0,1200),url:safeURL(e.url),...(project?{tags:Array.isArray(e.tags)?e.tags.filter(t=>typeof t==='string').slice(0,10):[],image:imageURL(e.image),featured:!!e.featured}:{organization:String(e.organization||'').slice(0,120),dates:String(e.dates||'').slice(0,80)})};}; return {projects:obj.projects.map(e=>clean(e,true)),experience:obj.experience.map(e=>clean(e,false))}; }
function renderPublish() {
  content.replaceChildren(); const form=element('form','editor-form'); form.append(element('h3','','Publish to GitHub Pages'),element('p','editor-help','Publish updates to site-data.js in your repository. Use a fine-grained token limited to this repository with Contents read and write access. The token is held only while publishing.'));
  field(form,'Repository owner','owner','sudaiscodes-git',{required:true});field(form,'Repository name','repo','sudais-portfolio',{required:true});field(form,'Branch','branch','main',{required:true});const token=field(form,'GitHub token','token','',{type:'password',required:true});token.autocomplete='off';
  const submit=element('button','primary','Publish changes');submit.type='submit';form.append(submit);
  const actions=element('div','publish-actions');actions.append(small('Download backup',downloadBackup));const file=element('input');file.type='file';file.accept='application/json,.json';file.hidden=true;actions.append(small('Import backup',()=>file.click()),file);file.addEventListener('change',async()=>{try{if(!file.files[0])return;const next=validateBackup(JSON.parse(await file.files[0].text()));if(!confirm('Replace the current draft with this backup?'))return;data=next;await persist('Backup imported.');}catch(err){message(err.message,true);}finally{file.value='';}});form.append(actions);content.append(form);
  form.addEventListener('submit',async e=>{e.preventDefault();const f=new FormData(form);const owner=String(f.get('owner')).trim(),repo=String(f.get('repo')).trim(),branch=String(f.get('branch')).trim(),key=String(f.get('token')).trim();if(!/^[\w.-]+$/.test(owner)||!/^[\w.-]+$/.test(repo)){message('Invalid repository details.',true);return;} if(!confirm(`Publish all current portfolio entries to ${owner}/${repo} on ${branch}?`))return;submit.disabled=true;message('Publishing…'); const headers={Accept:'application/vnd.github+json',Authorization:`Bearer ${key}`,'X-GitHub-Api-Version':'2022-11-28'}; const endpoint=`https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/site-data.js`;try{const r=await fetch(endpoint+'?ref='+encodeURIComponent(branch),{headers});if(!r.ok)throw new Error(`GitHub read failed (${r.status}). Check repository, branch and token permissions.`);const remote=await r.json();const bytes=Uint8Array.from(atob(remote.content.replace(/\s/g,'')),c=>c.charCodeAt(0));const source=new TextDecoder().decode(bytes);const match=source.match(/^\s*window\.PORTFOLIO_DATA\s*=\s*([\s\S]*?);\s*$/);if(!match)throw new Error('Remote site-data.js has an unexpected format.');const remoteData=JSON.stringify(JSON.parse(match[1]));if(remoteData!==base)throw new Error('The published data changed since this draft was loaded. Reload the site and import your backup before publishing.');const js='window.PORTFOLIO_DATA = '+JSON.stringify(data,null,2).replace(/</g,'\\u003c')+';\n';const encoded=new TextEncoder().encode(js);let binary='';for(let i=0;i<encoded.length;i+=8192)binary+=String.fromCharCode(...encoded.subarray(i,i+8192));const put=await fetch(endpoint,{method:'PUT',headers:{...headers,'Content-Type':'application/json'},body:JSON.stringify({message:'Update portfolio content',content:btoa(binary),sha:remote.sha,branch})});if(!put.ok)throw new Error(`GitHub publish failed (${put.status}).`);base=JSON.stringify(data);await saveLocal().catch(()=>{});message('Published to GitHub. Pages may take a minute to refresh.');}catch(err){message(err.message,true);}finally{token.value='';submit.disabled=false;}});
}
$('#manage').addEventListener('click',()=>{setTab('projects');editor.showModal();});$('#close-editor').addEventListener('click',()=>editor.close());editor.addEventListener('close',()=>{content.querySelectorAll('input[type=password]').forEach(i=>i.value='');});document.querySelectorAll('[data-tab]').forEach(b=>b.addEventListener('click',()=>setTab(b.dataset.tab)));
render();
(async()=>{
  try {
    db=await openDB();
    const draft=await readLocal();
    if(!draft || !draft.data) return;
    const publishedBase=JSON.stringify(initial);
    const unchanged=draft.base && JSON.stringify(validateBackup(draft.data))===JSON.stringify(validateBackup(JSON.parse(draft.base)));
    if(draft.base!==publishedBase && unchanged) return;
    data=validateBackup(draft.data);
    base=draft.base||publishedBase;
    render();
  } catch { /* The published site remains available without local storage. */ }
})();
