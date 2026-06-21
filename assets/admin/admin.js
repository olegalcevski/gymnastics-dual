(function(){
  const config = window.APP_CONFIG || { API_STYLE:'netlify', API_BASE_URL:'/.netlify/functions' };
  const $ = (s,r=document)=>r.querySelector(s);
  const $$ = (s,r=document)=>Array.from(r.querySelectorAll(s));
  const state = { type:'news', items:[], settings:{}, selected:null, search:'' };
  const labels = {
    settings:'Поставки', news:'Вести', events:'Настани', results:'Резултати', documents:'Документи', people:'Луѓе', gallery:'Галерија', partners:'Партнери', social:'Социјални', pages:'Страници'
  };
  const help = {
    settings:'Главни информации за сајтот, херој секцијата, контакт и бројки.',
    news:'Објави вести и известувања.', events:'Додај календар и следни активности.', results:'Објави официјални резултати.', documents:'Прикачи документи, правилници и календар.', people:'Уреди тим, комисија или одговорни лица.', gallery:'Додај фотографии и настани во галерија.', partners:'Уреди партнери и поддржувачи.', social:'Социјални линкови.', pages:'Дополнителни информативни страници.'
  };
  const schemas = {
    settings:[['name','Име','text'],['short_name','Кратко име','text'],['tagline','Tagline','text'],['hero_title','Hero наслов','text'],['hero_subtitle','Hero опис','textarea'],['primary_cta_text','Главно копче текст','text'],['primary_cta_url','Главно копче линк','text'],['secondary_cta_text','Второ копче текст','text'],['secondary_cta_url','Второ копче линк','text'],['phone','Телефон','text'],['email','Email','email'],['address','Адреса','text'],['facebook','Facebook','url'],['instagram','Instagram','url'],['youtube','YouTube','url'],['hero_image','Hero слика','upload'],['accent_text','Accent текст','text'],['stats_athletes','Број спортисти','text'],['stats_clubs','Број клубови','text'],['stats_events','Број настани','text'],['stats_years','Години','text']],
    news:[['title','Наслов','text'],['date','Датум','date'],['category','Категорија','text'],['excerpt','Краток опис','textarea'],['body','Текст','textarea'],['image','Слика','upload'],['status','Статус','status'],['featured','Истакнато','checkbox']],
    events:[['title','Наслов','text'],['date','Датум','date'],['time','Време','text'],['location','Локација','text'],['excerpt','Краток опис','textarea'],['body','Текст','textarea'],['status','Статус','status'],['featured','Истакнато','checkbox']],
    results:[['title','Наслов','text'],['date','Датум','date'],['competition','Натпревар','text'],['athlete','Спортист/категорија','text'],['rank','Пласман','text'],['score','Поени','text'],['body','Белешка','textarea'],['status','Статус','status'],['featured','Истакнато','checkbox']],
    documents:[['title','Наслов','text'],['category','Категорија','text'],['date','Датум','date'],['file_url','Фајл/линк','upload'],['description','Опис','textarea'],['status','Статус','status'],['featured','Истакнато','checkbox']],
    people:[['name','Име','text'],['role','Улога','text'],['bio','Биографија','textarea'],['image','Слика','upload'],['status','Статус','status'],['featured','Истакнато','checkbox']],
    gallery:[['title','Наслов','text'],['image','Слика','upload'],['caption','Опис','textarea'],['category','Категорија','text'],['date','Датум','date'],['status','Статус','status'],['featured','Истакнато','checkbox']],
    partners:[['name','Име','text'],['logo','Лого','upload'],['url','Линк','url'],['description','Опис','textarea'],['status','Статус','status'],['featured','Истакнато','checkbox']],
    social:[['platform','Платформа','text'],['title','Наслов','text'],['url','Линк','url'],['handle','Handle','text'],['status','Статус','status'],['featured','Истакнато','checkbox']],
    pages:[['title','Наслов','text'],['slug','Slug','text'],['body','Текст','textarea'],['status','Статус','status'],['featured','Истакнато','checkbox']]
  };
  function endpoint(name){ return config.API_STYLE === 'php' ? `${config.API_BASE_URL}/${name}.php` : `${config.API_BASE_URL}/${name}`; }
  async function api(name, opts={}){
    const res = await fetch(endpoint(name) + (opts.query || ''), { credentials:'include', headers:{'Content-Type':'application/json', ...(opts.headers||{})}, ...opts });
    let data = null; try{ data = await res.json(); }catch(e){}
    if(!res.ok) throw new Error((data && data.error) || `HTTP ${res.status}`);
    return data;
  }
  function toast(msg){ const t=$('[data-toast]'); t.textContent=msg; t.classList.add('show'); setTimeout(()=>t.classList.remove('show'),3200); }
  function esc(v){ return String(v ?? '').replace(/[&<>"]/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[ch])); }
  function id(){ return `${state.type}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2,7)}`; }
  function titleOf(item){ return item.title || item.name || item.platform || item.competition || item.short_name || 'Untitled'; }
  async function checkSession(){
    $('[data-mode-label]').textContent = `Mode: ${config.MODE} / API: ${config.API_STYLE}`;
    $('[data-admin-mode]').textContent = `${config.MODE} backend`;
    try{ const s = await api('session'); if(s.authenticated) showDashboard(); else showLogin(); }catch(e){ showLogin(); }
  }
  function showLogin(){ $('[data-login-screen]').classList.remove('hidden'); $('[data-dashboard]').classList.add('hidden'); }
  async function showDashboard(){ $('[data-login-screen]').classList.add('hidden'); $('[data-dashboard]').classList.remove('hidden'); buildNav(); await selectType(state.type); }
  function buildNav(){ const nav=$('[data-type-nav]'); nav.innerHTML=Object.keys(labels).map(type=>`<button type="button" data-type="${type}">${labels[type]}</button>`).join(''); nav.addEventListener('click',e=>{ const b=e.target.closest('[data-type]'); if(b) selectType(b.dataset.type); }); }
  async function selectType(type){
    state.type = type; state.selected = null;
    $$('[data-type]').forEach(b=>b.classList.toggle('active', b.dataset.type===type));
    $('[data-current-type-label]').textContent = labels[type]; $('[data-current-title]').textContent = labels[type]; $('[data-current-help]').textContent = help[type] || '';
    await loadItems(); renderList(); clearEditor();
  }
  async function loadItems(){
    const data = await api('content', { query:`?type=${encodeURIComponent(state.type)}` });
    if(state.type === 'settings'){ state.settings = data || {}; state.items = [state.settings]; }
    else state.items = Array.isArray(data) ? data : [];
  }
  function renderList(){
    const root=$('[data-items-list]'); const q=state.search.toLowerCase();
    let rows = state.type === 'settings' ? [state.settings] : state.items;
    rows = rows.filter(item => !q || JSON.stringify(item).toLowerCase().includes(q));
    if(!rows.length){ root.innerHTML='<div class="empty">Нема записи.</div>'; return; }
    root.innerHTML = rows.map(item=>`<article class="item-card ${state.selected && state.selected.id===item.id?'active':''}" data-id="${esc(item.id||'settings')}"><strong>${esc(titleOf(item))}</strong><span>${esc(item.date || item.role || item.category || item.email || '')}</span><div class="badges"><span class="badge ${item.status==='published'?'ok':''}">${esc(item.status || 'settings')}</span>${item.featured?'<span class="badge hot">featured</span>':''}</div></article>`).join('');
    root.onclick = e => { const card=e.target.closest('[data-id]'); if(!card) return; const selectedId=card.dataset.id; const item = state.type==='settings' ? state.settings : state.items.find(x=>x.id===selectedId); editItem(item); };
  }
  function clearEditor(){ $('[data-editor-form]').innerHTML='<div class="form-empty">Избери запис или кликни „Ново“.</div>'; }
  function newItem(){
    const base = state.type === 'settings' ? {...state.settings} : { id:id(), status:'published', featured:false, date:new Date().toISOString().slice(0,10) };
    editItem(base, true);
  }
  function fieldHTML([key,label,type], item){
    const value = item[key] ?? '';
    if(type === 'textarea') return `<div class="field-row"><label>${label}</label><textarea name="${key}">${esc(value)}</textarea></div>`;
    if(type === 'status') return `<div class="field-row"><label>${label}</label><select name="${key}"><option value="published" ${value==='published'?'selected':''}>published</option><option value="draft" ${value==='draft'?'selected':''}>draft</option></select></div>`;
    if(type === 'checkbox') return `<label class="check-row"><input type="checkbox" name="${key}" ${value?'checked':''}> ${label}</label>`;
    if(type === 'upload') return `<div class="field-row"><label>${label}</label><div class="upload-row"><input name="${key}" value="${esc(value)}" placeholder="URL или upload" /><input type="file" data-upload-for="${key}" /></div></div>`;
    return `<div class="field-row"><label>${label}</label><input type="${type}" name="${key}" value="${esc(value)}" /></div>`;
  }
  function editItem(item, isNew=false){
    state.selected = {...item, __isNew:isNew}; renderList();
    const schema = schemas[state.type] || [];
    const form=$('[data-editor-form]');
    form.innerHTML = `${state.type!=='settings'?`<div class="field-row"><label>ID</label><input name="id" value="${esc(item.id||'')}" readonly></div>`:''}${schema.map(f=>fieldHTML(f,item)).join('')}<div class="form-actions"><button type="submit">Зачувај</button>${state.type!=='settings'?'<button type="button" class="secondary" data-duplicate>Duplicate</button><button type="button" class="danger" data-delete>Избриши</button>':''}</div>`;
    form.querySelectorAll('[data-upload-for]').forEach(input=> input.addEventListener('change', async e => uploadFile(e.target)));
  }
  function formData(){
    const form=$('[data-editor-form]'); const out={};
    new FormData(form).forEach((v,k)=> out[k]=v);
    (schemas[state.type]||[]).filter(f=>f[2]==='checkbox').forEach(([key])=> out[key] = !!form.querySelector(`[name="${key}"]`)?.checked);
    if(state.type !== 'settings') out.id = form.querySelector('[name="id"]')?.value || id();
    return out;
  }
  async function save(e){
    e.preventDefault(); if(!state.selected) return;
    const item = formData(); const isNew = state.selected.__isNew;
    if(state.type === 'settings') await api('content', { method:'PUT', query:'?type=settings', body:JSON.stringify({ item }) });
    else await api('content', { method:isNew?'POST':'PUT', query:`?type=${encodeURIComponent(state.type)}${!isNew?`&id=${encodeURIComponent(item.id)}`:''}`, body:JSON.stringify({ item }) });
    toast('Зачувано.'); await loadItems(); state.selected = item; renderList(); editItem(state.type==='settings'?state.settings:state.items.find(x=>x.id===item.id) || item, false);
  }
  async function del(){
    if(!state.selected || state.type==='settings') return;
    if(!confirm('Да се избрише записот?')) return;
    await api('content', { method:'DELETE', query:`?type=${encodeURIComponent(state.type)}&id=${encodeURIComponent(state.selected.id)}` });
    toast('Избришано.'); await loadItems(); state.selected=null; renderList(); clearEditor();
  }
  function duplicate(){
    if(!state.selected || state.type==='settings') return;
    const copy = {...state.selected, id:id(), title:(state.selected.title||state.selected.name||'Copy')+' — copy', __isNew:true}; editItem(copy,true);
  }
  async function uploadFile(input){
    const file = input.files[0]; if(!file) return;
    const target = input.dataset.uploadFor; const reader = new FileReader();
    reader.onload = async () => {
      try{
        const data = await api('upload', { method:'POST', body:JSON.stringify({ filename:file.name, mime:file.type, dataUrl:reader.result }) });
        const urlInput = $(`[name="${target}"]`); if(urlInput) urlInput.value = data.url;
        toast('Фајлот е прикачен.');
      }catch(err){ toast(err.message); }
    };
    reader.readAsDataURL(file);
  }
  $('[data-login-form]').addEventListener('submit', async e => { e.preventDefault(); const password = new FormData(e.target).get('password'); try{ await api('login', { method:'POST', body:JSON.stringify({ password }) }); toast('Успешна најава.'); await showDashboard(); }catch(err){ toast(err.message); } });
  $('[data-logout]').addEventListener('click', async()=>{ try{ await api('logout', { method:'POST', body:'{}' }); }catch(e){} showLogin(); });
  $('[data-new-item]').addEventListener('click', newItem);
  $('[data-search]').addEventListener('input', e=>{ state.search=e.target.value; renderList(); });
  $('[data-editor-form]').addEventListener('submit', save);
  $('[data-editor-form]').addEventListener('click', e=>{ if(e.target.matches('[data-delete]')) del(); if(e.target.matches('[data-duplicate]')) duplicate(); });
  checkSession();
})();
