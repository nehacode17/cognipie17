/* ═══════════════════════════════════════════
   CogniPie — script.js
   ═══════════════════════════════════════════ */

/* ─── THEME ─── */
function toggleTheme() {
  const html = document.documentElement;
  const isDark = html.getAttribute('data-theme') === 'dark';
  const next = isDark ? 'light' : 'dark';
  html.setAttribute('data-theme', next);
  localStorage.setItem('cognipie_theme', next);
  const btn = document.getElementById('themeToggleBtn');
  btn.innerHTML = next === 'dark'
    ? '<i class="fa-solid fa-sun"></i> <span>Light Mode</span>'
    : '<i class="fa-solid fa-moon"></i> <span>Dark Mode</span>';
}

/* ─── SIDEBAR MOBILE ─── */
function toggleSidebar() {
  const nav = document.getElementById('sidebar');
  const overlay = document.getElementById('sidebarOverlay');
  nav.classList.toggle('open');
  overlay.style.display = nav.classList.contains('open') ? 'block' : 'none';
}

function toggleCollapse(groupId, labelEl) {
  const group = document.getElementById(groupId);
  const isNowCollapsed = group.classList.toggle('collapsed');
  labelEl.classList.toggle('collapsed', isNowCollapsed);
}

/* ─── CURSOR ─── */
const cursorDot = document.getElementById('cursorDot');
const cursorRing = document.getElementById('cursorRing');
let mouseX = 0, mouseY = 0, ringX = 0, ringY = 0;
window.addEventListener('mousemove', e => {
  mouseX = e.clientX; mouseY = e.clientY;
  cursorDot.style.left = mouseX + 'px'; cursorDot.style.top = mouseY + 'px';
});
function animateRing() {
  ringX += (mouseX - ringX) * 0.15; ringY += (mouseY - ringY) * 0.15;
  cursorRing.style.left = ringX + 'px'; cursorRing.style.top = ringY + 'px';
  requestAnimationFrame(animateRing);
}
animateRing();

function attachHover() {
  document.querySelectorAll('button,a,input,select,textarea,.card,.timeline-card,.job-card,.book-card,.project-card,.oss-card,.academy-card,.nl-item,.nav-label,.social-btn,.legal-link').forEach(el => {
    el.addEventListener('mouseenter', () => {
        cursorRing.classList.add('hovered');
        el.classList.add('pointer-active');
    });
    el.addEventListener('mouseleave', () => {
        cursorRing.classList.remove('hovered');
        el.classList.remove('pointer-active');
    });
  });
}

/* ─── TYPING ANIMATION ─── */
const phrases = [
  'Empowering the Next Generation of QA.',
  'Master Test Automation.',
  'Ace API Testing.',
  'Build Your QA Career.',
  'Grow with the QA Community.'
];
let pIdx = 0, cIdx = 0, deleting = false;
function typeLoop() {
  const el = document.getElementById('typingText');
  if (!el) return;
  const phrase = phrases[pIdx];
  el.textContent = deleting ? phrase.substring(0, cIdx--) : phrase.substring(0, cIdx++);
  if (!deleting && cIdx > phrase.length) { deleting = true; setTimeout(typeLoop, 1800); return; }
  if (deleting && cIdx < 0) { deleting = false; pIdx = (pIdx + 1) % phrases.length; }
  setTimeout(typeLoop, deleting ? 38 : 78);
}

/* ─── COOKIE HELPERS ─── */
function setCookie(name, value, days) {
  const d = new Date();
  d.setTime(d.getTime() + days * 24 * 60 * 60 * 1000);
  document.cookie = `${name}=${encodeURIComponent(value)};expires=${d.toUTCString()};path=/`;
}
function getCookie(name) {
  const ca = document.cookie.split(';');
  for (let c of ca) {
    const cv = c.trim();
    if (cv.startsWith(name + '=')) return decodeURIComponent(cv.substring(name.length + 1));
  }
  return null;
}

/* ═══════════════════════════════════════════
   ADMIN CONTENT STUDIO — data layer
   CMS is the *working copy* every public page renders from.
   DATA (from data.js) stays untouched as the factory default,
   used for "Reset to defaults" and for computing the exported file.
   ═══════════════════════════════════════════ */
const CMS_STORAGE_KEY = 'cognipie_cms_v1';
const CMS_KEYS = ['hero','stats','mission','contact','events','blogs','services','careers','books','academy','projects','openSourceProjects','newsletters','testimonials','qaTools'];

function defaultCmsData() {
  const out = {};
  CMS_KEYS.forEach(k => { out[k] = JSON.parse(JSON.stringify(DATA[k] || (Array.isArray(DATA[k]) ? [] : {}))); });
  return out;
}

function loadCmsData() {
  try {
    const raw = localStorage.getItem(CMS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      // backfill any keys added after a user's browser already had a saved copy
      CMS_KEYS.forEach(k => { if (!(k in parsed)) parsed[k] = JSON.parse(JSON.stringify(DATA[k])); });
      return parsed;
    }
  } catch {}
  return defaultCmsData();
}

function saveCmsData() {
  localStorage.setItem(CMS_STORAGE_KEY, JSON.stringify(CMS));
}

let CMS = loadCmsData();

/* ─── AUTH (blog read requires signup) ─── */
const AUTH_CONFIG = {
  storageKey: 'cognipie_user',
  membersKey: 'cognipie_members',
  adminSessionKey: 'cognipie_admin_session',
  // Set your Google OAuth Web client ID (Google Cloud Console → APIs & Services → Credentials)
  googleClientId: ''
};

let pendingBlogId = null;
let pendingAction = null;

function getCurrentUser() {
  try {
    const raw = localStorage.getItem(AUTH_CONFIG.storageKey);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function isSignedUp() {
  const u = getCurrentUser();
  return !!(u && u.email && u.name);
}

function saveCurrentUser(user) {
  localStorage.setItem(AUTH_CONFIG.storageKey, JSON.stringify(user));
  setUserName(user.name);
}

function parseGoogleJwt(token) {
  const payload = token.split('.')[1];
  const json = atob(payload.replace(/-/g, '+').replace(/_/g, '/'));
  return JSON.parse(json);
}

function completeSignup({ name, email, provider }) {
  const members = JSON.parse(localStorage.getItem(AUTH_CONFIG.membersKey) || '[]');
  const existing = members.find(m => m.email === email);
  const member = existing || { id: Date.now(), name, email, provider, status: 'pending', joinedAt: Date.now() };
  if (!existing) members.push(member);
  localStorage.setItem(AUTH_CONFIG.membersKey, JSON.stringify(members));
  saveCurrentUser(member);
  closeModal('signupModal');
  showToast(`Thanks, ${name.split(' ')[0]}! Your membership is awaiting approval.`, 'success');
  if (pendingAction === 'blog') { pendingAction = null; showToast('We will unlock blog publishing after approval.', 'success'); }
}

function showSignupModal() {
  openModal('signupModal');
  initGoogleSignIn();
}

function closeSignupModal() {
  pendingBlogId = null;
  closeModal('signupModal');
}

function initGoogleSignIn() {
  const host = document.getElementById('googleSignInHost');
  const divider = document.getElementById('signupDivider');
  const intro = document.getElementById('signupIntroText');
  if (!host) return;
  host.innerHTML = '';
  if (!AUTH_CONFIG.googleClientId) {
    // Google sign-in isn't configured yet — hide it entirely rather than
    // showing a developer-facing message. Users just see the email form below.
    host.style.display = 'none';
    if (divider) divider.style.display = 'none';
    if (intro) intro.textContent = 'Create a free account to unlock full articles.';
    return;
  }
  host.style.display = '';
  if (divider) divider.style.display = '';
  if (intro) intro.textContent = 'Create a free account with Google or the form below to unlock full articles.';
  if (!window.google?.accounts?.id) {
    host.innerHTML = `<button type="button" class="btn btn-google" disabled><i class="fa-brands fa-google"></i> Loading Google…</button>`;
    setTimeout(initGoogleSignIn, 300);
    return;
  }
  google.accounts.id.initialize({
    client_id: AUTH_CONFIG.googleClientId,
    callback: handleGoogleCredential,
    auto_select: false
  });
  google.accounts.id.renderButton(host, {
    type: 'standard',
    theme: 'outline',
    size: 'large',
    text: 'continue_with',
    width: host.offsetWidth || 400
  });
}

function handleGoogleCredential(response) {
  try {
    const p = parseGoogleJwt(response.credential);
    const email = p.email || '';
    const name = p.name || email.split('@')[0] || 'User';
    if (!email) {
      showToast('Could not read your Google account. Try the form instead.', 'success');
      return;
    }
    completeSignup({ name, email, provider: 'google' });
  } catch {
    showToast('Google sign-in failed. Please use the signup form.', 'success');
  }
}

function submitSignupForm(e) {
  e.preventDefault();
  const name = document.getElementById('signupName').value.trim();
  const email = document.getElementById('signupEmail').value.trim().toLowerCase();
  const password = document.getElementById('signupPassword').value;
  const confirm = document.getElementById('signupPasswordConfirm').value;
  if (!name || !email) {
    showToast('Please enter your name and email.', 'success');
    return;
  }
  if (password.length < 6) {
    showToast('Password must be at least 6 characters.', 'success');
    return;
  }
  if (password !== confirm) {
    showToast('Passwords do not match.', 'success');
    return;
  }
  completeSignup({ name, email, provider: 'form' });
  e.target.reset();
}

function isApprovedMember() { return isSignedUp() && getCurrentUser().status === 'approved'; }
function startBlogSubmission() {
  if (!isSignedUp()) { pendingAction = 'blog'; showSignupModal(); return; }
  if (!isApprovedMember()) { showToast('Your membership is awaiting admin approval.', 'success'); return; }
  openModal('blogSubmitModal');
}

function submitCommunityBlog(e) {
  e.preventDefault();
  const user = getCurrentUser();
  const blogs = JSON.parse(localStorage.getItem('cognipie_user_blogs') || '[]');
  blogs.unshift({ id: Date.now(), title: document.getElementById('blogTitle').value.trim(), category: document.getElementById('blogCategory').value, excerpt: document.getElementById('blogExcerpt').value.trim(), content: document.getElementById('blogContent').value.trim(), author: user.name, authorRole: 'Community contributor', date: new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }), readTime: '4 min read', img: 'https://images.unsplash.com/photo-1455390582262-044cdead277a?q=80&w=800&auto=format&fit=crop', stats: { likes: 0, loves: 0, insightful: 0 }, status: 'pending' });
  localStorage.setItem('cognipie_user_blogs', JSON.stringify(blogs));
  userBlogs = blogs;
  closeModal('blogSubmitModal'); e.target.reset();
  showToast('Blog submitted. An admin will review it shortly.', 'success');
}

/* ─── USER NAME ─── */
function getUserName() {
  const u = getCurrentUser();
  if (u?.name) return u.name;
  return getCookie('cognipie_name') || localStorage.getItem('cognipie_name') || null;
}
function setUserName(name) {
  setCookie('cognipie_name', name, 365);
  localStorage.setItem('cognipie_name', name);
  updateGreeting(name);
}
function updateGreeting(name) {
  const el = document.getElementById('userGreeting');
  if (el) el.textContent = name && name !== 'Guest' ? `Hello, ${name} 👋` : 'Hello, Guest';
}

/* ─── WELCOME POPUP ─── */
function saveWelcomeName(forceName) {
  const input = document.getElementById('welcomeNameInput');
  const name = forceName || (input ? input.value.trim() : '') || 'Guest';
  setUserName(name);
  localStorage.setItem('cognipie_welcomed', '1');
  closeModal('welcomeModal');
}

/* ─── TOAST ─── */
function showToast(msg, type = 'success') {
  const t = document.getElementById('toast');
  t.innerHTML = `<i class="fa-solid fa-${type === 'success' ? 'circle-check' : 'circle-exclamation'}"></i> ${msg}`;
  t.className = `toast show ${type}`;
  setTimeout(() => { t.className = 'toast'; }, 3500);
}

/* ─── MODALS ─── */
function openModal(id) { document.getElementById(id).classList.add('open'); }
function closeModal(id) { document.getElementById(id).classList.remove('open'); }
function showGuestModal() { startBlogSubmission(); }

/* ─── NAV / TABS ─── */
let activeNavId = 'nav-home';
let currentReadSection = 'blogs';

function switchTab(id, btn) {
  // Update sidebar active state even if no button passed (via ID search)
  const targetId = btn ? btn.id : `nav-${id}`;
  const targetBtn = document.getElementById(targetId);

  document.querySelectorAll('.section').forEach(s => {
    s.classList.remove('active');
    s.querySelectorAll('.animate-up').forEach(el => { el.style.animation = 'none'; el.offsetHeight; el.style.animation = null; });
  });

  document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
  if (targetBtn) targetBtn.classList.add('active');
  activeNavId = targetId;

  document.getElementById(id).classList.add('active');
  window.scrollTo({ top: 0, behavior: 'smooth' });
  // close mobile sidebar
  document.getElementById('sidebar').classList.remove('open');
  document.getElementById('sidebarOverlay').style.display = 'none';
  render();
}

function isAdmin() { return localStorage.getItem(AUTH_CONFIG.adminSessionKey) === 'true'; }
function refreshAccountActions() {
  const el = document.getElementById('accountActions');
  if (!el) return;
  const user = getCurrentUser();
  if (isAdmin()) el.innerHTML = '<button class="btn btn-secondary" onclick="switchTab(\'admin-hub\',document.getElementById(\'nav-admin\'))"><i class="fa-solid fa-shield-halved"></i> Open admin</button><button class="btn" onclick="logoutAdmin()"><i class="fa-solid fa-arrow-right-from-bracket"></i> Admin sign out</button>';
  else if (user) el.innerHTML = `<div style="font-size:.78rem;color:var(--text-muted);">${user.status === 'approved' ? '<i class="fa-solid fa-circle-check" style="color:var(--success);"></i> Approved member' : '<i class="fa-solid fa-clock" style="color:var(--warning);"></i> Approval pending'}</div><button class="btn btn-secondary" onclick="openAdminLogin()"><i class="fa-solid fa-lock"></i> Admin sign in</button>`;
  else el.innerHTML = '<button class="btn btn-gradient" onclick="showSignupModal()"><i class="fa-solid fa-user-plus"></i> Join community</button><button class="btn btn-secondary" onclick="openAdminLogin()"><i class="fa-solid fa-lock"></i> Admin sign in</button>';
}
function toggleAdminView() {
  const adminSection = document.getElementById('admin-section');
  if (adminSection) adminSection.style.display = isAdmin() ? 'block' : 'none';
  refreshAccountActions();
  render();
}
function openAdminLogin() { openModal('adminLoginModal'); }
function submitAdminLogin(e) {
  e.preventDefault();
  const email = document.getElementById('adminEmail').value.trim().toLowerCase();
  const password = document.getElementById('adminPassword').value;
  if (email !== 'crypto@cognipie.com' || password !== 'Lukewarm99!') { showToast('Those admin credentials do not match.', 'error'); return; }
  localStorage.setItem(AUTH_CONFIG.adminSessionKey, 'true'); closeModal('adminLoginModal'); e.target.reset(); toggleAdminView();
  switchTab('admin-hub', document.getElementById('nav-admin')); showToast('Admin workspace unlocked.', 'success');
}
function logoutAdmin() { localStorage.removeItem(AUTH_CONFIG.adminSessionKey); toggleAdminView(); switchTab('home', document.getElementById('nav-home')); showToast('Admin session ended.', 'success'); }

/* ─── BLOG READER ─── */
let allBlogs = [...CMS.blogs];
let activeBlogTag = 'All';

function openReader(id) {
  const b = allBlogs.find(x => x.id === id);
  if (!b) return;
  currentReadSection = activeNavId.replace('nav-', '');
  document.getElementById('readTitle').innerText = b.title;
  document.getElementById('readAuthor').innerText = b.author;
  document.getElementById('readRole').innerText = b.authorRole || 'QA Professional';
  document.getElementById('readDate').innerText = `${b.date} · ${b.readTime}`;
  document.getElementById('readAvatarInitials').innerText = b.author.charAt(0).toUpperCase();
  const stats = b.stats || { likes: 0, loves: 0, insightful: 0 };
  document.getElementById('readMeta').innerHTML = `
    <div style="display:flex;gap:12px;margin-bottom:15px;color:var(--text-muted);font-size:.85rem;">
      <span><i class="fa-solid fa-thumbs-up" style="color:var(--accent-1);"></i> ${stats.likes}</span>
      <span><i class="fa-solid fa-heart" style="color:var(--danger);"></i> ${stats.loves}</span>
      <span><i class="fa-solid fa-lightbulb" style="color:var(--warning);"></i> ${stats.insightful}</span>
    </div>
    ${(b.tags || []).map(t => `<span class="badge bg-approved">${t}</span>`).join('')}
  `;
  document.getElementById('readContent').innerText = b.content;
  document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
  document.getElementById('read-view').classList.add('active');
  window.scrollTo(0, 0);
}

function closeReader() {
  document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
  const target = currentReadSection || 'blogs';
  const el = document.getElementById(target);
  if (el) el.classList.add('active'); else document.getElementById('blogs').classList.add('active');
  window.scrollTo(0, 0);
}

/* ─── BLOG FILTER ─── */
function filterBlogs() {
  const q = (document.getElementById('blogSearch')?.value || '').toLowerCase();
  const filtered = allBlogs.filter(b => {
    const matchTag = activeBlogTag === 'All' || b.category === activeBlogTag;
    const matchQ = b.title.toLowerCase().includes(q) || (b.excerpt || '').toLowerCase().includes(q) || b.category.toLowerCase().includes(q);
    return matchTag && matchQ;
  });
  renderBlogGrid(filtered, 'blogContainer');
}

function setTag(tag, btn) {
  activeBlogTag = tag;
  document.querySelectorAll('#blogFilters .tag-btn').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');
  filterBlogs();
}

/* ─── ADMIN INLINE EDIT/DELETE (shown directly on cards across every tab when signed in as admin) ─── */
function adminCardControls(type, item) {
  if (!isAdmin()) return '';
  const idx = CMS[type].indexOf(item);
  if (idx === -1) return '';
  const label = String(item.title || item.name || item.subject || 'this item').replace(/'/g, "\\'").replace(/"/g, '&quot;');
  return `<div class="admin-card-controls" onclick="event.stopPropagation()">
    <button class="icon-btn" title="Edit in Content Studio" onclick="studioJumpToEdit('${type}',${idx})"><i class="fa-solid fa-pen"></i></button>
    <button class="icon-btn danger" title="Delete" onclick="studioJumpToDelete('${type}',${idx},'${label}')"><i class="fa-solid fa-trash"></i></button>
  </div>`;
}
function studioJumpToEdit(type, idx) {
  studioActiveType = type;
  studioEditingIndex = idx;
  switchTab('content-studio', document.getElementById('nav-studio'));
}
function studioJumpToAdd(type) {
  studioActiveType = type;
  studioEditingIndex = -1;
  switchTab('content-studio', document.getElementById('nav-studio'));
}
function renderAdminAddBar(barId, type, label) {
  const el = document.getElementById(barId);
  if (!el) return;
  el.innerHTML = isAdmin()
    ? `<button class="btn btn-secondary admin-add-btn" onclick="studioJumpToAdd('${type}')"><i class="fa-solid fa-plus"></i> Add ${label}</button>`
    : '';
}
function studioJumpToDelete(type, idx, label) {
  if (!confirm(`Delete "${label}"? This can't be undone in this browser (Reset to defaults restores the originals).`)) return;
  CMS[type].splice(idx, 1);
  saveCmsData();
  render();
  showToast('Deleted. Export data.js when ready to publish this change to all visitors.', 'success');
}

function renderBlogGrid(list, containerId) {
  const el = document.getElementById(containerId);
  if (!el) return;
  el.innerHTML = list.length ? list.map(b => `
    <div class="card" onclick="openReader(${b.id})" style="cursor:pointer;">
      <div class="card-img-wrapper"><img class="card-img" src="${b.img}" alt="${b.title}" loading="lazy"></div>
      <div class="card-body">
        ${adminCardControls('blogs', b)}
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
          <span class="badge bg-approved">${b.category}</span>
          <div style="display:flex;gap:8px;font-size:.75rem;color:var(--text-muted);">
            <span><i class="fa-solid fa-heart" style="color:var(--danger);"></i> ${b.stats?.loves || 0}</span>
            <span><i class="fa-solid fa-thumbs-up" style="color:var(--accent-1);"></i> ${b.stats?.likes || 0}</span>
          </div>
        </div>
        <h3>${b.title}</h3>
        <p>${b.excerpt || (b.content || '').substring(0,110) + '…'}</p>
        <div class="card-footer">
          <div style="display:flex;align-items:center;gap:8px;font-weight:700;font-size:.82rem;color:var(--text-main);">
            <div class="author-av">${b.author.charAt(0)}</div>${b.author}
          </div>
          <span style="color:var(--accent-1);font-size:.78rem;font-weight:600;">${b.readTime}</span>
        </div>
      </div>
    </div>`).join('') : '<p style="color:var(--text-muted);">No blogs found.</p>';
  attachHover();
}

/* ─── TESTIMONIALS SLIDER ─── */
let slideIdx = 0;
let sliderTimer = null;

function renderTestimonials() {
  renderAdminAddBar('testimonialsAdminBar', 'testimonials', 'Testimonial');
  const items = CMS.testimonials;
  const track = document.getElementById('testimonialTrack');
  const dots = document.getElementById('sliderDots');
  if (!track) return;
  track.innerHTML = items.map(t => `
    <div class="testimonial-card">
      <div style="font-size:2.2rem;color:var(--accent-1);opacity:.25;line-height:1;flex-shrink:0;"><i class="fa-solid fa-quote-left"></i></div>
      <div style="flex:1;">
        ${adminCardControls('testimonials', t)}
        <p class="t-text">"${t.text}"</p>
        <div class="t-author">
          <img src="${t.img}" alt="${t.name}" onerror="this.style.display='none'">
          <div>
            <div class="t-name">${t.name}</div>
            <div class="t-role">${t.role}</div>
            <div class="t-achiev"><i class="fa-solid fa-trophy"></i> ${t.achievement}</div>
          </div>
        </div>
      </div>
    </div>`).join('');
  dots.innerHTML = items.map((_, i) =>
    `<button class="slider-dot ${i === 0 ? 'active' : ''}" onclick="goSlide(${i})"></button>`).join('');
  setSlide(0);
  if (sliderTimer) clearInterval(sliderTimer);
  sliderTimer = setInterval(() => setSlide((slideIdx + 1) % items.length), 5000);
}

function setSlide(i) {
  slideIdx = i;
  const track = document.getElementById('testimonialTrack');
  if (track) track.style.transform = `translateX(-${i * 100}%)`;
  document.querySelectorAll('.slider-dot').forEach((d, idx) => d.classList.toggle('active', idx === i));
}
function goSlide(i) { setSlide(i); }

/* ─── EVENTS ─── */
function renderHomeEvents() {
  const list = CMS.events.filter(e => !e.past).slice(0, 3);
  const el = document.getElementById('homeEvents');
  if (!el) return;
  el.innerHTML = list.map(e => `
    <div class="card">
      <div class="card-img-wrapper"><img class="card-img" src="${e.img}" alt="${e.title}" loading="lazy"></div>
      <div class="card-body">
        ${adminCardControls('events', e)}
        <span class="badge ${e.priceType === 'Free' ? 'bg-approved' : 'bg-warning'}" style="margin-bottom:10px;display:inline-block;">${e.priceType}</span>
        <h3>${e.title}</h3>
        <p>${e.desc}</p>
        <div class="card-footer">
          <span style="font-size:.8rem;color:var(--text-muted);"><i class="fa-regular fa-calendar"></i> ${e.date}</span>
          ${e.link ? `<a href="${e.link}" target="_blank" class="btn btn-gradient" style="padding:7px 14px;font-size:.8rem;"><i class="fa-solid fa-arrow-up-right-from-square"></i> Visit Site</a>` : ''}
        </div>
      </div>
    </div>`).join('');
  attachHover();
}

let activeEventsTab = 'upcoming';

function switchEventsTab(tab) {
  activeEventsTab = tab;
  renderEventsTimeline();
}

function renderEventsTimeline() {
  const el = document.getElementById('eventsTimeline');
  if (!el) return;

  const upcoming = CMS.events.filter(e => !e.past);
  const past = CMS.events.filter(e => e.past);

  const tabButtons = `
    <div class="filter-bar" style="margin-bottom:24px;">
      <button class="tag-btn ${activeEventsTab === 'upcoming' ? 'active' : ''}" onclick="switchEventsTab('upcoming')">Upcoming Events</button>
      <button class="tag-btn ${activeEventsTab === 'past' ? 'active' : ''}" onclick="switchEventsTab('past')">Past Events</button>
      ${isAdmin() ? `<button class="btn btn-secondary admin-add-btn" style="margin-left:auto;" onclick="studioJumpToAdd('events')"><i class="fa-solid fa-plus"></i> Add Event</button>` : ''}
    </div>
  `;

  if (activeEventsTab === 'upcoming') {
    el.innerHTML = `
      ${tabButtons}
      <div style="background:rgba(37,99,235,.05);border:1px solid rgba(37,99,235,.12);border-radius:14px;padding:16px 20px;margin-bottom:28px;font-size:.9rem;color:var(--text-muted);">
        <i class="fa-solid fa-circle-info" style="color:var(--accent-1);"></i>
        <strong style="color:var(--text-main);">We curate global events — we don't host them.</strong>
        Click <em>Visit Official Site</em> to register directly on the event's official website. We list both <span style="color:var(--success);font-weight:700;">Free</span> and <span style="color:var(--warning);font-weight:700;">Paid</span> events.
      </div>
      <div class="timeline">${upcoming.map(e => timelineCard(e, false)).join('')}</div>
    `;
  } else {
    el.innerHTML = `
      ${tabButtons}
      <div style="background:rgba(100,100,100,.05);border:1px solid rgba(100,100,100,.15);border-radius:14px;padding:16px 20px;margin-bottom:28px;font-size:.9rem;color:var(--text-muted);">
        <i class="fa-solid fa-globe" style="color:var(--accent-1);"></i>
        <strong style="color:var(--text-main);">These global events have concluded.</strong>
        Listed here for reference only. Check <button onclick="switchEventsTab('upcoming')" style="background:none;border:none;color:var(--accent-1);font-weight:700;font-size:.9rem;text-decoration:underline;cursor:pointer;">upcoming events</button> to register for future ones.
      </div>
      <div class="timeline">${past.map(e => timelineCard(e, true)).join('')}</div>
    `;
  }
  attachHover();
}

function timelineCard(e, isPast) {
  const parts = e.date.split(' ');
  const month = parts[0]?.substring(0, 3) || '';
  const day = parts[1]?.replace(',', '') || '';
  const badgeClass = e.priceType === 'Free' ? 'badge bg-approved' : 'badge bg-warning';
  return `
    <div class="timeline-item">
      <div class="timeline-dot" style="${isPast ? 'background:var(--text-muted);' : ''}"></div>
      <div class="timeline-card" style="${isPast ? 'opacity:.75;' : ''}">
        <div class="timeline-date-block">
          <span class="t-month">${month}</span>
          <span class="t-day">${day || '—'}</span>
        </div>
        <div class="timeline-info">
          ${adminCardControls('events', e)}
          <div class="timeline-meta" style="margin-bottom:8px;">
            <span class="${badgeClass}">${e.priceType || 'Paid'}</span>
            <span class="meta-chip"><i class="fa-solid fa-wifi" style="font-size:.7rem;"></i> ${e.mode}</span>
            <span class="meta-chip"><i class="fa-solid fa-location-dot" style="font-size:.7rem;"></i> ${e.location}</span>
          </div>
          <h3>${e.title}</h3>
          <p>${e.desc}</p>
          <div style="margin-top:14px;">
            ${e.link ? `<a href="${e.link}" target="_blank" class="btn btn-gradient" style="display:inline-flex;align-items:center;gap:8px;padding:10px 20px;font-size:.88rem;">
              <i class="fa-solid fa-arrow-up-right-from-square"></i> ${isPast ? 'View Event Details' : 'Visit Official Site'}
            </a>` : ''}
          </div>
        </div>
      </div>
    </div>`;
}

function getRegistration(eventId) {
  return JSON.parse(localStorage.getItem('cognipie_regs') || '[]').includes(eventId);
}
function registerEvent(eventId) {
  if (!isSignedUp()) { showSignupModal(); return; }
  if (!isApprovedMember()) { showToast('Your membership needs approval before event registration.', 'success'); return; }
  const regs = JSON.parse(localStorage.getItem('cognipie_regs') || '[]');
  if (!regs.includes(eventId)) { regs.push(eventId); localStorage.setItem('cognipie_regs', JSON.stringify(regs)); }
  showToast('You are registered! Check hello@cognipie.com for confirmation.', 'success');
  renderEventsTimeline();
}

/* ─── SERVICES ─── */
function renderServices() {
  renderAdminAddBar('servicesAdminBar', 'services', 'Service');
  const el = document.getElementById('servicesContainer');
  if (!el) return;
  el.innerHTML = CMS.services.map(s => `
    <div class="service-card">
      ${adminCardControls('services', s)}
      <div style="display:flex;align-items:center;gap:14px;">
        <div style="width:48px;height:48px;border-radius:12px;display:flex;align-items:center;justify-content:center;font-size:1.3rem;background:${s.color}18;color:${s.color};border:1px solid ${s.color}28;flex-shrink:0;">
          <i class="fa-solid ${s.icon}"></i>
        </div>
        <div>
          <h3 style="font-size:1.05rem;font-weight:700;color:var(--text-main);">${s.title}</h3>
          <span style="font-size:.75rem;font-weight:700;color:${s.color};">${s.price}</span>
        </div>
      </div>
      <p style="color:var(--text-muted);font-size:.88rem;line-height:1.6;">${s.desc}</p>
      <ul class="service-features">${s.features.map(f => `<li>${f}</li>`).join('')}</ul>
      <button class="btn btn-gradient" style="width:100%;margin-top:auto;padding:11px;" onclick="openServiceModal('${s.title.replace(/'/g,"\\'")}')">
        <i class="fa-solid fa-paper-plane"></i> Inquire Now
      </button>
    </div>`).join('');
  attachHover();
}

function openServiceModal(title) {
  document.getElementById('serviceModalTitle').innerText = title;
  openModal('serviceModal');
}

/* ─── CAREERS ─── */
function renderCareers() {
  renderAdminAddBar('careersAdminBar', 'careers', 'Job');
  const el = document.getElementById('careersContainer');
  if (!el) return;
  el.innerHTML = CMS.careers.map(c => `
    <div class="job-card">
      ${adminCardControls('careers', c)}
      <div class="job-card-left">
        <div class="job-meta">
          <span class="badge bg-approved">${c.type}</span>
          <span class="meta-chip"><i class="fa-solid fa-location-dot" style="font-size:.7rem;"></i> ${c.location}</span>
          <span class="meta-chip"><i class="fa-solid fa-briefcase" style="font-size:.7rem;"></i> ${c.experience}</span>
          <span style="font-size:.72rem;color:var(--text-muted);">${c.posted}</span>
        </div>
        <h3>${c.title}</h3>
        <p style="color:var(--accent-1);font-size:.82rem;font-weight:600;margin-bottom:6px;">${c.company}</p>
        <p>${c.desc}</p>
        <div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:6px;">${c.skills.map(sk => `<span class="skill-tag">${sk}</span>`).join('')}</div>
      </div>
      <div class="job-card-right">
        <span class="salary-text">${c.salary}</span>
        <button class="btn btn-gradient" style="padding:10px 16px;font-size:.82rem;" onclick="openApplyModal('${c.title.replace(/'/g,"\\'")} @ ${c.company.replace(/'/g,"\\'")}')">
          Apply Now <i class="fa-solid fa-arrow-right"></i>
        </button>
        <span style="font-size:.72rem;color:var(--text-muted);display:block;margin-top:6px;">${c.posted}</span>
      </div>
    </div>`).join('');
  attachHover();
}

function openApplyModal(title) {
  document.getElementById('applyModalTitle').innerText = title;
  openModal('applyModal');
}

/* ─── ACADEMY ─── */
function renderAcademy() {
  renderAdminAddBar('academyAdminBar', 'academy', 'Course');
  const el = document.getElementById('academyContainer');
  if (!el) return;
  el.innerHTML = CMS.academy.map(c => `
    <div class="academy-card">
      ${adminCardControls('academy', c)}
      <div style="display:flex;align-items:center;gap:12px;">
        <div style="width:44px;height:44px;border-radius:11px;display:flex;align-items:center;justify-content:center;font-size:1.2rem;background:${c.color}18;color:${c.color};border:1px solid ${c.color}28;flex-shrink:0;">
          <i class="fa-solid ${c.icon}"></i>
        </div>
        <div>
          <h3 style="font-size:1.05rem;font-weight:700;color:var(--text-main);">${c.title}</h3>
          <div style="font-size:.75rem;color:var(--text-muted);">${c.level} &bull; ${c.duration}</div>
        </div>
      </div>
      <p style="color:var(--text-muted);font-size:.88rem;line-height:1.6;">${c.desc}</p>
      <ul class="academy-topics">${c.topics.map(t => `<li>${t}</li>`).join('')}</ul>
      ${c.webinar === true
        ? `<a href="https://workshop.cognipie.com" target="_blank" class="btn btn-gradient" style="width:100%;padding:11px;font-size:.88rem;">
            <i class="fa-solid fa-video"></i> Join Upcoming Live — workshop.cognipie.com
           </a>`
        : `<div style="display:flex;align-items:center;gap:10px;padding:10px 14px;border-radius:10px;background:var(--input-bg);border:1px solid var(--border-light);color:var(--text-muted);font-size:.85rem;font-weight:600;">
            <i class="fa-solid fa-clock" style="color:var(--accent-1);"></i> Coming Soon — Notify me when registration opens
           </div>`
      }
    </div>`).join('');
  attachHover();
}

/* ─── PROJECTS ─── */
function renderProjects() {
  renderAdminAddBar('projectsAdminBar', 'projects', 'Project');
  renderAdminAddBar('ossAdminBar', 'openSourceProjects', 'Open Source Project');
  const pc = document.getElementById('projectsContainer');
  if (pc) {
    pc.innerHTML = CMS.projects.map(p => `
      <div class="project-card">
        ${adminCardControls('projects', p)}
        <div style="display:flex;align-items:center;justify-content:space-between;">
          <span class="diff-badge" style="background:${p.color}18;color:${p.color};border:1px solid ${p.color}28;">${p.difficulty}</span>
          <span style="font-size:.75rem;color:var(--text-muted);"><i class="fa-solid fa-users"></i> ${p.participants} participants</span>
        </div>
        <h3 style="font-size:1.1rem;font-weight:700;color:var(--text-main);">${p.title}</h3>
        <p style="color:var(--text-muted);font-size:.88rem;line-height:1.6;">${p.desc}</p>
        <div style="display:flex;gap:5px;flex-wrap:wrap;">${p.tech.map(t => `<span class="tech-tag">${t}</span>`).join('')}</div>
        <ul class="objectives-list">${p.objectives.map(o => `<li>${o}</li>`).join('')}</ul>
        <div style="display:flex;justify-content:space-between;font-size:.78rem;color:var(--text-muted);">
          <span><i class="fa-regular fa-clock"></i> Deadline: ${p.deadline}</span>
          <span style="color:${p.color};font-weight:700;">${p.difficulty}</span>
        </div>
      </div>`).join('');
  }

  const oc = document.getElementById('ossContainer');
  if (oc) {
    oc.innerHTML = CMS.openSourceProjects.map(p => `
      <div class="oss-card">
        ${adminCardControls('openSourceProjects', p)}
        <div class="oss-header">
          <i class="fa-brands fa-github" style="font-size:1.4rem;color:var(--text-muted);"></i>
          <div style="flex:1;">
            <div class="oss-name">${p.name}</div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:3px;">
              <span class="oss-stars"><i class="fa-solid fa-star"></i> ${p.stars}</span>
              <span class="oss-lang">${p.lang}</span>
            </div>
          </div>
        </div>
        <p class="oss-desc">${p.desc}</p>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <a href="${p.repo}" target="_blank" class="btn btn-secondary" style="padding:9px 14px;font-size:.8rem;">
            <i class="fa-brands fa-github"></i> View Repo
          </a>
          <button class="btn btn-gradient" style="padding:9px 14px;font-size:.8rem;" onclick="openContributeModal('${p.name}','${p.issue}','${p.repo}','${p.desc.replace(/'/g,"\\'")}')">
            <i class="fa-solid fa-code-branch"></i> Start Contributing
          </button>
        </div>
      </div>`).join('');
  }
  attachHover();
}

function openContributeModal(name, issue, repo, desc) {
  document.getElementById('ossModalName').innerText = name;
  document.getElementById('ossModalDesc').innerText = desc;
  document.getElementById('ossModalIssue').innerText = issue;
  document.getElementById('ossModalLink').href = repo;
  openModal('contributeModal');
}

/* ─── BOOKS & COURSES ─── */
let activeBookCat = 'All';
function renderBooks(cat) {
  renderAdminAddBar('booksAdminBar', 'books', 'Book/Course');
  if (cat !== undefined) activeBookCat = cat;
  const categories = ['All', ...new Set(CMS.books.map(b => b.category))];
  const fEl = document.getElementById('bookFilters');
  if (fEl) {
    fEl.innerHTML = categories.map(c =>
      `<button class="tag-btn ${c === activeBookCat ? 'active' : ''}" onclick="renderBooks('${c}')">${c}</button>`
    ).join('');
  }
  const filtered = activeBookCat === 'All' ? CMS.books : CMS.books.filter(b => b.category === activeBookCat);
  const el = document.getElementById('booksContainer');
  if (!el) return;
  el.innerHTML = filtered.map(b => {
    const isCourse = b.category === 'Free Courses' || b.category === 'Courses';
    const btnColor = isCourse ? 'background:linear-gradient(135deg,#a855f7,#7c3aed);' : '';
    const btnIcon = isCourse ? 'fa-play-circle' : 'fa-amazon';
    const btnText = b.linkLabel || (isCourse ? 'View Course' : 'View on Amazon');
    const btnLink = b.link || b.amazon || '#';
    return `
    <div class="book-card">
      <div class="book-img-wrap">
        <img src="${b.img}" alt="${b.title}" loading="lazy">
        <div style="position:absolute;inset:0;background:linear-gradient(to top,var(--bg-surface) 0%,transparent 55%);z-index:2;"></div>
        <span class="book-badge-abs">${b.badge}</span>
      </div>
      <div class="book-body">
        ${adminCardControls('books', b)}
        <span style="font-size:.68rem;font-weight:800;text-transform:uppercase;letter-spacing:1px;color:${isCourse ? 'var(--accent-2)' : 'var(--accent-1)'};display:block;margin-bottom:4px;">${b.category}</span>
        <h3>${b.title}</h3>
        <div class="book-author">${b.author}</div>
        <div class="star-rating">${'★'.repeat(Math.floor(b.rating))}<span style="color:var(--text-muted);font-size:.75rem;"> ${b.rating}</span></div>
        <p>${b.desc}</p>
        <a href="${btnLink}" target="_blank" class="btn btn-gradient" style="width:100%;margin-top:12px;padding:10px;font-size:.85rem;${btnColor}">
          <i class="fa-solid ${btnIcon}"></i> ${btnText}
        </a>
      </div>
    </div>`;
  }).join('');
  attachHover();
}

/* ─── NEWSLETTERS ─── */
function renderNewsletters() {
  renderAdminAddBar('newslettersAdminBar', 'newsletters', 'Newsletter');
  const el = document.getElementById('newslettersContainer');
  if (!el) return;
  // Group by month-year
  const groups = {};
  CMS.newsletters.forEach(n => {
    const key = `${n.month} ${n.year}`;
    if (!groups[key]) groups[key] = [];
    groups[key].push(n);
  });
  el.innerHTML = Object.keys(groups).map(key => `
    <div class="nl-month-group">
      <div class="nl-month-label"><i class="fa-regular fa-calendar-check"></i> ${key}</div>
      <div class="nl-list">
        ${groups[key].map(n => `
          <div class="nl-item" onclick="openNewsletter(${n.id})">
            <img class="nl-item-img" src="${n.img}" alt="${n.subject}" loading="lazy">
            <div class="nl-item-info">
              <div class="nl-item-edition">Edition ${n.edition}</div>
              <div class="nl-item-subject">${n.subject}</div>
              <div class="nl-item-preview">${n.preview}</div>
            </div>
            <div class="nl-item-date">${n.date}<br><i class="fa-solid fa-chevron-right" style="color:var(--accent-1);margin-top:6px;display:block;"></i></div>
            ${adminCardControls('newsletters', n)}
          </div>`).join('')}
      </div>
    </div>`).join('');
  attachHover();
}

function openNewsletter(id) {
  const n = CMS.newsletters.find(x => x.id === id);
  if (!n) return;
  const contentHtml = n.content.map(block => {
    if (block.type === 'heading') return `<h3 class="nl-section-heading">${block.text}</h3>`;
    if (block.type === 'paragraph') return `<p class="nl-paragraph">${block.text}</p>`;
    if (block.type === 'list') return `<ul class="nl-bullet">${block.items.map(i => `<li>${i}</li>`).join('')}</ul>`;
    return '';
  }).join('');
  document.getElementById('nlModalContent').innerHTML = `
    <div class="nl-modal-header">
      <span class="badge bg-approved" style="margin-bottom:8px;display:inline-block;">Edition ${n.edition}</span>
      <h2>${n.subject}</h2>
      <div class="nl-modal-date"><i class="fa-regular fa-calendar"></i> ${n.date} &bull; The QA Pulse</div>
    </div>
    ${contentHtml}`;
  openModal('nlModal');
}

/* ─── ADMIN: APPROVALS (fixed — was previously wired to a missing function) ─── */
let userBlogs = JSON.parse(localStorage.getItem('cognipie_user_blogs') || '[]');
let adminQueueTab = 'users';

function getAllMembers() { return JSON.parse(localStorage.getItem(AUTH_CONFIG.membersKey) || '[]'); }
function saveMembers(members) { localStorage.setItem(AUTH_CONFIG.membersKey, JSON.stringify(members)); }
function getPendingMembers() { return getAllMembers().filter(m => m.status === 'pending'); }

function setAdminQueue(tab) {
  adminQueueTab = tab;
  const uBtn = document.getElementById('adminTabUsers'), bBtn = document.getElementById('adminTabBlogs');
  if (uBtn) uBtn.classList.toggle('active', tab === 'users');
  if (bBtn) bBtn.classList.toggle('active', tab === 'blogs');
  renderAdmin();
}

function approveMember(id) {
  saveMembers(getAllMembers().map(m => m.id === id ? { ...m, status: 'approved' } : m));
  const current = getCurrentUser();
  if (current && current.id === id) saveCurrentUser({ ...current, status: 'approved' });
  showToast('Member approved — they can now publish blogs.', 'success');
  renderAdmin();
}
function rejectMember(id) {
  saveMembers(getAllMembers().map(m => m.id === id ? { ...m, status: 'rejected' } : m));
  showToast('Membership request declined.', 'success');
  renderAdmin();
}

function approveUserBlog(id) {
  const blog = userBlogs.find(b => b.id === id);
  if (blog) {
    const nextId = CMS.blogs.length ? Math.max(...CMS.blogs.map(b => b.id)) + 1 : 1;
    CMS.blogs.unshift({
      id: nextId, title: blog.title, excerpt: blog.excerpt, content: blog.content,
      category: blog.category, tags: [blog.category], author: blog.author,
      authorRole: blog.authorRole || 'Community Contributor', date: blog.date, readTime: blog.readTime,
      img: blog.img, featured: false, stats: blog.stats || { likes: 0, loves: 0, insightful: 0 }
    });
    saveCmsData();
  }
  userBlogs = userBlogs.map(b => b.id === id ? { ...b, status: 'approved' } : b);
  localStorage.setItem('cognipie_user_blogs', JSON.stringify(userBlogs));
  showToast('Blog approved and published to the Blogs page.', 'success');
  renderAdmin();
}
function rejectUserBlog(id) {
  userBlogs = userBlogs.map(b => b.id === id ? { ...b, status: 'rejected' } : b);
  localStorage.setItem('cognipie_user_blogs', JSON.stringify(userBlogs));
  showToast('Feedback sent — author can revise and resubmit.', 'success');
  renderAdmin();
}

function renderAdmin() {
  const pendingMembers = getPendingMembers();
  const pendingBlogs = userBlogs.filter(b => b.status === 'pending');
  document.getElementById('statApproved').innerText = CMS.blogs.length;
  document.getElementById('statPending').innerText = pendingBlogs.length + pendingMembers.length;
  document.getElementById('statRejected').innerText = userBlogs.filter(b => b.status === 'rejected').length;
  const memberCountEl = document.getElementById('memberQueueCount');
  const blogCountEl = document.getElementById('blogQueueCount');
  if (memberCountEl) memberCountEl.textContent = pendingMembers.length ? `(${pendingMembers.length})` : '';
  if (blogCountEl) blogCountEl.textContent = pendingBlogs.length ? `(${pendingBlogs.length})` : '';

  const el = document.getElementById('adminQueueContainer');
  if (!el) return;

  if (adminQueueTab === 'blogs') {
    el.innerHTML = pendingBlogs.map(b => `
      <div class="card" style="border-top:3px solid var(--accent-1);">
        <div class="card-body">
          <h3>${b.title}</h3>
          <p>${(b.content || '').substring(0, 100)}…</p>
          <div class="card-footer" style="padding-top:14px;margin-top:14px;">
            <div></div>
            <div style="display:flex;gap:8px;">
              <button class="btn-action btn-secondary" style="color:var(--success);" onclick="approveUserBlog(${b.id})"><i class="fa-solid fa-check"></i> Approve</button>
              <button class="btn-action btn-danger" onclick="rejectUserBlog(${b.id})"><i class="fa-solid fa-xmark"></i> Reject</button>
            </div>
          </div>
        </div>
      </div>`).join('') || '<p style="color:var(--text-muted);">Queue empty. All systems normal.</p>';
  } else {
    el.innerHTML = pendingMembers.map(m => `
      <div class="card" style="border-top:3px solid var(--accent-1);">
        <div class="card-body">
          <h3>${m.name}</h3>
          <p>${m.email}<br>Signed up via ${m.provider || 'email'}</p>
          <div class="card-footer" style="padding-top:14px;margin-top:14px;">
            <div></div>
            <div style="display:flex;gap:8px;">
              <button class="btn-action btn-secondary" style="color:var(--success);" onclick="approveMember(${m.id})"><i class="fa-solid fa-check"></i> Approve</button>
              <button class="btn-action btn-danger" onclick="rejectMember(${m.id})"><i class="fa-solid fa-xmark"></i> Reject</button>
            </div>
          </div>
        </div>
      </div>`).join('') || '<p style="color:var(--text-muted);">No pending member sign-ups.</p>';
  }
  attachHover();
}

/* ─── FORM SUBMISSIONS ─── */
function submitServiceInquiry(e) {
  e.preventDefault();
  const service = document.getElementById('serviceModalTitle').innerText;
  const name = document.getElementById('siqName').value;
  const email = document.getElementById('siqEmail').value;
  const msg = document.getElementById('siqMessage').value;
  window.open(`mailto:hello@cognipie.com?subject=${encodeURIComponent('Service Inquiry: ' + service)}&body=${encodeURIComponent(`Name: ${name}\nEmail: ${email}\nMessage: ${msg}`)}`, '_blank');
  closeModal('serviceModal');
  e.target.reset();
  showToast('Inquiry sent! We respond within 24 hours.', 'success');
}

function submitJobApplication(e) {
  e.preventDefault();
  const role = document.getElementById('applyModalTitle').innerText;
  const name = document.getElementById('aplName').value;
  const email = document.getElementById('aplEmail').value;
  const resume = document.getElementById('aplResume').value;
  const msg = document.getElementById('aplMessage').value;
  window.open(`mailto:hello@cognipie.com?subject=${encodeURIComponent('Job Application: ' + role)}&body=${encodeURIComponent(`Name: ${name}\nEmail: ${email}\nResume: ${resume}\nNote: ${msg}`)}`, '_blank');
  closeModal('applyModal');
  e.target.reset();
  showToast('Application submitted! Good luck! 🚀', 'success');
}

function submitProjectForm(e) {
  e.preventDefault();
  const name = document.getElementById('projName').value;
  const proj = document.getElementById('projProject').value;
  const link = document.getElementById('projLink').value;
  const notes = document.getElementById('projNotes').value;
  window.open(`mailto:hello@cognipie.com?subject=${encodeURIComponent('Project Submission: ' + proj)}&body=${encodeURIComponent(`Name: ${name}\nProject: ${proj}\nLink: ${link}\nNotes: ${notes}`)}`, '_blank');
  e.target.reset();
  showToast('Work submitted for review! We will get back to you soon.', 'success');
}

function subscribeNewsletter(e) {
  e.preventDefault();
  const email = document.getElementById('nlEmail').value;
  const subs = JSON.parse(localStorage.getItem('cognipie_subs') || '[]');
  if (subs.includes(email)) { showToast('You are already subscribed!', 'success'); return; }
  subs.push(email);
  localStorage.setItem('cognipie_subs', JSON.stringify(subs));
  window.open(`mailto:hello@cognipie.com?subject=Newsletter+Subscription&body=Please+subscribe:+${encodeURIComponent(email)}`, '_blank');
  e.target.reset();
  showToast('Welcome to The QA Pulse! 🎉 Check your inbox.', 'success');
}

/* ─── HOME HERO & STATS (admin-managed) ─── */
function renderHomeHero() {
  const h = CMS.hero || {};
  const bg = document.getElementById('homeHeroBg');
  const eyebrow = document.getElementById('homeHeroEyebrowText');
  const subtext = document.getElementById('homeHeroSubtext');
  if (bg && h.bgImage) bg.style.backgroundImage = `url('${h.bgImage}')`;
  if (eyebrow && h.eyebrow) eyebrow.textContent = h.eyebrow;
  if (subtext && h.subtext) subtext.textContent = h.subtext;
  if (Array.isArray(h.phrases) && h.phrases.length) phrases.splice(0, phrases.length, ...h.phrases);
}
function renderHomeStats() {
  const el = document.getElementById('homeStatBar');
  if (!el) return;
  el.innerHTML = (CMS.stats || []).map(s => `<div class="stat-item"><span class="stat-num">${s.num}</span><span class="stat-label">${s.label}</span></div>`).join('');
}
function renderMissionVision() {
  const m = CMS.mission || {};
  const mt = document.getElementById('missionTitle'), mb = document.getElementById('missionBody');
  const vt = document.getElementById('visionTitle'), vb = document.getElementById('visionBody');
  if (mt) mt.textContent = m.missionTitle || 'Our Mission';
  if (mb) mb.textContent = m.missionBody || '';
  if (vt) vt.textContent = m.visionTitle || 'Our Vision';
  if (vb) vb.textContent = m.visionBody || '';
}

/* ─── QA TOOLS (public, read-only — admin-managed) ─── */
let activeQaToolCat = 'All';
function renderQaTools() {
  renderAdminAddBar('qaToolsAdminBar', 'qaTools', 'Tool');
  const tools = CMS.qaTools || [];
  const cats = ['All', ...new Set(tools.map(t => t.category))];
  const fEl = document.getElementById('qaToolFilters');
  if (fEl) fEl.innerHTML = cats.map(c => `<button class="tag-btn ${c === activeQaToolCat ? 'active' : ''}" onclick="setQaToolCat('${c}',this)">${c}</button>`).join('');
  const list = activeQaToolCat === 'All' ? tools : tools.filter(t => t.category === activeQaToolCat);
  const el = document.getElementById('qaToolsContainer');
  if (!el) return;
  el.innerHTML = list.map((t, i) => `
    <div class="tool-card">
      ${adminCardControls('qaTools', t)}
      <div class="tool-icon-box" style="background:${t.color || 'var(--accent-1)'};"><i class="fa-solid ${t.icon || 'fa-wrench'}"></i></div>
      <span class="tool-category">${t.category}</span>
      <h3>${t.name}</h3>
      <p class="tool-desc clamped" id="toolDesc-${t.id}">${t.description}</p>
      <button class="tool-readmore" onclick="toggleToolDesc(${t.id})" id="toolReadMore-${t.id}">Read more</button>
      <a class="btn btn-secondary tool-visit" href="${t.url}" target="_blank" rel="noopener"><i class="fa-solid fa-arrow-up-right-from-square"></i> Visit ${t.name}</a>
    </div>`).join('') || '<p style="color:var(--text-muted);">No tools published yet.</p>';
  attachHover();
}
function setQaToolCat(cat, btn) { activeQaToolCat = cat; renderQaTools(); }
function toggleToolDesc(id) {
  const p = document.getElementById(`toolDesc-${id}`);
  const b = document.getElementById(`toolReadMore-${id}`);
  if (!p) return;
  const clamped = p.classList.toggle('clamped');
  b.textContent = clamped ? 'Read more' : 'Show less';
}

/* ─── CONTACT US ─── */
function renderContact() {
  const c = CMS.contact || {};
  const el = document.getElementById('contactInfoPanel');
  if (!el) return;
  el.innerHTML = `
    <h3 style="font-size:1.3rem;font-weight:800;margin-bottom:18px;">Reach us directly</h3>
    <div class="contact-info-row"><i class="fa-solid fa-envelope"></i><div><label>Email</label><a href="mailto:${c.email}">${c.email}</a></div></div>
    <div class="contact-info-row"><i class="fa-solid fa-location-dot"></i><div><label>Location</label><span>${c.address}</span></div></div>
    <div class="legal-links" style="margin-top:24px;padding-top:20px;border-top:1px solid var(--border-light);">
      <div class="social-links" style="justify-content:flex-start;gap:10px;">
        ${c.whatsapp ? `<a href="${c.whatsapp}" target="_blank" class="social-btn whatsapp" title="WhatsApp"><i class="fa-brands fa-whatsapp"></i></a>` : ''}
        ${c.discord ? `<a href="${c.discord}" target="_blank" class="social-btn discord" title="Discord"><i class="fa-brands fa-discord"></i></a>` : ''}
        ${c.linkedin ? `<a href="${c.linkedin}" target="_blank" class="social-btn linkedin" title="LinkedIn"><i class="fa-brands fa-linkedin"></i></a>` : ''}
        ${c.youtube ? `<a href="${c.youtube}" target="_blank" class="social-btn youtube" title="YouTube"><i class="fa-brands fa-youtube"></i></a>` : ''}
      </div>
    </div>`;
}
function submitContactForm(e) {
  e.preventDefault();
  const name = document.getElementById('cName').value;
  const email = document.getElementById('cEmail').value;
  const subject = document.getElementById('cSubject').value || 'Website inquiry';
  const message = document.getElementById('cMessage').value;
  const c = CMS.contact || {};
  window.open(`mailto:${c.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(`Name: ${name}\nEmail: ${email}\n\n${message}`)}`, '_blank');
  e.target.reset();
  showToast('Message ready to send — check your email client.', 'success');
}

/* ─── MASTER RENDER ─── */
function render() {
  const active = document.querySelector('.section.active');
  if (!active) return;
  const id = active.id;
  if (id === 'home') {
    renderHomeHero();
    renderHomeStats();
    renderMissionVision();
    allBlogs = CMS.blogs;
    renderBlogGrid(CMS.blogs.slice(0, 3), 'homeBlogs');
    renderHomeEvents();
    renderTestimonials();
    attachHover();
  }
  if (id === 'blogs') {
    renderAdminAddBar('blogAdminBar', 'blogs', 'Blog');
    allBlogs = CMS.blogs;
    const cats = ['All', ...new Set(CMS.blogs.map(b => b.category))];
    const fEl = document.getElementById('blogFilters');
    if (fEl) fEl.innerHTML = cats.map(c =>
      `<button class="tag-btn ${c === activeBlogTag ? 'active' : ''}" onclick="setTag('${c}',this)">${c}</button>`).join('');
    filterBlogs();
  }
  if (id === 'events') renderEventsTimeline();
  if (id === 'services') renderServices();
  if (id === 'careers') renderCareers();
  if (id === 'academy') renderAcademy();
  if (id === 'projects') renderProjects();
  if (id === 'books') renderBooks();
  if (id === 'qatools') renderQaTools();
  if (id === 'contact') renderContact();
  if (id === 'newsletters') renderNewsletters();
  if (id === 'admin-hub') renderAdmin();
  if (id === 'content-studio') renderStudio();
}

/* ─── INIT ─── */
document.addEventListener('DOMContentLoaded', () => {
  // Theme
  const savedTheme = localStorage.getItem('cognipie_theme') || 'light';
  document.documentElement.setAttribute('data-theme', savedTheme);
  const btn = document.getElementById('themeToggleBtn');
  btn.innerHTML = savedTheme === 'dark'
    ? '<i class="fa-solid fa-sun"></i> <span>Light Mode</span>'
    : '<i class="fa-solid fa-moon"></i> <span>Dark Mode</span>';

  // Name / greeting (signed-up user or legacy welcome name)
  const savedName = getUserName();
  if (savedName) {
    updateGreeting(savedName);
    if (localStorage.getItem('cognipie_welcomed') || isSignedUp()) closeModal('welcomeModal');
  }

  typeLoop();
  render();
  toggleAdminView();
  attachHover();
});

/* ═══════════════════════════════════════════════════════════════
   ADMIN CONTENT STUDIO — generic, schema-driven CRUD engine
   Every content type below renders the same list + edit-form UI;
   only the field list changes per type.
   ═══════════════════════════════════════════════════════════════ */

function escapeHtml(str) { return String(str == null ? '' : str).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c])); }
function escapeAttr(str) { return String(str == null ? '' : str).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;'); }

function nlContentToText(arr) {
  if (!Array.isArray(arr)) return '';
  return arr.map(block => {
    if (block.type === 'heading') return `# ${block.text}`;
    if (block.type === 'list') return (block.items || []).map(i => `- ${i}`).join('\n');
    return block.text || '';
  }).join('\n\n');
}
function nlTextToContent(text) {
  const lines = String(text || '').split('\n');
  const blocks = []; let paraBuf = []; let listBuf = null;
  const flushPara = () => { if (paraBuf.length) { blocks.push({ type: 'paragraph', text: paraBuf.join(' ').trim() }); paraBuf = []; } };
  const flushList = () => { if (listBuf && listBuf.length) { blocks.push({ type: 'list', items: listBuf }); listBuf = null; } };
  lines.forEach(raw => {
    const line = raw.trim();
    if (!line) { flushPara(); flushList(); return; }
    if (line.startsWith('# ')) { flushPara(); flushList(); blocks.push({ type: 'heading', text: line.slice(2).trim() }); return; }
    if (line.startsWith('- ')) { flushPara(); if (!listBuf) listBuf = []; listBuf.push(line.slice(2).trim()); return; }
    flushList(); paraBuf.push(line);
  });
  flushPara(); flushList();
  return blocks;
}

const STUDIO_SCHEMAS = {
  events: {
    label: 'Events', icon: 'fa-calendar-days', titleField: 'title', subField: 'date',
    fields: [
      { key: 'title', label: 'Event title', type: 'text', required: true },
      { key: 'type', label: 'Type', type: 'text', placeholder: 'Conference, Webinar, Fellowship…' },
      { key: 'mode', label: 'Mode', type: 'select', options: ['In-Person', 'Online', 'Hybrid'] },
      { key: 'date', label: 'Date', type: 'text', placeholder: 'e.g. June 15-18, 2026' },
      { key: 'location', label: 'Location', type: 'text' },
      { key: 'desc', label: 'Description', type: 'textarea' },
      { key: 'tags', label: 'Tags (comma-separated)', type: 'tags' },
      { key: 'img', label: 'Cover image URL', type: 'url' },
      { key: 'priceType', label: 'Price', type: 'select', options: ['Free', 'Paid'] },
      { key: 'past', label: 'Mark as past event', type: 'checkbox' },
      { key: 'link', label: 'Registration link', type: 'url' }
    ],
    newItem: () => ({ id: Date.now(), title: 'New Event', type: 'Webinar', mode: 'Online', date: '', location: '', desc: '', tags: [], img: '', priceType: 'Free', past: false, link: '' })
  },
  blogs: {
    label: 'Blogs', icon: 'fa-newspaper', titleField: 'title', subField: 'category',
    fields: [
      { key: 'title', label: 'Title', type: 'text', required: true },
      { key: 'category', label: 'Category', type: 'select', options: ['Automation', 'API Testing', 'Performance Testing', 'AI in QA', 'Career Growth'] },
      { key: 'excerpt', label: 'Excerpt (card preview)', type: 'textarea' },
      { key: 'content', label: 'Full article content', type: 'textarea', rows: 10 },
      { key: 'tags', label: 'Tags (comma-separated)', type: 'tags' },
      { key: 'author', label: 'Author name', type: 'text' },
      { key: 'authorRole', label: 'Author role', type: 'text' },
      { key: 'date', label: 'Publish date', type: 'text' },
      { key: 'readTime', label: 'Read time', type: 'text', placeholder: '6 min read' },
      { key: 'img', label: 'Cover image URL', type: 'url' },
      { key: 'featured', label: 'Feature on Home', type: 'checkbox' }
    ],
    newItem: () => ({ id: Date.now(), title: 'New Post', category: 'Automation', excerpt: '', content: '', tags: [], author: '', authorRole: '', date: new Date().toDateString(), readTime: '5 min read', img: '', featured: false, stats: { likes: 0, loves: 0, insightful: 0 } })
  },
  services: {
    label: 'Services', icon: 'fa-briefcase', titleField: 'title', subField: 'price',
    fields: [
      { key: 'title', label: 'Service title', type: 'text', required: true },
      { key: 'icon', label: 'Icon (Font Awesome class)', type: 'text', placeholder: 'fa-robot' },
      { key: 'color', label: 'Accent color (hex)', type: 'text', placeholder: '#3b82f6' },
      { key: 'desc', label: 'Description', type: 'textarea' },
      { key: 'features', label: 'Key features (comma-separated)', type: 'tags' },
      { key: 'price', label: 'Starting price', type: 'text' }
    ],
    newItem: () => ({ id: Date.now(), title: 'New Service', icon: 'fa-briefcase', color: '#3b82f6', desc: '', features: [], price: '' })
  },
  careers: {
    label: 'Careers', icon: 'fa-user-tie', titleField: 'title', subField: 'company',
    fields: [
      { key: 'title', label: 'Job title', type: 'text', required: true },
      { key: 'company', label: 'Company', type: 'text' },
      { key: 'location', label: 'Location', type: 'text' },
      { key: 'type', label: 'Employment type', type: 'select', options: ['Full-time', 'Part-time', 'Internship', 'Contract'] },
      { key: 'experience', label: 'Experience', type: 'text', placeholder: '2-4 Years' },
      { key: 'skills', label: 'Skills (comma-separated)', type: 'tags' },
      { key: 'salary', label: 'Salary range', type: 'text' },
      { key: 'desc', label: 'Description', type: 'textarea' },
      { key: 'posted', label: 'Posted label', type: 'text', placeholder: '2 days ago' }
    ],
    newItem: () => ({ id: Date.now(), title: 'New Role', company: '', location: '', type: 'Full-time', experience: '', skills: [], salary: '', desc: '', posted: 'Just now' })
  },
  books: {
    label: 'Books & Courses', icon: 'fa-book-open', titleField: 'title', subField: 'author',
    fields: [
      { key: 'title', label: 'Title', type: 'text', required: true },
      { key: 'author', label: 'Author / Instructor', type: 'text' },
      { key: 'category', label: 'Category', type: 'select', options: ['Books', 'Free Courses'] },
      { key: 'desc', label: 'Description', type: 'textarea' },
      { key: 'img', label: 'Cover image URL', type: 'url' },
      { key: 'rating', label: 'Rating (0-5)', type: 'number' },
      { key: 'link', label: 'External link', type: 'url' },
      { key: 'linkLabel', label: 'Link button text', type: 'text', placeholder: 'Get Book on Amazon' },
      { key: 'badge', label: 'Badge text', type: 'text', placeholder: 'Trending' }
    ],
    newItem: () => ({ id: Date.now(), title: 'New Title', author: '', category: 'Books', desc: '', img: '', rating: 4.5, link: '', linkLabel: 'View', badge: '' })
  },
  academy: {
    label: 'Academy Courses', icon: 'fa-graduation-cap', titleField: 'title', subField: 'level',
    fields: [
      { key: 'title', label: 'Course title', type: 'text', required: true },
      { key: 'level', label: 'Level', type: 'select', options: ['Beginner to Pro', 'Beginner', 'Intermediate', 'Advanced'] },
      { key: 'duration', label: 'Duration', type: 'text', placeholder: '6 Weeks' },
      { key: 'icon', label: 'Icon (Font Awesome class)', type: 'text', placeholder: 'fa-robot' },
      { key: 'color', label: 'Accent color (hex)', type: 'text' },
      { key: 'desc', label: 'Description', type: 'textarea' },
      { key: 'topics', label: 'Topics covered (comma-separated)', type: 'tags' },
      { key: 'webinar', label: 'Has a live workshop link', type: 'checkbox' }
    ],
    newItem: () => ({ id: Date.now(), title: 'New Course', level: 'Beginner', duration: '', icon: 'fa-graduation-cap', color: '#3b82f6', desc: '', topics: [], webinar: false })
  },
  projects: {
    label: 'Live Projects', icon: 'fa-terminal', titleField: 'title', subField: 'difficulty',
    fields: [
      { key: 'title', label: 'Project title', type: 'text', required: true },
      { key: 'difficulty', label: 'Difficulty', type: 'select', options: ['Beginner', 'Intermediate', 'Advanced'] },
      { key: 'color', label: 'Accent color (hex)', type: 'text' },
      { key: 'tech', label: 'Tech stack (comma-separated)', type: 'tags' },
      { key: 'desc', label: 'Description', type: 'textarea' },
      { key: 'objectives', label: 'Objectives (comma-separated)', type: 'tags' },
      { key: 'participants', label: 'Participants count', type: 'number' },
      { key: 'deadline', label: 'Deadline', type: 'text', placeholder: 'Open, or a date' }
    ],
    newItem: () => ({ id: Date.now(), title: 'New Project', difficulty: 'Beginner', color: '#10b981', tech: [], desc: '', objectives: [], participants: 0, deadline: 'Open' })
  },
  openSourceProjects: {
    label: 'Open Source Projects', icon: 'fa-code-branch', titleField: 'name', subField: 'lang',
    fields: [
      { key: 'name', label: 'Project name', type: 'text', required: true },
      { key: 'repo', label: 'GitHub repo URL', type: 'url' },
      { key: 'stars', label: 'Star count label', type: 'text', placeholder: '29k+' },
      { key: 'lang', label: 'Primary language(s)', type: 'text' },
      { key: 'desc', label: 'Description', type: 'textarea' },
      { key: 'issue', label: 'Good-first-issue label', type: 'text', placeholder: 'good first issue' }
    ],
    newItem: () => ({ name: 'New Project', repo: '', stars: '', lang: '', desc: '', issue: 'good first issue' })
  },
  newsletters: {
    label: 'Newsletters', icon: 'fa-envelope-open-text', titleField: 'subject', subField: 'date',
    fields: [
      { key: 'edition', label: 'Edition label', type: 'text', placeholder: '#13' },
      { key: 'month', label: 'Month', type: 'text' },
      { key: 'year', label: 'Year', type: 'text' },
      { key: 'date', label: 'Date', type: 'text' },
      { key: 'subject', label: 'Subject line', type: 'text', required: true },
      { key: 'preview', label: 'Preview text', type: 'textarea' },
      { key: 'img', label: 'Cover image URL', type: 'url' },
      { key: 'content', label: 'Body — start a line with "# " for a heading, "- " for a list item, blank line for a new paragraph', type: 'nlcontent', rows: 10 }
    ],
    newItem: () => ({ id: Date.now(), edition: '', month: '', year: '', date: '', subject: 'New Edition', preview: '', img: '', content: [] })
  },
  testimonials: {
    label: 'Testimonials', icon: 'fa-star', titleField: 'name', subField: 'role',
    fields: [
      { key: 'name', label: 'Name', type: 'text', required: true },
      { key: 'role', label: 'Role / Company', type: 'text' },
      { key: 'text', label: 'Quote', type: 'textarea' },
      { key: 'img', label: 'Photo URL', type: 'url' },
      { key: 'achievement', label: 'Achievement badge', type: 'text' }
    ],
    newItem: () => ({ name: 'New Member', role: '', text: '', img: '', achievement: '' })
  },
  qaTools: {
    label: 'QA Tools', icon: 'fa-screwdriver-wrench', titleField: 'name', subField: 'category',
    fields: [
      { key: 'name', label: 'Tool name', type: 'text', required: true },
      { key: 'url', label: 'Website URL', type: 'url', required: true },
      { key: 'category', label: 'Category', type: 'text', placeholder: 'Web Automation, API Testing…' },
      { key: 'icon', label: 'Icon (Font Awesome class)', type: 'text', placeholder: 'fa-robot' },
      { key: 'color', label: 'Accent color (hex)', type: 'text' },
      { key: 'description', label: 'Description (100–200 words)', type: 'textarea', rows: 8 }
    ],
    newItem: () => ({ id: Date.now(), name: 'New Tool', url: '', category: '', icon: 'fa-wrench', color: '#3b82f6', description: '' })
  }
};

const STUDIO_CONTACT_FIELDS = [
  { key: 'email', label: 'Support email', type: 'text' },
  { key: 'phone', label: 'Phone', type: 'text' },
  { key: 'address', label: 'Address / location', type: 'text' },
  { key: 'whatsapp', label: 'WhatsApp link', type: 'url' },
  { key: 'discord', label: 'Discord link', type: 'url' },
  { key: 'linkedin', label: 'LinkedIn link', type: 'url' },
  { key: 'youtube', label: 'YouTube link', type: 'url' },
  { key: 'instagram', label: 'Instagram link', type: 'url' }
];

function fieldToHtml(field, value) {
  const id = `sf_${field.key}`;
  const val = value === undefined || value === null ? '' : value;
  if (field.type === 'textarea' || field.type === 'nlcontent') {
    return `<div class="studio-field"><label>${field.label}</label><textarea id="${id}" rows="${field.rows || 4}" placeholder="${escapeAttr(field.placeholder || '')}">${escapeHtml(val)}</textarea></div>`;
  }
  if (field.type === 'select') {
    return `<div class="studio-field"><label>${field.label}</label><select id="${id}">${field.options.map(o => `<option value="${escapeAttr(o)}" ${o === val ? 'selected' : ''}>${o}</option>`).join('')}</select></div>`;
  }
  if (field.type === 'checkbox') {
    return `<div class="studio-field"><label style="display:flex;align-items:center;gap:8px;cursor:pointer;text-transform:none;letter-spacing:0;font-size:.85rem;"><input type="checkbox" id="${id}" ${val ? 'checked' : ''} style="width:auto;margin:0;"> ${field.label}</label></div>`;
  }
  if (field.type === 'tags') {
    const text = Array.isArray(val) ? val.join(', ') : (val || '');
    return `<div class="studio-field"><label>${field.label}</label><input type="text" id="${id}" value="${escapeAttr(text)}" placeholder="comma, separated, tags"></div>`;
  }
  if (field.type === 'number') {
    return `<div class="studio-field"><label>${field.label}</label><input type="number" id="${id}" value="${escapeAttr(val)}"></div>`;
  }
  return `<div class="studio-field"><label>${field.label}</label><input type="${field.type === 'url' ? 'url' : 'text'}" id="${id}" value="${escapeAttr(val)}" placeholder="${escapeAttr(field.placeholder || '')}"></div>`;
}

function fieldFromForm(field) {
  const el = document.getElementById(`sf_${field.key}`);
  if (!el) return undefined;
  if (field.type === 'checkbox') return el.checked;
  if (field.type === 'tags') return el.value.split(',').map(s => s.trim()).filter(Boolean);
  if (field.type === 'number') return Number(el.value) || 0;
  return el.value;
}

let studioActiveType = 'events';
let studioEditingIndex = null; // null = nothing selected, -1 = creating new, N = editing index N

function switchStudioType(type) {
  studioActiveType = type;
  studioEditingIndex = null;
  renderStudio();
}

function renderStudio() {
  renderStudioNav();
  if (studioActiveType === 'hero') { renderHeroPanel(); return; }
  if (studioActiveType === 'mission') { renderMissionPanel(); return; }
  if (studioActiveType === 'contact') { renderContactPanel(); return; }
  renderStudioList();
  renderStudioFormPanel();
}

function renderStudioNav() {
  const nav = document.getElementById('studioNav');
  if (!nav) return;
  const siteWide = [{ key: 'hero', label: 'Hero & Stats', icon: 'fa-house' }, { key: 'mission', label: 'Mission & Vision', icon: 'fa-bullseye' }, { key: 'contact', label: 'Contact Info', icon: 'fa-address-card' }];
  const contentTypes = Object.keys(STUDIO_SCHEMAS).map(k => ({ key: k, label: STUDIO_SCHEMAS[k].label, icon: STUDIO_SCHEMAS[k].icon }));
  const itemHtml = it => {
    const count = Array.isArray(CMS[it.key]) ? CMS[it.key].length : null;
    return `<button class="studio-nav-item ${studioActiveType === it.key ? 'active' : ''}" onclick="switchStudioType('${it.key}')"><span><i class="fa-solid ${it.icon}" style="width:16px;"></i> ${it.label}</span>${count !== null ? `<span class="count-pill">${count}</span>` : ''}</button>`;
  };
  nav.innerHTML = `<div class="grp">Site-wide</div>${siteWide.map(itemHtml).join('')}<div class="grp">Content types</div>${contentTypes.map(itemHtml).join('')}`;
}

function renderStudioList() {
  const schema = STUDIO_SCHEMAS[studioActiveType];
  const body = document.getElementById('studioBody');
  if (!schema || !body) return;
  const items = CMS[studioActiveType] || [];
  const singular = schema.label.replace(/s$/, '');
  body.innerHTML = `
    <div class="studio-toolbar">
      <div><h3>${schema.label}</h3><div class="sub">${items.length} item${items.length === 1 ? '' : 's'} · changes save instantly to this browser</div></div>
      <button class="btn btn-gradient" onclick="studioAddNew()"><i class="fa-solid fa-plus"></i> Add ${singular}</button>
    </div>
    <div class="studio-table">
      ${items.map((item, i) => `
        <div class="studio-row">
          <span class="drag"><i class="fa-solid fa-grip-vertical"></i></span>
          <span class="r-title">${escapeHtml(item[schema.titleField] || 'Untitled')}</span>
          <span class="r-sub">${escapeHtml(item[schema.subField] || '')}</span>
          <div class="r-actions">
            <button class="icon-btn" title="Move up" onclick="studioMove(${i},-1)" ${i === 0 ? 'disabled' : ''}><i class="fa-solid fa-arrow-up"></i></button>
            <button class="icon-btn" title="Move down" onclick="studioMove(${i},1)" ${i === items.length - 1 ? 'disabled' : ''}><i class="fa-solid fa-arrow-down"></i></button>
            <button class="icon-btn" title="Edit" onclick="studioEdit(${i})"><i class="fa-solid fa-pen"></i></button>
            <button class="icon-btn danger" title="Delete" onclick="studioDelete(${i})"><i class="fa-solid fa-trash"></i></button>
          </div>
        </div>`).join('') || `<div class="studio-empty">No items yet. Click "Add ${singular}" to create the first one.</div>`}
    </div>`;
}

function studioAddNew() { studioEditingIndex = -1; renderStudioFormPanel(); }
function studioEdit(i) { studioEditingIndex = i; renderStudioFormPanel(); }
function studioCancelEdit() { studioEditingIndex = null; renderStudioFormPanel(); }

function studioMove(i, dir) {
  const arr = CMS[studioActiveType];
  const j = i + dir;
  if (j < 0 || j >= arr.length) return;
  [arr[i], arr[j]] = [arr[j], arr[i]];
  saveCmsData();
  renderStudioList();
}

function studioDelete(i) {
  const schema = STUDIO_SCHEMAS[studioActiveType];
  const item = CMS[studioActiveType][i];
  if (!confirm(`Delete "${item[schema.titleField] || 'this item'}"? This can't be undone in this browser (Reset to defaults restores the originals).`)) return;
  CMS[studioActiveType].splice(i, 1);
  saveCmsData();
  studioEditingIndex = null;
  renderStudioList();
  renderStudioFormPanel();
  showToast('Deleted. Export data.js when ready to publish this change.', 'success');
}

function renderStudioFormPanel() {
  const schema = STUDIO_SCHEMAS[studioActiveType];
  const panel = document.getElementById('studioPanel');
  if (!schema || !panel) return;
  if (studioEditingIndex === null) {
    panel.innerHTML = `<div class="studio-placeholder"><i class="fa-solid fa-arrow-pointer" style="font-size:1.6rem;display:block;margin-bottom:10px;opacity:.4;"></i>Select an item to edit, or click "Add" to create a new one.</div>`;
    return;
  }
  const isNew = studioEditingIndex === -1;
  const item = isNew ? schema.newItem() : CMS[studioActiveType][studioEditingIndex];
  panel.innerHTML = `
    <h4>${isNew ? 'New' : 'Edit'} ${schema.label.replace(/s$/, '')}</h4>
    <div>${schema.fields.map(f => fieldToHtml(f, f.type === 'nlcontent' ? nlContentToText(item[f.key]) : item[f.key])).join('')}</div>
    <div class="studio-panel-actions">
      <button class="btn btn-gradient" onclick="studioSave(${isNew ? -1 : studioEditingIndex})"><i class="fa-solid fa-check"></i> Save</button>
      <button class="btn btn-secondary" onclick="studioCancelEdit()">Cancel</button>
    </div>`;
}

function studioSave(indexBeingEdited) {
  const schema = STUDIO_SCHEMAS[studioActiveType];
  const isNew = indexBeingEdited === -1;
  const base = isNew ? schema.newItem() : { ...CMS[studioActiveType][indexBeingEdited] };
  let missingRequired = null;
  schema.fields.forEach(f => {
    let val = fieldFromForm(f);
    if (val === undefined) return;
    if (f.type === 'nlcontent') val = nlTextToContent(val);
    if (f.required && (!val || (Array.isArray(val) && !val.length))) missingRequired = f.label;
    base[f.key] = val;
  });
  if (missingRequired) { showToast(`"${missingRequired}" is required.`, 'error'); return; }
  if (isNew) CMS[studioActiveType].push(base);
  else CMS[studioActiveType][indexBeingEdited] = base;
  saveCmsData();
  studioEditingIndex = null;
  renderStudioList();
  renderStudioFormPanel();
  showToast('Saved. Export data.js when ready to publish this change to all visitors.', 'success');
}

/* ─── Hero & Stats (singleton) ─── */
function renderHeroPanel() {
  const body = document.getElementById('studioBody');
  const panel = document.getElementById('studioPanel');
  if (!body || !panel) return;
  const h = CMS.hero || {}; const stats = CMS.stats || [];
  body.innerHTML = `
    <div class="studio-toolbar"><div><h3>Hero &amp; Stats</h3><div class="sub">Controls the Home page banner and the 4-number stat bar beneath it</div></div></div>
    <div class="studio-field"><label>Eyebrow text</label><input type="text" id="sf_eyebrow" value="${escapeAttr(h.eyebrow || '')}"></div>
    <div class="studio-field"><label>Rotating headline phrases (one per line)</label><textarea id="sf_phrases" rows="5">${escapeHtml((h.phrases || []).join('\n'))}</textarea></div>
    <div class="studio-field"><label>Subtext</label><textarea id="sf_subtext" rows="3">${escapeHtml(h.subtext || '')}</textarea></div>
    <div class="studio-field"><label>Background image URL</label><input type="url" id="sf_bgImage" value="${escapeAttr(h.bgImage || '')}"></div>
    <div class="studio-toolbar" style="margin-top:10px;"><h3 style="font-size:.9rem;">Stat bar (4 tiles)</h3></div>
    <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:14px;">
      ${[0, 1, 2, 3].map(i => `
        <div style="border:1px solid var(--border-light);border-radius:10px;padding:12px;">
          <div class="studio-field"><label>Stat ${i + 1} number</label><input type="text" id="sf_stat${i}num" value="${escapeAttr(stats[i] ? stats[i].num : '')}"></div>
          <div class="studio-field" style="margin-bottom:0;"><label>Stat ${i + 1} label</label><input type="text" id="sf_stat${i}label" value="${escapeAttr(stats[i] ? stats[i].label : '')}"></div>
        </div>`).join('')}
    </div>`;
  panel.innerHTML = `<h4>Save changes</h4><p style="color:var(--text-muted);font-size:.8rem;margin-bottom:16px;">These fields control the very first thing every visitor sees.</p><button class="btn btn-gradient" style="width:100%;" onclick="saveHeroPanel()"><i class="fa-solid fa-check"></i> Save Hero &amp; Stats</button>`;
}
function saveHeroPanel() {
  CMS.hero = {
    eyebrow: document.getElementById('sf_eyebrow').value,
    phrases: document.getElementById('sf_phrases').value.split('\n').map(s => s.trim()).filter(Boolean),
    subtext: document.getElementById('sf_subtext').value,
    bgImage: document.getElementById('sf_bgImage').value
  };
  CMS.stats = [0, 1, 2, 3].map(i => ({
    num: document.getElementById(`sf_stat${i}num`).value,
    label: document.getElementById(`sf_stat${i}label`).value
  }));
  saveCmsData();
  showToast('Hero & stats saved — check the Home tab to preview.', 'success');
}

/* ─── Mission & Vision (singleton) ─── */
function renderMissionPanel() {
  const body = document.getElementById('studioBody');
  const panel = document.getElementById('studioPanel');
  if (!body || !panel) return;
  const m = CMS.mission || {};
  body.innerHTML = `
    <div class="studio-toolbar"><div><h3>Mission &amp; Vision</h3><div class="sub">Shown on the Home page, just below the banner</div></div></div>
    <div class="studio-field"><label>Mission title</label><input type="text" id="sf_missionTitle" value="${escapeAttr(m.missionTitle || '')}"></div>
    <div class="studio-field"><label>Mission body</label><textarea id="sf_missionBody" rows="5">${escapeHtml(m.missionBody || '')}</textarea></div>
    <div class="studio-field"><label>Vision title</label><input type="text" id="sf_visionTitle" value="${escapeAttr(m.visionTitle || '')}"></div>
    <div class="studio-field" style="margin-bottom:0;"><label>Vision body</label><textarea id="sf_visionBody" rows="5">${escapeHtml(m.visionBody || '')}</textarea></div>`;
  panel.innerHTML = `<h4>Save changes</h4><button class="btn btn-gradient" style="width:100%;" onclick="saveMissionPanel()"><i class="fa-solid fa-check"></i> Save Mission &amp; Vision</button>`;
}
function saveMissionPanel() {
  CMS.mission = {
    missionTitle: document.getElementById('sf_missionTitle').value,
    missionBody: document.getElementById('sf_missionBody').value,
    visionTitle: document.getElementById('sf_visionTitle').value,
    visionBody: document.getElementById('sf_visionBody').value
  };
  saveCmsData();
  showToast('Mission & vision saved — check the Home tab to preview.', 'success');
}

/* ─── Contact Info (singleton) ─── */
function renderContactPanel() {
  const body = document.getElementById('studioBody');
  const panel = document.getElementById('studioPanel');
  if (!body || !panel) return;
  const c = CMS.contact || {};
  body.innerHTML = `<div class="studio-toolbar"><div><h3>Contact Info</h3><div class="sub">Shown on the Contact Us page and in the sidebar footer</div></div></div>${STUDIO_CONTACT_FIELDS.map(f => fieldToHtml(f, c[f.key])).join('')}`;
  panel.innerHTML = `<h4>Save changes</h4><button class="btn btn-gradient" style="width:100%;" onclick="saveContactPanel()"><i class="fa-solid fa-check"></i> Save Contact Info</button>`;
}
function saveContactPanel() {
  const next = {};
  STUDIO_CONTACT_FIELDS.forEach(f => { next[f.key] = fieldFromForm(f); });
  CMS.contact = next;
  saveCmsData();
  showToast('Contact info saved.', 'success');
}

/* ─── Import / Export / Reset ─── */
function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function cmsExportJson() {
  downloadBlob(new Blob([JSON.stringify(CMS, null, 2)], { type: 'application/json' }), 'cognipie-content.json');
  showToast('Content exported as JSON (backup / transfer format).', 'success');
}

function cmsImportPrompt() {
  const input = document.createElement('input');
  input.type = 'file'; input.accept = 'application/json';
  input.onchange = () => {
    const file = input.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result);
        CMS_KEYS.forEach(k => { if (parsed[k] !== undefined) CMS[k] = parsed[k]; });
        saveCmsData();
        renderStudio();
        showToast('Content imported. Review each tab, then Export data.js to publish.', 'success');
      } catch (e) {
        showToast('That file is not valid JSON.', 'error');
      }
    };
    reader.readAsText(file);
  };
  input.click();
}

function cmsResetToDefaults() {
  if (!confirm('Reset ALL content in this browser back to the original defaults from data.js? This cannot be undone.')) return;
  CMS = defaultCmsData();
  saveCmsData();
  renderStudio();
  showToast('Content reset to defaults.', 'success');
}

function cmsExportDataJs() {
  const out = {};
  Object.keys(DATA).forEach(k => { out[k] = CMS_KEYS.includes(k) ? CMS[k] : DATA[k]; });
  const body = `/* ═══════════════════════════════════════════
   COGNIEPIE — data.js  (all site content)
   Exported from the Admin Content Studio on ${new Date().toString()}
   ═══════════════════════════════════════════ */

const DATA = ${JSON.stringify(out, null, 2)};
`;
  downloadBlob(new Blob([body], { type: 'text/javascript' }), 'data.js');
  showToast('data.js downloaded — replace assets/js/data.js with it, then commit & push to publish to everyone.', 'success');
}
