(function(){
  const config = window.APP_CONFIG || { API_STYLE:'static', API_BASE_URL:'' };
  const types = ['settings','news','events','results','documents','people','gallery','partners','social','pages'];
  const state = {};
  const $ = (sel, root=document) => root.querySelector(sel);
  const $$ = (sel, root=document) => Array.from(root.querySelectorAll(sel));

  function endpoint(name){
    if(config.API_STYLE === 'php') return `${config.API_BASE_URL}/${name}.php`;
    if(config.API_STYLE === 'netlify') return `${config.API_BASE_URL}/${name}`;
    return `${config.API_BASE_URL}/${name}`;
  }
  async function loadType(type){
    try{
      const res = await fetch(`${endpoint('content')}?type=${encodeURIComponent(type)}`, { credentials:'include', cache:'no-store' });
      if(!res.ok) throw new Error(`API ${res.status}`);
      return await res.json();
    }catch(err){
      const fallback = await fetch(`content/${type}.json`, { cache:'no-store' });
      if(!fallback.ok) return type === 'settings' ? {} : [];
      return fallback.json();
    }
  }
  function published(items){
    return (Array.isArray(items)?items:[]).filter(item => !item.status || item.status === 'published' || item.active === true).sort((a,b)=> String(b.date||b.createdAt||'').localeCompare(String(a.date||a.createdAt||'')));
  }
  function esc(v){return String(v ?? '').replace(/[&<>"]/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[ch]));}
  function placeholder(label='ФГСМ'){return `<span>${esc(label)}</span>`;}
  function imageBlock(url,label,className='card-image'){
    return `<div class="${className}">${url ? `<img src="${esc(url)}" alt="${esc(label)}" loading="lazy">` : placeholder(label)}</div>`;
  }
  function empty(msg){return `<div class="empty">${esc(msg)}</div>`;}
  function dateParts(date){
    if(!date) return {day:'—', month:''};
    const d = new Date(date+'T00:00:00');
    if(Number.isNaN(d.getTime())) return {day:date, month:''};
    return {day:String(d.getDate()).padStart(2,'0'), month:d.toLocaleString('mk-MK',{month:'short'}), full:d.toLocaleDateString('mk-MK')};
  }
  function applySettings(settings){
    $$('[data-setting]').forEach(el=>{
      const key = el.getAttribute('data-setting');
      if(settings[key] !== undefined && settings[key] !== '') el.textContent = settings[key];
    });
    const p = $('[data-cta="primary"]'); if(p){ p.textContent = settings.primary_cta_text || p.textContent; p.href = settings.primary_cta_url || p.href; }
    const s = $('[data-cta="secondary"]'); if(s){ s.textContent = settings.secondary_cta_text || s.textContent; s.href = settings.secondary_cta_url || s.href; }
    const email = $('[data-contact="email"]'); if(email && settings.email){ email.textContent=settings.email; email.href=`mailto:${settings.email}`; }
    const phone = $('[data-contact="phone"]'); if(phone && settings.phone){ phone.textContent=settings.phone; phone.href=`tel:${settings.phone.replace(/[^+\d]/g,'')}`; }
    document.title = `${settings.short_name || settings.name || 'ФГСМ'} — Федерација за гимнастички спортови`;
  }
  function renderNews(items){
    const root = $('[data-render="news"]'); if(!root) return;
    const rows = published(items).slice(0,6);
    root.innerHTML = rows.length ? rows.map(item => `<article class="card reveal">${imageBlock(item.image,item.title)}<span class="pill">${esc(item.category||'Вест')}</span><h3>${esc(item.title)}</h3><p class="muted">${esc(item.excerpt||item.body||'')}</p><div class="meta">${esc(item.date||'')}</div></article>`).join('') : empty('Нема објавени вести.');
  }
  function renderEvents(items){
    const root = $('[data-render="events"]'); if(!root) return;
    const rows = published(items).slice(0,8);
    root.innerHTML = rows.length ? rows.map(item => { const d=dateParts(item.date); return `<article class="timeline-item reveal"><div class="date-box"><strong>${esc(d.day)}</strong><span>${esc(d.month||item.date||'')}</span></div><div><span class="pill">${esc(item.location||'Настан')}</span><h3>${esc(item.title)}</h3><p class="muted">${esc(item.excerpt||item.body||'')}</p><div class="meta">${esc([d.full,item.time,item.location].filter(Boolean).join(' • '))}</div></div></article>`; }).join('') : empty('Нема објавени настани.');
  }
  function renderResults(items){
    const root = $('[data-render="results"]'); if(!root) return;
    const rows = published(items).slice(0,12);
    root.innerHTML = rows.length ? rows.map(item => `<tr><td>${esc(item.date||'')}</td><td><strong>${esc(item.competition||item.title||'')}</strong></td><td>${esc(item.athlete||'')}</td><td>${esc(item.rank||'')}</td><td>${esc(item.score||'')}</td></tr>`).join('') : `<tr><td colspan="5" class="muted">Нема објавени резултати.</td></tr>`;
  }
  function renderPeople(items){
    const root = $('[data-render="people"]'); if(!root) return;
    const rows = published(items).slice(0,8);
    root.innerHTML = rows.length ? rows.map(item => `<article class="person-card reveal">${imageBlock(item.image,item.name,'person-image')}<h3>${esc(item.name)}</h3><div class="meta">${esc(item.role||'')}</div><p class="muted">${esc(item.bio||'')}</p></article>`).join('') : empty('Нема објавени луѓе.');
  }
  function renderGallery(items){
    const root = $('[data-render="gallery"]'); if(!root) return;
    const rows = published(items).slice(0,8);
    root.innerHTML = rows.length ? rows.map(item => `<article class="gallery-card reveal">${imageBlock(item.image,item.title,'gallery-image')}<div class="gallery-caption"><span class="pill">${esc(item.category||'Галерија')}</span><h3>${esc(item.title)}</h3><p class="muted">${esc(item.caption||'')}</p></div></article>`).join('') : empty('Нема објавени фотографии.');
  }
  function renderDocuments(items){
    const root = $('[data-render="documents"]'); if(!root) return;
    const rows = published(items).slice(0,10);
    root.innerHTML = rows.length ? rows.map(item => `<a class="doc-card reveal" href="${esc(item.file_url||'#')}" target="_blank" rel="noopener"><span class="doc-icon">PDF</span><span><span class="pill">${esc(item.category||'Документ')}</span><h3>${esc(item.title)}</h3><p class="muted">${esc(item.description||'')}</p><span class="meta">${esc(item.date||'')}</span></span></a>`).join('') : empty('Нема објавени документи.');
  }
  function renderPartners(items){
    const root = $('[data-render="partners"]'); if(!root) return;
    const rows = published(items).slice(0,8);
    root.innerHTML = rows.length ? rows.map(item => `<a class="partner-card reveal" href="${esc(item.url||'#')}" target="_blank" rel="noopener">${imageBlock(item.logo,item.name,'partner-logo')}<h3>${esc(item.name)}</h3><p class="muted">${esc(item.description||'')}</p></a>`).join('') : empty('Нема објавени партнери.');
  }
  function renderSocial(items){
    const root = $('[data-render="social"]'); if(!root) return;
    const rows = published(items).slice(0,6);
    root.innerHTML = rows.map(item => `<a href="${esc(item.url||'#')}" target="_blank" rel="noopener">${esc(item.platform||item.title||'Social')}</a>`).join('');
  }
  async function init(){
    $('[data-year]').textContent = new Date().getFullYear();
    $('[data-nav-toggle]')?.addEventListener('click',()=> $('[data-nav]')?.classList.toggle('open'));
    for(const type of types){ state[type] = await loadType(type); }
    applySettings(state.settings || {});
    renderNews(state.news); renderEvents(state.events); renderResults(state.results); renderPeople(state.people); renderGallery(state.gallery); renderDocuments(state.documents); renderPartners(state.partners); renderSocial(state.social);
  }
  init().catch(err=>{ console.error(err); const t=$('[data-toast]'); if(t){t.textContent='Не може да се вчита содржината.'; t.classList.add('show');} });
})();
