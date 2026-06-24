const jobsUrl = 'jobs.json';
let jobs = [];
let filtered = [];
const el = id => document.getElementById(id);
let pageSize = 8;
let currentPage = 1;

const state = {
  showSaved: false,
  bookmarks: new Set(JSON.parse(localStorage.getItem('bookmarks')||'[]'))
}

function saveBookmarks(){
  localStorage.setItem('bookmarks', JSON.stringify(Array.from(state.bookmarks)));
}

function loadJobs(){
  fetch(jobsUrl).then(r=>r.json()).then(data=>{
    const jsonJobs = data.map(j => ({ ...j, datePosted: j.datePosted ? new Date(j.datePosted) : new Date(0) }));
    // load posted jobs from localStorage and merge (posted jobs appear first)
    const postedRaw = JSON.parse(localStorage.getItem('postedJobs')||'[]');
    const postedJobs = postedRaw.map(j => ({ ...j, datePosted: j.datePosted ? new Date(j.datePosted) : new Date() }));
    jobs = [...postedJobs, ...jsonJobs];
    initFilters();
    applyFilters();
  }).catch(err=>{
    console.error('Could not load jobs.json',err);
    jobs = [];
    applyFilters();
  });
}

function initFilters(){
  const roles = Array.from(new Set(jobs.map(j=>j.role))).sort();
  const locs = Array.from(new Set(jobs.map(j=>j.location))).sort();
  const roleSel = el('role');
  const locSel = el('location');
  // reset options
  roleSel.innerHTML = '<option value="">All Roles</option>';
  locSel.innerHTML = '<option value="">All Locations</option>';
  roles.forEach(r=>{const o=document.createElement('option');o.value=r;o.textContent=r;roleSel.appendChild(o)});
  locs.forEach(l=>{const o=document.createElement('option');o.value=l;o.textContent=l;locSel.appendChild(o)});
}

function applyFilters(){
  currentPage = 1;
  const q = el('search').value.toLowerCase();
  const role = el('role').value;
  const location = el('location').value;
  const sort = (el('sort') && el('sort').value) || 'newest';
  filtered = jobs.filter(j=>{
    if(state.showSaved && !state.bookmarks.has(j.id)) return false;
    if(role && j.role!==role) return false;
    if(location && j.location!==location) return false;
    if(!q) return true;
    return (j.title + ' ' + j.company + ' ' + j.description).toLowerCase().includes(q);
  });
  if(sort === 'newest') filtered.sort((a,b)=>b.datePosted - a.datePosted);
  else filtered.sort((a,b)=>a.datePosted - b.datePosted);
  renderJobs(filtered);
}

function renderJobs(list){
  const container = el('jobs');
  container.innerHTML='';
  if(list.length===0){container.innerHTML='<p style="padding:16px;color:#6b7280">No jobs found.</p>'; // hide pagination
    const pag = el('pagination'); if(pag) pag.style.display = 'none';
    return
  }
  // pagination
  const totalPages = Math.max(1, Math.ceil(list.length / pageSize));
  if(currentPage > totalPages) currentPage = totalPages;
  const start = (currentPage-1)*pageSize; const end = start + pageSize;
  const pageList = list.slice(start, end);
  pageList.forEach(j=>{
    const card = document.createElement('div');card.className='job';
    const title = document.createElement('h3');title.textContent=j.title;card.appendChild(title);
    const meta = document.createElement('div');meta.className='meta';meta.textContent=`${j.company} • ${j.location} • ${j.role}`;card.appendChild(meta);
    const actions = document.createElement('div');actions.className='actions';
    const view = document.createElement('button');view.textContent='View';view.onclick=()=>showDetails(j);actions.appendChild(view);
    const save = document.createElement('button');save.textContent = state.bookmarks.has(j.id)?'Saved':'Save';
    save.className = state.bookmarks.has(j.id)?'bookmark':'';
    save.onclick = ()=>{ toggleBookmark(j.id); save.textContent = state.bookmarks.has(j.id)?'Saved':'Save'; save.className = state.bookmarks.has(j.id)?'bookmark':''; updateSavedCount(); };
    actions.appendChild(save);
    card.appendChild(actions);
    container.appendChild(card);
  });
  // update pagination UI
  const pag = el('pagination'); if(pag) pag.style.display = '';
  const pageInfo = el('pageInfo'); if(pageInfo) pageInfo.textContent = `Page ${currentPage} of ${totalPages}`;
  const prev = el('prevPage'); const next = el('nextPage'); if(prev) prev.disabled = currentPage <= 1; if(next) next.disabled = currentPage >= totalPages;
  updateSavedCount();
}

function showDetails(j){
  const modal = el('modal');
  const body = el('modalBody');
  body.innerHTML = `
    <h2>${j.title}</h2>
    <div class="meta">${j.company} • ${j.location} • ${j.role}</div>
    <p>${j.description}</p>
    <p><strong>Type:</strong> ${j.type || 'N/A'}</p>
    <p><strong>Posted:</strong> ${j.datePosted && j.datePosted.toISOString().slice(0,10)}</p>
    <p>
      <a href="${j.applyUrl}" target="_blank" class="applyLink">Apply / More</a>
      <button id="modalBookmark" class="bookmarkBtn">${state.bookmarks.has(j.id)?'Saved':'Save'}</button>
    </p>
  `;
  modal.setAttribute('aria-hidden','false');
  const mb = document.getElementById('modalBookmark');
  if(mb){ mb.addEventListener('click', ()=>{ toggleBookmark(j.id); mb.textContent = state.bookmarks.has(j.id)?'Saved':'Save'; updateSavedCount(); renderJobs(filtered); }); }
}

function closeModal(){ el('modal').setAttribute('aria-hidden','true'); }

function toggleBookmark(id){
  if(state.bookmarks.has(id)) state.bookmarks.delete(id); else state.bookmarks.add(id);
  saveBookmarks();
}

function updateSavedCount(){
  const span = el('savedCount'); if(span) span.textContent = state.bookmarks.size;
}

/* Theme handling */
function getSavedTheme(){ return localStorage.getItem('theme') || 'light'; }
function applyTheme(t){
  document.documentElement.setAttribute('data-theme', t);
  const btn = el('themeToggle'); if(btn) btn.textContent = t === 'dark' ? '☀️ Light' : '🌙 Dark';
}
function toggleTheme(){ const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark'; localStorage.setItem('theme', next); applyTheme(next); }

function init(){
  // debounce search input
  let debounceTimer;
  el('search').addEventListener('input', ()=>{ clearTimeout(debounceTimer); debounceTimer = setTimeout(applyFilters, 250); });
  el('role').addEventListener('change',applyFilters);
  el('location').addEventListener('change',applyFilters);
  if(el('sort')) el('sort').addEventListener('change',applyFilters);
  el('closeModal').addEventListener('click',closeModal);
  // close modal on Escape
  document.addEventListener('keydown', (e)=>{ if(e.key === 'Escape') closeModal(); });
  el('showSaved').addEventListener('click',()=>{ state.showSaved = !state.showSaved; el('showSaved').textContent = state.showSaved? 'All Jobs' : 'Saved Jobs'; applyFilters(); });
  updateSavedCount();
  // theme init
  applyTheme(getSavedTheme());
  if(el('themeToggle')) el('themeToggle').addEventListener('click', toggleTheme);
  // menu toggle
  const menuToggle = el('menuToggle');
  const navLinks = el('navLinks');
  if(menuToggle && navLinks){
    menuToggle.addEventListener('click', ()=>{ navLinks.classList.toggle('open'); });
    // close nav when clicking a link
    navLinks.addEventListener('click', (e)=>{ if(e.target.tagName === 'A' || e.target.tagName === 'BUTTON'){ navLinks.classList.remove('open'); } });
  }
  // wire Saved nav item to existing saved toggle
  const navSaved = el('navSaved'); if(navSaved){ navSaved.addEventListener('click', (e)=>{ e.preventDefault(); el('showSaved').click(); }); }
  // smooth scroll for nav links
  document.querySelectorAll('.nav-links a[href^="#"]').forEach(a=>{
    a.addEventListener('click', (e)=>{
      e.preventDefault(); const id = a.getAttribute('href').slice(1); if(!id) return; const target = document.getElementById(id); if(target){ target.scrollIntoView({behavior:'smooth', block:'start'}); }
    });
  });
  // active nav highlight using IntersectionObserver
  const sections = document.querySelectorAll('main .page-section, #jobs');
  const observer = new IntersectionObserver((entries)=>{
    entries.forEach(en=>{
      const id = en.target.id; const link = document.querySelector(`.nav-links a[href="#${id}"]`);
      if(en.isIntersecting){ if(link) link.classList.add('active'); }
      else{ if(link) link.classList.remove('active'); }
    });
  },{threshold:0.4});
  sections.forEach(s=>observer.observe(s));

  // Post Job modal handling
  const postBtn = el('postJobBtn'); const postModal = el('postModal'); const closePost = el('closePostModal');
  if(postBtn && postModal){ postBtn.addEventListener('click', ()=>{ postModal.setAttribute('aria-hidden','false'); }); }
  if(closePost) closePost.addEventListener('click', ()=>{ postModal.setAttribute('aria-hidden','true'); });
  const postForm = el('postForm');
  if(postForm){ postForm.addEventListener('submit', (ev)=>{
    ev.preventDefault(); const fd = new FormData(postForm); const newJob = {
      id: 'job-' + (Date.now()),
      title: fd.get('title'), company: fd.get('company'), location: fd.get('location'), role: fd.get('role'), description: fd.get('description'), applyUrl: fd.get('applyUrl') || '#', datePosted: new Date()
    };
    jobs.unshift(newJob); // add to top
    // persist posted jobs so they survive reloads
    const postedRaw = JSON.parse(localStorage.getItem('postedJobs')||'[]');
    postedRaw.unshift({ ...newJob, datePosted: newJob.datePosted.toISOString() });
    localStorage.setItem('postedJobs', JSON.stringify(postedRaw));
    // refresh filters and UI
    initFilters(); applyFilters(); postModal.setAttribute('aria-hidden','true'); postForm.reset();
  }); }
  // pagination buttons
  const prev = el('prevPage'); const next = el('nextPage');
  if(prev) prev.addEventListener('click', ()=>{ gotoPage(-1); });
  if(next) next.addEventListener('click', ()=>{ gotoPage(1); });
  loadJobs();
}

// pagination controls
function gotoPage(delta){ currentPage = Math.max(1, currentPage + delta); applyFilters(); }

document.addEventListener('DOMContentLoaded',init);
