/* Safety checklist field app (Hebrew, RTL) - offline-first.
   Data: data.json
   Storage: localStorage (inspection state) + in-file export.
*/

const STORAGE_KEY = 'safety_inspection_v1';

let DATA = null;
let STATE = null;
let currentPhotoTargetId = null;

const el = (id) => document.getElementById(id);

function todayISO(){
  const d = new Date();
  const off = d.getTimezoneOffset();
  const local = new Date(d.getTime() - off*60*1000);
  return local.toISOString().slice(0,10);
}

function defaultState(){
  return {
    meta: {
      siteName: '',
      inspectDate: todayISO(),
      inspectorName: '',
      area: '',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      datasetVersion: (DATA?.meta?.version || '1.0'),
    },
    results: {
      // [itemId]: { status: 'open'|'ok'|'bad'|'na', note, location, measured, photos:[{name,dataUrl}] }
    }
  };
}

function loadState(){
  try{
    const raw = localStorage.getItem(STORAGE_KEY);
    if(!raw) return null;
    return JSON.parse(raw);
  }catch(e){
    console.warn('Failed to load state', e);
    return null;
  }
}

function saveState(){
  try{
    STATE.meta.updatedAt = new Date().toISOString();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(STATE));
  }catch(e){
    alert('שגיאה בשמירה מקומית. ייתכן שנפח האחסון מלא (בעיקר עקב תמונות).');
  }
}

function getResult(id){
  return STATE.results[id] || { status:'open', note:'', location:'', measured:'', photos:[] };
}

function setResult(id, patch){
  const current = getResult(id);
  STATE.results[id] = { ...current, ...patch };
  saveState();
  renderSummary();
}

function riskClass(risk){
  const r = (risk||'').toLowerCase();
  if(r.includes('קריטי')) return 'badge--critical';
  if(r.includes('גבוה')) return 'badge--high';
  if(r.includes('בינוני')) return 'badge--medium';
  if(r.includes('נמוך')) return 'badge--low';
  return '';
}

function esc(s){
  return String(s ?? '').replace(/[&<>"']/g, (c)=>({
    '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;','\'':'&#39;'
  })[c]);
}

function buildCategoryOptions(){
  const categories = Array.from(new Set(DATA.items.map(x=>x.category))).filter(Boolean).sort((a,b)=>a.localeCompare(b,'he'));
  const sel = el('category');
  sel.innerHTML = '<option value="">כל הקטגוריות</option>' + categories.map(c=>`<option value="${esc(c)}">${esc(c)}</option>`).join('');
}

function matchesFilters(item){
  const q = el('search').value.trim();
  const cat = el('category').value;
  const view = el('view').value;

  if(cat && item.category !== cat) return false;

  if(q){
    const hay = [item.category,item.subcategory,item.element,item.check,item.noncompliance,item.requirement,item.reference,item.applies_to].join(' ').toLowerCase();
    if(!hay.includes(q.toLowerCase())) return false;
  }

  const res = getResult(item.id);
  if(view==='open' && res.status!=='open') return false;
  if(view==='defects' && res.status!=='bad') return false;
  return true;
}

function renderSummary(){
  const all = DATA.items.length;
  let ok=0,bad=0,na=0,open=0;
  for(const it of DATA.items){
    const st = getResult(it.id).status;
    if(st==='ok') ok++;
    else if(st==='bad') bad++;
    else if(st==='na') na++;
    else open++;
  }
  const shown = DATA.items.filter(matchesFilters).length;
  el('summary').textContent = `מוצגים: ${shown} | סה״כ: ${all} | תקין: ${ok} | ליקויים: ${bad} | לא ישים: ${na} | לא נבדק: ${open}`;
}

function renderThresholds(){
  const table = el('thresholdsTable');
  const rows = DATA.thresholds || [];
  if(!rows.length){
    table.innerHTML = '<tr><td>אין נתונים</td></tr>';
    return;
  }
  const cols = Object.keys(rows[0]);
  table.innerHTML = `
    <thead><tr>${cols.map(c=>`<th>${esc(c)}</th>`).join('')}</tr></thead>
    <tbody>
      ${rows.map(r=>`<tr>${cols.map(c=>`<td>${esc(r[c])}</td>`).join('')}</tr>`).join('')}
    </tbody>
  `;
}

function renderItems(){
  const container = el('items');
  const list = DATA.items.filter(matchesFilters);
  container.innerHTML = list.map(item => {
    const res = getResult(item.id);
    const pressed = (s)=> res.status===s ? 'true' : 'false';
    const showDetails = res.status==='bad';
    const photos = (res.photos||[]);
    return `
      <article class="item" data-id="${item.id}">
        <div class="item__top">
          <div>
            <h3 class="item__title">#${item.id} — ${esc(item.element)}</h3>
            <div class="item__meta">${esc(item.category)} • ${esc(item.subcategory)} • חל על: ${esc(item.applies_to || '—')}</div>
          </div>
          <div class="badges">
            <span class="badge ${riskClass(item.risk)}">${esc(item.risk || 'רמת סיכון')}</span>
            ${item.needs_verification && String(item.needs_verification).includes('כן') ? '<span class="badge">נדרש אימות</span>' : ''}
          </div>
        </div>

        <div class="item__body">
          <div class="kv"><div>מה בודקים</div><div>${esc(item.check)}</div></div>
          <div class="kv"><div>מה לא תקין</div><div>${esc(item.noncompliance)}</div></div>
          <div class="kv"><div>ערך/דרישה</div><div>${esc(item.requirement)} ${item.unit ? `(${esc(item.unit)})` : ''}</div></div>
          <div class="kv"><div>איך מודדים</div><div>${esc(item.how_to_measure)}</div></div>
          <div class="kv"><div>אסמכתא</div><div>${esc(item.reference)}</div></div>
          ${item.system_note ? `<div class="kv"><div>הערה</div><div>${esc(item.system_note)}</div></div>` : ''}

          <div class="controls" role="group" aria-label="סטטוס">
            <button class="pill pill--ok" data-action="status" data-value="ok" aria-pressed="${pressed('ok')}">תקין</button>
            <button class="pill pill--bad" data-action="status" data-value="bad" aria-pressed="${pressed('bad')}">ליקוי</button>
            <button class="pill pill--na" data-action="status" data-value="na" aria-pressed="${pressed('na')}">לא ישים</button>
            <button class="pill" data-action="status" data-value="open" aria-pressed="${pressed('open')}">לא נבדק</button>
          </div>

          <div class="details" ${showDetails ? '' : 'hidden'}>
            <div class="grid grid--2">
              <label class="field">
                <span>מיקום/תיאור נקודתי</span>
                <input data-field="location" value="${esc(res.location)}" placeholder="לדוגמה: מרפסת צפונית, קומה 3" />
              </label>
              <label class="field">
                <span>מדידה שבוצעה (אופציונלי)</span>
                <input data-field="measured" value="${esc(res.measured)}" placeholder="לדוגמה: גובה מעקה 85 ס״מ" />
              </label>
            </div>
            <label class="field">
              <span>הערת ליקוי / פעולה נדרשת</span>
              <textarea data-field="note" placeholder="מה ראית? מה לא בסדר? מה נדרש לתיקון?">${esc(res.note)}</textarea>
            </label>
            <div class="row">
              <button class="btn btn--ghost" data-action="addPhoto">הוספת תמונה</button>
              <button class="btn btn--ghost" data-action="clearDefect">ניקוי פרטי ליקוי</button>
            </div>
            ${photos.length ? `
              <div class="photoPreview">
                ${photos.map((p,idx)=>`<img src="${p.dataUrl}" alt="תמונה ${idx+1}" title="${esc(p.name||'')}">`).join('')}
              </div>
            ` : ''}
          </div>
        </div>
      </article>
    `;
  }).join('');

  attachItemHandlers();
  renderSummary();
}

function attachItemHandlers(){
  const container = el('items');
  container.querySelectorAll('article.item').forEach(card => {
    const id = Number(card.dataset.id);

    // status buttons
    card.querySelectorAll('button[data-action="status"]').forEach(btn => {
      btn.addEventListener('click', () => {
        const v = btn.dataset.value;
        setResult(id, { status: v });
        renderItems();
        const again = container.querySelector(`article.item[data-id="${id}"]`);
        if(again) again.scrollIntoView({block:'nearest'});
      });
    });

    // inputs
    card.querySelectorAll('[data-field]').forEach(inp => {
      const field = inp.dataset.field;
      inp.addEventListener('input', () => {
        setResult(id, { [field]: inp.value });
      });
    });

    // add photo
    const addPhoto = card.querySelector('button[data-action="addPhoto"]');
    if(addPhoto){
      addPhoto.addEventListener('click', () => {
        currentPhotoTargetId = id;
        el('photoInput').value = '';
        el('photoDialog').showModal();
      });
    }

    const clear = card.querySelector('button[data-action="clearDefect"]');
    if(clear){
      clear.addEventListener('click', () => {
        const res = getResult(id);
        setResult(id, { note:'', location:'', measured:'', photos: res.photos || [] });
        renderItems();
      });
    }
  });
}

function bindMeta(){
  const fields = [
    ['siteName','siteName'],
    ['inspectDate','inspectDate'],
    ['inspectorName','inspectorName'],
    ['area','area'],
  ];
  for(const [id,key] of fields){
    const input = el(id);
    input.value = STATE.meta[key] || '';
    input.addEventListener('input', () => {
      STATE.meta[key] = input.value;
      saveState();
    });
  }
}

function fileNameBase(){
  const s = (STATE.meta.siteName || 'בדיקת-בטיחות').trim() || 'בדיקת-בטיחות';
  const d = (STATE.meta.inspectDate || todayISO());
  const safe = s.replace(/[\\/:*?"<>|]+/g,'-').replace(/\s+/g,'-');
  return `${safe}_${d}`;
}

function exportJson(){
  const payload = {
    ...STATE,
    dataset: { meta: DATA.meta },
    exportedAt: new Date().toISOString(),
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], {type:'application/json'});
  downloadBlob(blob, `${fileNameBase()}.json`);
}

function exportCsv(){
  const headers = [
    'id','category','subcategory','element','risk','status','location','measured','note','requirement','unit','reference','applies_to','needs_verification'
  ];
  const lines = [headers.join(',')];
  for(const it of DATA.items){
    const res = getResult(it.id);
    const row = {
      id: it.id,
      category: it.category,
      subcategory: it.subcategory,
      element: it.element,
      risk: it.risk,
      status: res.status,
      location: res.location,
      measured: res.measured,
      note: res.note,
      requirement: it.requirement,
      unit: it.unit,
      reference: it.reference,
      applies_to: it.applies_to,
      needs_verification: it.needs_verification,
    };
    const vals = headers.map(h => csvCell(row[h]));
    lines.push(vals.join(','));
  }
  const blob = new Blob(["\ufeff" + lines.join('\n')], {type:'text/csv;charset=utf-8'});
  downloadBlob(blob, `${fileNameBase()}.csv`);
}

function csvCell(v){
  const s = String(v ?? '');
  if(/[\n,\"]/g.test(s)) return '"' + s.replace(/\"/g,'""') + '"';
  return s;
}

function downloadBlob(blob, filename){
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function printReport(){
  const defects = DATA.items
    .map(it => ({it, res: getResult(it.id)}))
    .filter(x => x.res.status==='bad');

  const w = window.open('', '_blank');
  if(!w){
    alert('נחסם חלון קופץ. אפשר לייצא CSV/JSON במקום.');
    return;
  }

  const head = `
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>דוח ליקויים</title>
    <style>
      body{font-family:system-ui,-apple-system,Segoe UI,Roboto,Arial; direction:rtl; margin:24px}
      h1{margin:0 0 6px}
      .muted{color:#555}
      table{width:100%; border-collapse:collapse; margin-top:14px}
      th,td{border:1px solid #ccc; padding:8px; vertical-align:top; text-align:right}
      th{background:#f3f4f6}
      .photos img{width:120px; height:120px; object-fit:cover; margin:4px; border:1px solid #ddd}
    </style>
  `;

  const meta = STATE.meta;
  const body = `
    <h1>דוח ליקויים – ממונה בטיחות</h1>
    <div class="muted">אתר: ${esc(meta.siteName)} | תאריך: ${esc(meta.inspectDate)} | ממונה: ${esc(meta.inspectorName)} | אזור: ${esc(meta.area)}</div>
    <div class="muted">סה"כ ליקויים: ${defects.length}</div>

    <table>
      <thead>
        <tr>
          <th>#</th><th>אלמנט</th><th>מה לא תקין</th><th>דרישה</th><th>מיקום</th><th>מדידה</th><th>הערה</th><th>רמת סיכון</th><th>אסמכתא</th>
        </tr>
      </thead>
      <tbody>
        ${defects.map(({it,res})=>`
          <tr>
            <td>${it.id}</td>
            <td>${esc(it.element)}</td>
            <td>${esc(it.noncompliance)}</td>
            <td>${esc(it.requirement)} ${it.unit?`(${esc(it.unit)})`:''}</td>
            <td>${esc(res.location)}</td>
            <td>${esc(res.measured)}</td>
            <td>${esc(res.note)}</td>
            <td>${esc(it.risk)}</td>
            <td>${esc(it.reference)}</td>
          </tr>
          ${ (res.photos||[]).length ? `
            <tr><td colspan="9" class="photos">${(res.photos||[]).map(p=>`<img src="${p.dataUrl}" alt="תמונה">`).join('')}</td></tr>
          `:''}
        `).join('')}
      </tbody>
    </table>
  `;

  w.document.open();
  w.document.write(`<!doctype html><html lang="he" dir="rtl"><head>${head}</head><body>${body}</body></html>`);
  w.document.close();
  w.focus();
  w.print();
}

async function importJsonFile(file){
  const text = await file.text();
  const payload = JSON.parse(text);
  if(!payload || !payload.meta || !payload.results){
    alert('קובץ לא תקין.');
    return;
  }
  STATE = payload;
  saveState();
  bindMeta();
  renderItems();
  alert('ייבוא הושלם.');
}

async function setup(){
  // Try fetch first (works on server/GitHub Pages), fall back to embedded data.js (works on file://)
  try {
    const res = await fetch('data.json', {cache:'no-store'});
    if(!res.ok) throw new Error('fetch failed: ' + res.status);
    DATA = await res.json();
  } catch(e) {
    console.warn('fetch data.json failed (likely file:// protocol), using embedded data.js', e);
    if(window.__SAFETY_DATA__){
      DATA = window.__SAFETY_DATA__;
    } else {
      alert('שגיאה בטעינת נתונים. ודא שקובצי data.json ו-data.js נמצאים באותה תיקייה.');
      return;
    }
  }

  el('datasetVersion').textContent = `גרסת נתונים: ${DATA.meta?.version || '1.0'}`;

  STATE = loadState();
  if(!STATE || STATE.meta?.datasetVersion !== (DATA.meta?.version||'1.0')){
    STATE = defaultState();
    saveState();
  }

  buildCategoryOptions();
  bindMeta();
  renderThresholds();
  renderItems();

  // filters
  ['search','category','view'].forEach(id => el(id).addEventListener('input', renderItems));

  // thresholds panel
  el('btnThresholds').addEventListener('click', ()=>{ el('thresholdsCard').hidden=false; el('thresholdsCard').scrollIntoView({behavior:'smooth'}); });
  el('btnThresholdsClose').addEventListener('click', ()=>{ el('thresholdsCard').hidden=true; });

  // export panel
  el('btnExport').addEventListener('click', ()=>{ el('exportCard').hidden = !el('exportCard').hidden; if(!el('exportCard').hidden) el('exportCard').scrollIntoView({behavior:'smooth'}); });

  el('btnExportJson').addEventListener('click', exportJson);
  el('btnExportCsv').addEventListener('click', exportCsv);
  el('btnPrint').addEventListener('click', printReport);

  // import
  el('btnImport').addEventListener('click', ()=>{ el('exportCard').hidden=false; el('exportCard').scrollIntoView({behavior:'smooth'}); el('importFile').click(); });
  el('importFile').addEventListener('change', async (e)=>{
    const f = e.target.files?.[0];
    if(!f) return;
    try{ await importJsonFile(f); }
    catch(err){ console.error(err); alert('ייבוא נכשל.'); }
    e.target.value='';
  });

  // new inspection
  el('btnNew').addEventListener('click', ()=>{
    if(confirm('להתחיל בדיקה חדשה? זה ידרוס את הבדיקה הנוכחית השמורה מקומית. מומלץ לייצא קודם.')){
      STATE = defaultState();
      saveState();
      bindMeta();
      renderItems();
      window.scrollTo({top:0, behavior:'smooth'});
    }
  });

  // photo dialog
  el('photoSave').addEventListener('click', async (ev)=>{
    ev.preventDefault();
    const file = el('photoInput').files?.[0];
    if(!file || currentPhotoTargetId==null){
      el('photoDialog').close();
      return;
    }
    if(file.size > 2.5*1024*1024){
      alert('התמונה גדולה מדי (מעל 2.5MB). מומלץ לצלם באיכות נמוכה יותר/להקטין.');
    }
    const dataUrl = await readAsDataURL(file);
    const res = getResult(currentPhotoTargetId);
    const photos = [...(res.photos||[]), { name:file.name, dataUrl }];
    setResult(currentPhotoTargetId, { photos });
    el('photoDialog').close();
    renderItems();
  });

  // register service worker (only on http/https, not file://)
  if('serviceWorker' in navigator && location.protocol !== 'file:'){
    try{ await navigator.serviceWorker.register('sw.js'); }catch(e){ console.warn('SW failed', e); }
  }
}

function readAsDataURL(file){
  return new Promise((resolve, reject)=>{
    const r = new FileReader();
    r.onload = ()=> resolve(r.result);
    r.onerror = reject;
    r.readAsDataURL(file);
  });
}

setup();
