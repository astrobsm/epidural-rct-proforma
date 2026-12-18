/* ================= RECOVERY + SAFEGUARDS ================= */
const MIRROR='epidural_rct_mirror',TOMB='epidural_rct_deleted',LASTBK='epidural_rct_lastbackup';
let found=null,autoFound=0;
const lsGet=(k,d)=>{try{const x=localStorage.getItem(k);return x?JSON.parse(x):d}catch(e){return d}};
const lsSet=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch(e){return false}};
/* second copy of every record in localStorage, so a damaged database can be rebuilt */
function mirrorSave(r){const m=lsGet(MIRROR,{});m[r.id]=JSON.parse(JSON.stringify(r));lsSet(MIRROR,m)}
function mirrorAll(){const m=lsGet(MIRROR,{});for(const r of recs)if(!m[r.id]||(m[r.id].updated||0)<(r.updated||0))m[r.id]=r;lsSet(MIRROR,m)}
function mirrorDel(id){const m=lsGet(MIRROR,{});delete m[id];lsSet(MIRROR,m);const t=lsGet(TOMB,[]);if(!t.includes(id)){t.push(id);lsSet(TOMB,t)}}
/* pull anything shaped like a patient record out of any JSON value */
function harvest(x,out,src,depth){depth=depth||0;if(!x||typeof x!=='object'||depth>5)return;
 if(Array.isArray(x)){for(const y of x)harvest(y,out,src,depth+1);return}
 if(typeof x.id==='string'&&x.v&&typeof x.v==='object'&&!Array.isArray(x.v)){const ex=out.get(x.id);if(!ex)out.set(x.id,{r:x,src:new Set([src])});else{ex.src.add(src);if((x.updated||0)>(ex.r.updated||0))ex.r=x}return}
 if(Array.isArray(x.records)){harvest(x.records,out,src,depth+1);return}
 for(const k in x)if(x[k]&&typeof x[k]==='object')harvest(x[k],out,src,depth+1)}
function idbAll(name){return new Promise(res=>{let done=false;const fin=v=>{if(!done){done=true;res(v)}};setTimeout(()=>fin([]),4000);
 try{const rq=indexedDB.open(name);rq.onupgradeneeded=()=>{try{rq.transaction.abort()}catch(e){}};rq.onerror=()=>fin([]);rq.onsuccess=()=>{const db=rq.result,names=[...db.objectStoreNames],vals=[];if(!names.length){db.close();return fin([])}
  let left=names.length;for(const n of names){try{const g=db.transaction(n,'readonly').objectStore(n).getAll();g.onsuccess=()=>{vals.push(...g.result);if(--left===0){db.close();fin(vals)}};g.onerror=()=>{if(--left===0){db.close();fin(vals)}}}catch(e){if(--left===0){db.close();fin(vals)}}}}}catch(e){fin([])}})}
async function scanBrowser(){const out=new Map();
 harvest(recs,out,'App database');
 for(const [st,label] of [[window.localStorage,'Browser storage'],[window.sessionStorage,'Session storage']]){try{for(let i=0;i<st.length;i++){const k=st.key(i);try{harvest(JSON.parse(st.getItem(k)),out,k===MIRROR?'Safety copy':label)}catch(e){}}}catch(e){}}
 try{let names=[];if(indexedDB.databases)names=(await indexedDB.databases()).map(d=>d.name).filter(Boolean);if(!names.includes(DBN))names.push(DBN);
  for(const n of names){const vals=await idbAll(n);harvest(vals,out,n===DBN?'App database':'Database '+n)}}catch(e){}
 return out}
async function walkDir(dir,out,path,depth){if(depth>5)return;for await(const [name,h] of dir.entries()){
 if(h.kind==='directory'){if(!/^(node_modules|\.git|Library|AppData|\$)/.test(name))await walkDir(h,out,path+name+'/',depth+1)}
 else if(/\.json$/i.test(name)){try{const f=await h.getFile();if(f.size<30e6)harvest(JSON.parse(await f.text()),out,'File '+path+name)}catch(e){}}}}
async function scanFolder(useLinked){let dir=useLinked?dirH:null;try{if(useLinked){if(!await ensureDir())throw new Error('permission')}else dir=await window.showDirectoryPicker({id:'epiduralrct-recover',mode:'read'})}catch(e){if(e.name!=='AbortError')toast('This browser cannot open folders here. Use “Choose backup files” instead.');return}
 const out=new Map();toast('Searching '+dir.name+'…');await walkDir(dir,out,dir.name+'/',0);mergeFound(out);renderRecover()}
async function scanFiles(files){const out=new Map();for(const f of files){try{harvest(JSON.parse(await f.text()),out,'File '+f.name)}catch(e){}}mergeFound(out);renderRecover()}
function mergeFound(m){found=found||new Map();for(const [id,x] of m){const ex=found.get(id);if(!ex)found.set(id,x);else{x.src.forEach(s=>ex.src.add(s));if((x.r.updated||0)>(ex.r.updated||0))ex.r=x.r}}}
function classify(){const tomb=lsGet(TOMB,[]),rows=[];for(const [id,x] of (found||new Map())){const ex=recs.find(r=>r.id===id);
 const st=!ex?(tomb.includes(id)?'deleted':'new'):((x.r.updated||0)>(ex.updated||0)?'newer':'have');rows.push({id,r:x.r,src:[...x.src].filter(s=>!(ex&&s==='App database')),st})}
 const ord={new:0,newer:1,deleted:2,have:3};return rows.sort((a,b)=>ord[a.st]-ord[b.st]||String(a.r.v.serial_no||'').localeCompare(String(b.r.v.serial_no||''),undefined,{numeric:true}))}
async function applyRecovery(which){const rows=classify().filter(x=>which.includes(x.st));let n=0;
 for(const x of rows){const r=JSON.parse(JSON.stringify(x.r));migrate(r);const ex=recs.find(y=>y.id===r.id);if(ex)Object.assign(ex,r);else recs.push(r);await store.put(r);mirrorSave(r);n++}
 if(which.includes('deleted')){const t=lsGet(TOMB,[]).filter(id=>!rows.some(x=>x.id===id));lsSet(TOMB,t)}
 autoFound=0;toast(`${n} record${n===1?'':'s'} recovered`);renderRecover()}
function renderRecover(){view='recover';$('#chips').classList.add('hide');const rows=classify(),c=k=>rows.filter(x=>x.st===k).length;
 const lab={new:'Missing from list',newer:'Newer copy found',deleted:'You deleted it earlier',have:'Already in list'};
 main.innerHTML=`<div class="card"><h2>Recover data</h2><p class="sub">Searches every place this app can reach on this device for patient records that are not in your list, and puts them back. Nothing is removed or overwritten with older data.</p>
 <div class="bar"><button class="btn p" id="rB">Search this browser</button>${canPick?`${dirH?'<button class="btn" id="rL">Search my study folder</button>':''}<button class="btn" id="rF">Search a folder…</button>`:''}<button class="btn" id="rP">Choose backup files…</button></div>
 <p class="note">“Search this browser” looks in the app database, the automatic safety copy and all other storage this browser keeps for this app. The folder and file options read JSON backups (EpiduralRCT_backup_….json) and patient files (records/patient_….json), for example in Downloads or WhatsApp documents.</p>
 ${found&&!rows.length?'<h3>No patient records found here.</h3><p class="note">Try the folder or backup-file search, and see the notes below.</p>':''}${found&&rows.length?`<h3>${rows.length} record${rows.length===1?'':'s'} found</h3>${c('new')+c('newer')?`<div class="banner"><b>${c('new')+c('newer')} record${c('new')+c('newer')===1?'':'s'} can be recovered.</b> <button class="btn p" id="rGo">Recover ${c('new')+c('newer')} now</button></div>`:'<p class="note">Everything found is already in your list.</p>'}
 ${c('deleted')?`<p class="note">${c('deleted')} record(s) were deleted on purpose earlier. <button class="btn" id="rDel">Bring those back too</button></p>`:''}
 <div class="scroll"><table class="list"><thead><tr><th>Serial no</th><th>Group</th><th>Last saved</th><th>Status</th><th>Found in</th></tr></thead><tbody>${rows.map(x=>`<tr><td><b>${esc(x.r.v.serial_no||'(no serial)')}</b></td><td>${x.r.v.group==1?'Bup + Fentanyl':x.r.v.group==2?'Bup + Tramadol':x.r.v.group==3?'Bup only':'–'}</td><td class="note">${x.r.updated?esc(new Date(x.r.updated).toLocaleString()):'–'}</td><td>${esc(lab[x.st])}</td><td class="note">${esc(x.src.join(', ')||'App database')}</td></tr>`).join('')}</tbody></table></div>`:''}
 </div><div class="card"><h3 style="margin-top:0">If nothing is found</h3><p class="note">A web page can only see its own browser's storage. Records will not show here if they were entered:</p><ul class="note"><li>in a different browser (for example Chrome vs the phone's built-in browser or Edge): open this file or link in that browser and tap Recover there;</li><li>in a private or incognito tab: the browser erases that data when the tab closes, and it cannot be recovered;</li><li>with the file opened from inside WhatsApp or a file viewer: open it the same way again and tap Recover, then use Export › Download JSON backup;</li><li>before “Clear browsing data” or a phone clean-up app was run.</li></ul></div>`;
 const on=(id,f)=>{const e=$('#'+id);e&&(e.onclick=f)};
 on('rB',async()=>{const m=await scanBrowser();found=null;mergeFound(m);renderRecover()});on('rL',()=>scanFolder(true));on('rF',()=>scanFolder(false));on('rP',()=>$('#fileMulti').click());
 on('rGo',()=>applyRecovery(['new','newer']));on('rDel',()=>applyRecovery(['deleted']))}
$('#fileMulti').onchange=e=>{const fs=[...e.target.files];e.target.value='';fs.length&&scanFiles(fs)};
$('#bRec').onclick=async()=>{await flush();renderRecover();window.scrollTo(0,0)};
async function autoCheck(){try{const m=await scanBrowser();found=null;mergeFound(m);autoFound=classify().filter(x=>x.st==='new'||x.st==='newer').length;if(autoFound&&view==='list')renderList()}catch(e){}}
function backupBanner(){const lb=+localStorage.getItem(LASTBK)||0,changed=recs.some(r=>(r.updated||0)>lb);
 let h=autoFound?`<div class="banner"><b>${autoFound} record${autoFound===1?' was':'s were'} found elsewhere on this device but ${autoFound===1?'is':'are'} not in your list.</b> <button class="btn p" id="bRecNow">Recover now</button></div>`:'';
 if(recs.length&&changed&&Date.now()-lb>12*3600e3)h+=`<div class="banner">${lb?`Last backup ${esc(new Date(lb).toLocaleString())}.`:'No backup has been made on this device yet.'} Keep a copy off this browser: <button class="btn" id="bBkNow">Download backup now</button></div>`;return h}
function bindBanner(){const a=$('#bRecNow');a&&(a.onclick=()=>{renderRecover()});const b=$('#bBkNow');b&&(b.onclick=exportJSON)}
