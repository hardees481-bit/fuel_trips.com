const toggle = document.querySelector('.menu-toggle');
const nav = document.querySelector('.navigation');

function closeNavigation() {
  nav.classList.remove('open');
  toggle.setAttribute('aria-expanded', 'false');
  toggle.setAttribute('aria-label', 'Open navigation');
}
toggle.addEventListener('click', () => {
  const open = nav.classList.toggle('open');
  toggle.setAttribute('aria-expanded', String(open));
  toggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
});
nav.querySelectorAll('a').forEach(link => link.addEventListener('click', closeNavigation));
const yearLabel = document.getElementById('year');
if (yearLabel) yearLabel.textContent = new Date().getFullYear();

// Team login modal
const modal = document.getElementById('login-modal');
const closeModal = () => {
  modal.classList.remove('open');
  modal.setAttribute('aria-hidden', 'true');
};
document.querySelectorAll('[data-open-login]').forEach(trigger => trigger.addEventListener('click', event => {
  event.preventDefault();
  closeNavigation();
  if (isMenuAdmin) { openAdminDashboard(); return; }
  modal.classList.add('open');
  modal.setAttribute('aria-hidden', 'false');
  document.getElementById('login-email').focus();
}));
modal.querySelector('.modal-close').addEventListener('click', closeModal);
modal.addEventListener('click', event => { if (event.target === modal) closeModal(); });

// Offers card takes visitors directly to the menu items.
const offersCard = document.querySelector('.offers-card');
const goToMenuItems = () => document.getElementById('menu-grid').scrollIntoView({behavior:'smooth', block:'start'});
offersCard.addEventListener('click', goToMenuItems);
offersCard.addEventListener('keydown', event => {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    goToMenuItems();
  }
});

// Expand/collapse additional menu cards.
const viewMoreButton = document.getElementById('view-more');
const initialVisibleCount = document.querySelectorAll('#menu-grid .menu-card:not(.extra-menu)').length;
let menuExpanded = false;
viewMoreButton?.addEventListener('click', () => { menuExpanded = !menuExpanded; filterMenuCards(); });

// The welcome hero starts directly with the burger-making video (no opening photo/modal).
const heroVideo = document.querySelector('.hero-video');
if (heroVideo) {
  let heroPlayAttempted = false;
  const startHeroVideo = () => {
    if (heroPlayAttempted) return;
    heroPlayAttempted = true;
    heroVideo.muted = true;
    const playback = heroVideo.play();
    if (playback && typeof playback.catch === 'function') {
      playback.catch(() => {
        heroPlayAttempted = false;
      });
    }
  };
  heroVideo.addEventListener('canplay', startHeroVideo, { once: true });
  heroVideo.addEventListener('loadeddata', startHeroVideo, { once: true });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && heroVideo.paused) startHeroVideo();
  }, { once: false });
  if (heroVideo.readyState >= 2) startHeroVideo();
}

// Unified gallery viewer: burger video is item 1, followed by the existing photos.
const galleryImages = Array.from(document.querySelectorAll('.gallery-photo img'));
const galleryVideoButton = document.querySelector('.gallery-video');
const galleryTileVideo = galleryVideoButton?.querySelector('video');
const lightbox = document.getElementById('gallery-lightbox');
const lightboxImage = document.getElementById('lightbox-image');
const lightboxVideo = document.getElementById('lightbox-video');
const lightboxCount = document.getElementById('lightbox-count');
let activeGalleryItem = 0;

function showGalleryItem(index) {
  const itemCount = galleryImages.length + 1;
  activeGalleryItem = (index + itemCount) % itemCount;
  if (activeGalleryItem === 0) {
    lightboxImage.hidden = true;
    lightboxVideo.hidden = false;
    lightboxVideo.currentTime = 0;
    const playback = lightboxVideo.play();
    if (playback && typeof playback.catch === 'function') playback.catch(() => {});
  } else {
    lightboxVideo.pause();
    lightboxVideo.hidden = true;
    lightboxImage.hidden = false;
    const source = galleryImages[activeGalleryItem - 1];
    lightboxImage.src = source.src;
    lightboxImage.alt = source.alt;
  }
  lightboxCount.textContent = `${activeGalleryItem + 1} / ${itemCount}`;
}
function openGalleryItem(index) {
  showGalleryItem(index);
  lightbox.classList.add('open');
  lightbox.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
}
function closePhoto() {
  lightbox.classList.remove('open');
  lightbox.setAttribute('aria-hidden', 'true');
  lightboxVideo.pause();
  document.body.style.overflow = '';
}
galleryVideoButton?.addEventListener('click', () => openGalleryItem(0));
document.querySelectorAll('.gallery-photo').forEach(button => {
  button.addEventListener('click', () => openGalleryItem(Number(button.dataset.galleryIndex) + 1));
});
document.querySelector('.lightbox-prev').addEventListener('click', () => showGalleryItem(activeGalleryItem - 1));
document.querySelector('.lightbox-next').addEventListener('click', () => showGalleryItem(activeGalleryItem + 1));
document.querySelector('.lightbox-close').addEventListener('click', closePhoto);
lightbox.addEventListener('click', event => { if (event.target === lightbox) closePhoto(); });

document.addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    closeModal();
    closePhoto();
    closeNavigation();
    closeMenuItem();
    closeAdminEditor(); closeAdminDashboard();
  }
  if (lightbox.classList.contains('open') && event.key === 'ArrowRight') showGalleryItem(activeGalleryItem + 1);
  if (lightbox.classList.contains('open') && event.key === 'ArrowLeft') showGalleryItem(activeGalleryItem - 1);
});

// Secure server-side admin login. Credentials are verified by the API, never in browser code.
let isMenuAdmin = false;
let menuInitialized = false;
let menuLoadVersion = 0;
async function apiRequest(path, options = {}) {
  const response = await fetch(`/api${path}`, { ...options, credentials:'same-origin', headers:{ 'Content-Type':'application/json', ...(options.headers||{}) } });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status===401 && isMenuAdmin && !path.startsWith('/auth/')) setAdmin(false);
    throw new Error(payload.error || `Request failed (${response.status})`);
  }
  return payload;
}
function setAdmin(active, username = '') {
  isMenuAdmin = active;
  const welcomeName = document.getElementById('admin-dashboard-name');
  if (welcomeName) welcomeName.textContent = 'Admin';
  document.getElementById('admin-menu-toolbar').classList.toggle('hidden', !active);
  document.querySelectorAll('[data-open-login]').forEach(el => {el.textContent=active?'ADMIN PORTAL':(el.tagName==='A'?'Login':'LOGIN');});
  document.querySelectorAll('.admin-item-actions').forEach(el=>el.classList.toggle('hidden',!active||!menuInitialized));
  if (!active) { closeAdminDashboard(); closeAdminEditor(); resetOfferForm(); }
}
document.getElementById('login-form').addEventListener('submit', async event => {
  event.preventDefault();
  const form=event.currentTarget;
  const username=document.getElementById('login-email').value.trim(),password=document.getElementById('login-password').value;
  const button=form.querySelector('button[type="submit"]');
  button.disabled=true; button.textContent='PLEASE WAIT...';
  try {
    const loginResult = await apiRequest('/auth/login',{method:'POST',body:JSON.stringify({username,password})});
    form.reset(); document.getElementById('login-role').value='admin'; closeModal(); setAdmin(true, loginResult.username); openAdminDashboard();
    await refreshAdmin();
  } catch(error){alert(error.message);}
  finally{button.disabled=false;button.textContent='LOGIN';}
});
document.getElementById('login-role').value = 'admin';
document.getElementById('login-role').disabled = true;
document.getElementById('login-title').textContent = 'ADMIN LOGIN';
const loginNote = document.querySelector('.login-note');
if (loginNote) loginNote.textContent = 'Sign in using the administrator credentials configured for this website.';

// Click a menu item to view its larger photo and full details in a popup.
const menuItemModal = document.getElementById('menu-item-modal');
const menuItemImage = document.getElementById('menu-item-image');
const menuItemTitle = document.getElementById('menu-item-title');
const menuItemDescription = document.getElementById('menu-item-description');
const menuItemPrice = document.getElementById('menu-item-price');
const closeMenuItem = () => {
  if (!menuItemModal) return;
  menuItemModal.classList.remove('open');
  menuItemModal.setAttribute('aria-hidden', 'true');
  document.body.classList.remove('modal-open');
};
const openMenuItem = card => {
  if (!menuItemModal || !card) return;
  const photo = card.querySelector('.food-photo');
  const title = card.querySelector('h3');
  const description = card.querySelector('.menu-card-copy p');
  const price = card.querySelector('.menu-price');
  menuItemImage.src = photo ? photo.currentSrc || photo.src : '';
  menuItemImage.alt = photo ? photo.alt : (title ? title.textContent.trim() : 'Menu item');
  menuItemTitle.textContent = title ? title.textContent.trim() : 'Menu item';
  menuItemDescription.textContent = description ? description.textContent.trim() : '';
  menuItemPrice.textContent = price ? price.textContent.trim() : '';
  menuItemModal.classList.add('open');
  menuItemModal.setAttribute('aria-hidden', 'false');
  document.body.classList.add('modal-open');
  menuItemModal.querySelector('.menu-item-close').focus();
};
document.querySelectorAll('.menu-card').forEach(card => {
  card.addEventListener('click', () => openMenuItem(card));
  card.addEventListener('keydown', event => {
    if (event.target === card && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      openMenuItem(card);
    }
  });
});
if (menuItemModal) {
  menuItemModal.querySelector('.menu-item-close').addEventListener('click', closeMenuItem);
  menuItemModal.addEventListener('click', event => {
    if (event.target === menuItemModal) closeMenuItem();
  });
}





// Category-based menu navigation and admin menu management.
const MENU_CATEGORIES = [
  'All Items', 'Chicken & More Combos', 'Charbroiled Burgers', 'Chicken & More',
  'Beverages', "Biryani's", 'Starters', 'Veg', 'Non Veg',
  'Veg Starters', 'Non-Veg Starters', 'Sides', 'Breakfast', 'Desserts'
];
const categoryList = document.getElementById('menu-category-list');
const categorySelect = document.getElementById('admin-item-category');
const categoryPanel = document.getElementById('menu-category-panel');
const categoryToggle = document.getElementById('category-menu-toggle');
const menuGrid = document.getElementById('menu-grid');
const adminEditor = document.getElementById('admin-item-modal');
const adminForm = document.getElementById('admin-item-form');
let activeMenuCategory = 'All Items';
let editingMenuCard = null;

function guessMenuCategory(title) {
 const t=title.toLowerCase();
 if (/biryani/.test(t)) return "Biryani's";
 if (/non.?veg starter/.test(t)) return 'Non-Veg Starters';
 if (/veg starter/.test(t)) return 'Veg Starters';
 if (/starter/.test(t)) return 'Starters';
 if (/shake|coca-cola|coffee|drink|beverage|\bteas?\b|juice|water|lemonade|\bmilk\b/.test(t)) return 'Beverages';
 if (/pie|cinnamon|dessert|ice cream|turnover/.test(t)) return 'Desserts';
 if (/fries|hash rounds|crispy curls|onion rings|\bside\b|grits|cup of chili|apple sauce/.test(t)) return 'Sides';
 if (/biscuit|omelet|breakfast|burrito/.test(t)) return 'Breakfast';
 if (/burger|famous star|super star|frisco|mushroom & swiss/.test(t)) return 'Charbroiled Burgers';
 if (/combo/.test(t)) return 'Chicken & More Combos';
 if (/tender|chicken|steak|pork|sausage|bacon|ham|roast beef|hot dog|chili dog|sandwich|wrap/.test(t)) return 'Chicken & More';
 return 'All Items';
}
function makeCategoryButtons() {
  categoryList.innerHTML = '';
  MENU_CATEGORIES.forEach(category => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'menu-category-button' + (category === activeMenuCategory ? ' active' : '');
    button.textContent = category;
    button.addEventListener('click', () => {
      activeMenuCategory = category; menuExpanded = false;
      filterMenuCards();
      makeCategoryButtons();
      // On phones, close the side drawer after choosing a category so the matching items are immediately visible.
      if (window.matchMedia('(max-width: 560px)').matches) {
        categoryPanel.classList.add('hidden');
        categoryToggle.setAttribute('aria-expanded', 'false');
        document.getElementById('menu-grid').scrollIntoView({behavior:'smooth', block:'start'});
      } else {
        categoryPanel.classList.remove('hidden');
        categoryToggle.setAttribute('aria-expanded', 'true');
      }
    });
    categoryList.appendChild(button);
  });
}
function filterMenuCards() {
  let matching=0;
  menuGrid.querySelectorAll('.menu-card').forEach(card => {
    const match=activeMenuCategory==='All Items'||card.dataset.category===activeMenuCategory;
    card.classList.toggle('category-hidden',!match);
    if(match) matching++;
    const extra=match&&matching>initialVisibleCount;
    card.classList.toggle('extra-menu',extra);
    card.classList.toggle('hidden',extra&&!menuExpanded);
  });
  viewMoreButton.classList.toggle('hidden',matching<=initialVisibleCount);
  viewMoreButton.setAttribute('aria-expanded',String(menuExpanded));
  viewMoreButton.textContent=menuExpanded?'VIEW LESS':'VIEW MORE';
}
function addAdminActions(card) {
  if (card.querySelector('.admin-item-actions')) return;
  const actions = document.createElement('div');
  actions.className = 'admin-item-actions hidden';
  const edit = document.createElement('button');
  edit.type = 'button'; edit.textContent = 'EDIT';
  edit.addEventListener('click', event => { event.stopPropagation(); openAdminEditor(card); });
  const remove = document.createElement('button');
  remove.type = 'button'; remove.textContent = 'REMOVE';
  remove.addEventListener('click', event => {
    event.stopPropagation();
    const name = card.querySelector('h3')?.textContent || 'this item';
    if (confirm(`Remove ${name} from the menu?`)) {
      (async () => {
        try {
          if (!card.dataset.id) throw new Error('Initialize the menu first.');
          await apiRequest(`/menu/${card.dataset.id}`, { method: 'DELETE' });
          await loadDatabaseMenu(); renderAdminMenuList();
        } catch (error) { alert(error.message); }
      })();
    }
  });
  actions.append(edit, remove);
  card.querySelector('.menu-card-copy')?.appendChild(actions);
  if (isMenuAdmin && menuInitialized) actions.classList.remove('hidden');
}
function menuItemFromCard(card) {
  return { name: card.querySelector('h3')?.textContent || '', description: card.querySelector('.menu-card-copy p')?.textContent || '', price: card.dataset.price ?? card.querySelector('.menu-price')?.textContent ?? '', category: card.dataset.category || 'All Items', image: card.querySelector('.food-photo')?.getAttribute('src') || 'assets/menu-burger.jpg', available: card.dataset.available !== 'false' };
}
function createMenuCard(item) {
  const card = document.createElement('article');
  card.className = 'menu-card';
  card.dataset.price = item.price || '';
  if (item._id) card.dataset.id = item._id;
  card.dataset.available = String(item.available !== false);
  card.classList.toggle('menu-unavailable', item.available === false);
  card.setAttribute('role', 'button'); card.tabIndex = 0; card.setAttribute('aria-haspopup', 'dialog');
  const image = document.createElement('img');
  image.className = 'food-photo'; image.src = item.image || 'assets/menu-burger.jpg'; image.addEventListener('error',()=>{if(!image.src.endsWith('/assets/menu-burger.jpg'))image.src='assets/menu-burger.jpg';},{once:true}); image.alt = item.name; image.loading = 'lazy';
  const copy = document.createElement('div'); copy.className = 'menu-card-copy';
  const title = document.createElement('h3'); title.textContent = item.name;
  const description = document.createElement('p'); description.textContent = item.description || '';
  const price = document.createElement('strong'); price.className = 'menu-price'; price.textContent = item.price || 'View item details';
  copy.append(title, description, price); card.append(image, copy);
  card.dataset.category = MENU_CATEGORIES.includes(item.category) ? item.category : guessMenuCategory(item.name);
  card.addEventListener('click', () => openMenuItem(card));
  card.addEventListener('keydown', event => { if (event.target === card && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); openMenuItem(card); } });
  addAdminActions(card);
  return card;
}
function openAdminEditor(card = null) {
  if (!isMenuAdmin || !menuInitialized) return alert('Initialize the menu first.');
  editingMenuCard = card;
  document.getElementById('admin-item-heading').textContent = card ? 'EDIT MENU ITEM' : 'ADD MENU ITEM';
  document.getElementById('admin-item-name').value = card?.querySelector('h3')?.textContent || '';
  document.getElementById('admin-item-description').value = card?.querySelector('.menu-card-copy p')?.textContent || '';
  document.getElementById('admin-item-price').value = card?.dataset.price ?? card?.querySelector('.menu-price')?.textContent ?? '';
  document.getElementById('admin-item-upload').value='';
  document.getElementById('admin-item-category').value = card?.dataset.category || 'Charbroiled Burgers';
  document.getElementById('admin-item-image').value = card?.querySelector('.food-photo')?.getAttribute('src') || 'assets/menu-burger.jpg';
  document.getElementById('admin-item-available').checked = card ? card.dataset.available !== 'false' : true;
  adminEditor.classList.add('open'); adminEditor.setAttribute('aria-hidden', 'false');
}
function closeAdminEditor() {
  adminEditor.classList.remove('open'); adminEditor.setAttribute('aria-hidden', 'true');
  editingMenuCard = null;
}
MENU_CATEGORIES.forEach(category => {
  const option = document.createElement('option'); option.value = category; option.textContent = category;
  categorySelect.appendChild(option);
});
menuGrid.querySelectorAll('.menu-card').forEach(card => {
  const title = card.querySelector('h3')?.textContent || '';
  card.dataset.category = guessMenuCategory(title);
  if (!card.dataset.available) card.dataset.available = 'true';
  addAdminActions(card);
});
// Static menu remains visible until MongoDB data is loaded after admin authentication.
makeCategoryButtons();
categoryToggle.addEventListener('click', () => {
  const open = categoryPanel.classList.toggle('hidden') === false;
  categoryToggle.setAttribute('aria-expanded', String(open));
});

// Close the category menu when the user taps/clicks anywhere outside it.
document.addEventListener('pointerdown', event => {
  if (!categoryPanel || categoryPanel.classList.contains('hidden')) return;
  const control = document.querySelector('.menu-category-control');
  if (control && !control.contains(event.target)) {
    categoryPanel.classList.add('hidden');
    categoryToggle.setAttribute('aria-expanded', 'false');
  }
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && categoryPanel && !categoryPanel.classList.contains('hidden')) {
    categoryPanel.classList.add('hidden');
    categoryToggle.setAttribute('aria-expanded', 'false');
    categoryToggle.focus();
  }
});
document.getElementById('admin-add-item').addEventListener('click', () => openAdminEditor());
document.querySelector('.admin-editor-close').addEventListener('click', () => {closeAdminEditor();openAdminDashboard();});
adminEditor.addEventListener('click', event => { if (event.target === adminEditor) {closeAdminEditor();openAdminDashboard();} });
adminForm.addEventListener('submit', async event => {
  event.preventDefault();
  if (!isMenuAdmin) return alert('Only an Admin can manage menu items.');
  const item = { name: document.getElementById('admin-item-name').value.trim(), description: document.getElementById('admin-item-description').value.trim(), price: document.getElementById('admin-item-price').value.trim(), category: categorySelect.value, image: document.getElementById('admin-item-image').value.trim() || 'assets/menu-burger.jpg', available: document.getElementById('admin-item-available').checked };
  const button = adminForm.querySelector('button[type="submit"]'); button.disabled = true;
  try {
    const id=editingMenuCard?.dataset.id;
    await apiRequest(id?`/menu/${id}`:'/menu',{method:id?'PUT':'POST',body:JSON.stringify(item)});
    closeAdminEditor(); await loadDatabaseMenu();

  } catch (error) { alert(error.message); } finally { button.disabled = false; }
});



// Admin portal and database state. Starter menu is never silently reinserted.
const adminDashboard=document.getElementById('admin-dashboard');
const searchField=document.getElementById('admin-menu-search');
const initBox=document.getElementById('admin-menu-initialize');
const starterCards=Array.from(menuGrid.querySelectorAll('.menu-card'));
let databaseOffers=[],adminOffers=[],editingOfferId=null;
const offerForm=document.getElementById('admin-offer-form');
const note=document.querySelector('.menu-price-note');const originalNote=note.textContent;
function updateInitControls(){initBox.classList.toggle('hidden',menuInitialized);document.getElementById('portal-add-menu').disabled=!menuInitialized;document.getElementById('admin-add-item').disabled=!menuInitialized;}
async function loadDatabaseMenu(){
  const version=++menuLoadVersion;
  try{
    const result=await apiRequest('/menu');if(version!==menuLoadVersion)return;
    if(!Array.isArray(result.items)||typeof result.initialized!=='boolean')throw new Error('Unexpected menu response.');
    menuInitialized=result.initialized; note.textContent=originalNote;
    const cards=menuInitialized?result.items.map(createMenuCard):starterCards;
    menuGrid.replaceChildren(...cards,viewMoreButton);filterMenuCards();
    document.querySelectorAll('.admin-item-actions').forEach(el=>el.classList.toggle('hidden',!isMenuAdmin||!menuInitialized));updateInitControls();renderAdminMenuList();
  }catch(error){if(version!==menuLoadVersion)return;note.textContent=originalNote+' Live menu temporarily unavailable; please confirm availability with the store.';if(isMenuAdmin)throw error;console.warn('Live menu unavailable.');}
}
async function loadDatabaseOffers(){databaseOffers=await apiRequest('/offers');renderPublicOffers();if(isMenuAdmin){adminOffers=await apiRequest('/offers?all=1');renderAdminOffers();}}
async function refreshAdmin(){const results=await Promise.allSettled([loadDatabaseMenu(),loadDatabaseOffers()]);const errors=results.filter(x=>x.status==='rejected');if(errors.length)throw new Error(errors.map(x=>x.reason.message).join(' / '));}
function openAdminDashboard(){if(!isMenuAdmin)return;adminDashboard.classList.add('open');adminDashboard.setAttribute('aria-hidden','false');updateInitControls();renderAdminMenuList();renderAdminOffers();}
function closeAdminDashboard(){adminDashboard.classList.remove('open');adminDashboard.setAttribute('aria-hidden','true');}
document.getElementById('admin-dashboard-close').addEventListener('click',closeAdminDashboard);
adminDashboard.addEventListener('click',e=>{if(e.target===adminDashboard)closeAdminDashboard();});
document.querySelectorAll('[data-admin-tab]').forEach(button=>button.addEventListener('click',()=>{
 document.querySelectorAll('[data-admin-tab]').forEach(b=>b.classList.toggle('active',b===button));document.querySelectorAll('.admin-tab-content').forEach(p=>p.classList.add('hidden'));document.getElementById(`admin-tab-${button.dataset.adminTab}`).classList.remove('hidden');if(button.dataset.adminTab==='audit')loadAudit();
}));
document.getElementById('portal-add-menu').addEventListener('click',()=>{if(menuInitialized){closeAdminDashboard();openAdminEditor();}});
document.getElementById('admin-open-portal').addEventListener('click',openAdminDashboard);
document.getElementById('admin-refresh').addEventListener('click',async e=>{const b=e.currentTarget;b.disabled=true;try{await refreshAdmin();}catch(error){alert(error.message);}finally{b.disabled=false;}});
document.getElementById('admin-logout').addEventListener('click',async e=>{const b=e.currentTarget;b.disabled=true;try{await apiRequest('/auth/logout',{method:'POST',body:'{}'});setAdmin(false);}catch(error){alert('Sign-out failed: '+error.message);}finally{b.disabled=false;}});
document.querySelectorAll('[data-init-mode]').forEach(b=>b.addEventListener('click',async()=>{const mode=b.dataset.initMode;if(!confirm(mode==='starter'?'Import the original starter menu into the empty database?':'Start with an empty menu? The sample menu will no longer be shown.'))return;const buttons=initBox.querySelectorAll('button');buttons.forEach(x=>x.disabled=true);try{await apiRequest('/menu/initialize',{method:'POST',body:JSON.stringify({mode})});await loadDatabaseMenu();}catch(error){alert(error.message);await loadDatabaseMenu().catch(()=>{});}finally{buttons.forEach(x=>x.disabled=false);}}));
searchField.addEventListener('input',renderAdminMenuList);
function renderAdminMenuList(){
 const list=document.getElementById('admin-menu-list');list.replaceChildren();if(!isMenuAdmin||!menuInitialized){document.getElementById('admin-menu-count').textContent='';return;}
 const query=searchField.value.trim().toLowerCase();const cards=Array.from(menuGrid.querySelectorAll('.menu-card')).filter(c=>`${c.querySelector('h3').textContent} ${c.dataset.category}`.toLowerCase().includes(query));
 document.getElementById('admin-menu-count').textContent=`${cards.length} matching items`;
 if(!cards.length){list.textContent='No menu items found.';return;}
 cards.forEach(card=>{const row=document.createElement('div');row.className='admin-management-row';const copy=document.createElement('div');const title=document.createElement('strong');title.textContent=card.querySelector('h3').textContent;const detail=document.createElement('small');detail.textContent=[card.dataset.category,card.dataset.price].filter(Boolean).join(' · ');copy.append(title,detail);const available=card.dataset.available!=='false';const status=document.createElement('span');status.className='admin-status '+(available?'is-available':'is-unavailable');status.textContent=available?'Available':'Unavailable';
 const edit=document.createElement('button');edit.type='button';edit.textContent='EDIT';edit.onclick=()=>{closeAdminDashboard();openAdminEditor(card);};
 const toggle=document.createElement('button');toggle.type='button';toggle.textContent=available?'MARK UNAVAILABLE':'MARK AVAILABLE';toggle.onclick=async()=>{toggle.disabled=true;try{const item=menuItemFromCard(card);item.available=!available;await apiRequest(`/menu/${card.dataset.id}`,{method:'PUT',body:JSON.stringify(item)});await loadDatabaseMenu();}catch(error){alert(error.message);}finally{toggle.disabled=false;}};
 const remove=document.createElement('button');remove.type='button';remove.textContent='REMOVE';remove.onclick=async()=>{if(!confirm(`Remove "${title.textContent}"?`))return;remove.disabled=true;try{await apiRequest(`/menu/${card.dataset.id}`,{method:'DELETE'});await loadDatabaseMenu();}catch(error){alert(error.message);}finally{remove.disabled=false;}};
 row.append(copy,status,toggle,edit,remove);list.append(row);});
}
function resetOfferForm(){editingOfferId=null;offerForm.reset();offerForm.querySelector('button[type=submit]').textContent='ADD OFFER';}
document.getElementById('admin-offer-cancel').onclick=resetOfferForm;
function renderAdminOffers(){const list=document.getElementById('admin-offer-list');list.replaceChildren();if(!isMenuAdmin)return;adminOffers.forEach(offer=>{const row=document.createElement('div');row.className='admin-management-row';const copy=document.createElement('div');const title=document.createElement('strong');title.textContent=offer.title;const details=document.createElement('small');details.textContent=[offer.description,offer.valid,offer.expiresAt?`Expires ${new Date(offer.expiresAt).toLocaleString()}`:'',offer.expiresAt&&Date.parse(offer.expiresAt)<=Date.now()?'Expired':''].filter(Boolean).join(' · ');copy.append(title,details);const edit=document.createElement('button');edit.type='button';edit.textContent='EDIT';edit.onclick=()=>{editingOfferId=offer._id;document.getElementById('admin-offer-title').value=offer.title;document.getElementById('admin-offer-description').value=offer.description||'';document.getElementById('admin-offer-valid').value=offer.valid||'';const expiry=document.getElementById('admin-offer-expiry');if(offer.expiresAt){const d=new Date(offer.expiresAt);expiry.value=new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,16);}else expiry.value='';offerForm.querySelector('button[type=submit]').textContent='SAVE OFFER';};const remove=document.createElement('button');remove.type='button';remove.textContent='REMOVE';remove.onclick=async()=>{if(!confirm(`Remove "${offer.title}"?`))return;remove.disabled=true;try{await apiRequest(`/offers/${offer._id}`,{method:'DELETE'});if(editingOfferId===offer._id)resetOfferForm();await loadDatabaseOffers();}catch(error){alert(error.message);}finally{remove.disabled=false;}};row.append(copy,edit,remove);list.append(row);});}
function renderPublicOffers(){const host=document.getElementById('public-offers-list');host.replaceChildren();databaseOffers.filter(o=>!o.expiresAt||Date.parse(o.expiresAt)>Date.now()).forEach(offer=>{const card=document.createElement('article');card.className='public-offer-card';const title=document.createElement('h4');title.textContent=offer.title;const desc=document.createElement('p');desc.textContent=offer.description||'';const valid=document.createElement('small');valid.textContent=offer.valid||'';card.append(title,desc,valid);host.append(card);});}
offerForm.addEventListener('submit',async event=>{event.preventDefault();if(!isMenuAdmin)return;const expiry=document.getElementById('admin-offer-expiry').value;const offer={title:document.getElementById('admin-offer-title').value.trim(),description:document.getElementById('admin-offer-description').value.trim(),valid:document.getElementById('admin-offer-valid').value.trim(),expiresAt:expiry?new Date(expiry).toISOString():null};const b=offerForm.querySelector('button[type=submit]');b.disabled=true;try{await apiRequest(editingOfferId?`/offers/${editingOfferId}`:'/offers',{method:editingOfferId?'PUT':'POST',body:JSON.stringify(offer)});resetOfferForm();await loadDatabaseOffers();}catch(error){alert(error.message);}finally{b.disabled=false;}});
async function loadAudit(){const list=document.getElementById('admin-audit-list');list.textContent='Loading activity…';try{const items=await apiRequest('/audit');list.replaceChildren();if(!items.length)list.textContent='No activity recorded yet.';items.forEach(item=>{const row=document.createElement('div');row.className='admin-management-row';row.textContent=`${new Date(item.createdAt).toLocaleString()} · ${item.username} · ${item.action} · ${item.entity} ${item.entityId||''}`;list.append(row);});}catch(error){list.textContent=error.message;}}
document.getElementById('admin-item-upload').addEventListener('change',async event=>{const file=event.target.files[0];if(!file)return;const save=adminForm.querySelector('button[type=submit]');save.disabled=true;try{if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>10000000)throw new Error('Choose a JPEG, PNG or WebP under 10 MB.');const bitmap=await createImageBitmap(file);const scale=Math.min(1,1000/Math.max(bitmap.width,bitmap.height));const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();let data=canvas.toDataURL('image/jpeg',.85);if(data.length>1000000)data=canvas.toDataURL('image/jpeg',.55);if(data.length>1000000)throw new Error('Image is too large after compression.');document.getElementById('admin-item-image').value=data;}catch(error){alert(error.message);event.target.value='';}finally{save.disabled=false;}});
filterMenuCards();
(async()=>{await Promise.allSettled([loadDatabaseMenu(),loadDatabaseOffers()]);try{const session=await apiRequest('/auth/session');if(session.authenticated){setAdmin(true, session.username);await refreshAdmin();}}catch(error){console.warn('Admin session unavailable.');}})();

// Keep the directions link available if the cross-origin map cannot load.
const locationMapFrame = document.getElementById('location-map-frame');
const locationMap = document.getElementById('location-map');
const mapFallback = document.getElementById('map-fallback');
if (locationMapFrame && locationMap && mapFallback) {
  let mapLoaded = false;
  const showMapFallback = () => {
    locationMap.hidden = true;
    mapFallback.hidden = false;
  };
  const mapLoadTimeout = window.setTimeout(() => {
    if (!mapLoaded) showMapFallback();
  }, 15000);
  locationMap.addEventListener('load', () => {
    try {
      if (locationMap.contentWindow.location.href === 'about:blank') return;
    } catch {
      mapLoaded = true;
      window.clearTimeout(mapLoadTimeout);
      mapFallback.hidden = true;
      locationMap.hidden = false;
      return;
    }
    mapLoaded = true;
    window.clearTimeout(mapLoadTimeout);
    mapFallback.hidden = true;
    locationMap.hidden = false;
  });
  locationMap.addEventListener('error', () => {
    mapLoaded = true;
    window.clearTimeout(mapLoadTimeout);
    showMapFallback();
  }, { once: true });
}

// Restore the standalone popup video without adding any branding overlay.
const videoAdPopup = document.getElementById('video-ad-popup');
const videoAdPlayer = document.getElementById('video-ad-player');
const videoAdError = document.getElementById('video-ad-error');
const videoAdAudio = document.getElementById('video-ad-audio');
if (videoAdPopup && videoAdPlayer && videoAdAudio) {
  let popupClosed = false;
  const updateAudioButton = () => {
    videoAdAudio.setAttribute('aria-pressed', String(!videoAdPlayer.muted));
    videoAdAudio.setAttribute('aria-label', videoAdPlayer.muted ? 'Unmute video' : 'Mute video');
  };
  const openVideoPopup = () => {
    if (popupClosed || videoAdPopup.classList.contains('open')) return;
    videoAdPopup.classList.add('open');
    videoAdPopup.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    const playback = videoAdPlayer.play();
    if (playback && typeof playback.catch === 'function') playback.catch(() => {});
  };
  const closeVideoPopup = () => {
    popupClosed = true;
    videoAdPopup.classList.remove('open');
    videoAdPopup.setAttribute('aria-hidden', 'true');
    videoAdPlayer.pause();
    videoAdPlayer.currentTime = 0;
    document.body.style.overflow = '';
  };
  videoAdPlayer.addEventListener('loadeddata', openVideoPopup, { once: true });
  videoAdPlayer.addEventListener('error', () => {
    videoAdPlayer.hidden = true;
    if (videoAdError) videoAdError.hidden = false;
    openVideoPopup();
  }, { once: true });
  if (videoAdPlayer.readyState >= 2) openVideoPopup();
  videoAdAudio.addEventListener('click', () => {
    videoAdPlayer.muted = !videoAdPlayer.muted;
    updateAudioButton();
  });
  updateAudioButton();
  document.getElementById('video-ad-close').addEventListener('click', closeVideoPopup);
  videoAdPopup.addEventListener('click', event => {
    if (event.target === videoAdPopup) closeVideoPopup();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && videoAdPopup.classList.contains('open')) closeVideoPopup();
  });
}


// Midnight in Rockingham, North Carolina (Eastern Standard Time).
;(() => {
  const target = Date.parse('2027-01-01T00:00:00-05:00');
  const end = Date.parse('2027-01-08T00:00:00-05:00');
  if (Date.now() >= end) return;
  const removeCelebration = installCelebration();
  const banner = document.createElement('section');
  banner.className = 'ny';
  banner.setAttribute('aria-label', 'New Year in Rockingham, North Carolina, Eastern time');
  banner.innerHTML = '<canvas aria-hidden="true"></canvas>'+
    '<div class="ny-title" role="status"><small>Countdown to</small><strong>2027</strong></div>'+
    '<div class="ny-clock" role="timer">'+['Days','Hours','Minutes','Seconds'].map(
      unit => '<div><b></b><small>'+unit+'</small></div>').join('')+'</div>';
  const hero = document.querySelector('.hero');
  hero.before(banner);
  hero.removeAttribute('id');
  banner.id = 'home';
  const clock = banner.querySelector('.ny-clock');
  const numbers = [...clock.querySelectorAll('b')];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let timer, midnight, expired = false;
  function refresh() {
    clearTimeout(timer);
    if (expired) return;
    const now = Date.now();
    if (now >= end) {
      expired = true;
      removeCelebration();
      banner.remove();
      hero.id = 'home';
      cleanup();
      return;
    }
    const seconds = Math.ceil((target-now)/1000);
    if (seconds <= 0) {
      if (!clock.hidden) {
        clock.hidden = true;
        banner.querySelector('small').textContent = 'Happy New Year';
        midnight = performance.now();
      }
      timer = setTimeout(refresh, end-now);
      return;
    }
    const values = [Math.floor(seconds/86400),Math.floor(seconds/3600)%24,Math.floor(seconds/60)%60,seconds%60];
    numbers.forEach((el,i) => {
      const value = String(values[i]).padStart(2,'0');
      if (el.textContent === value) return;
      if (el.textContent && !reduced.matches) el.animate?.([{opacity:.55,transform:'translateY(-3px)'},{opacity:1,transform:'none'}],260);
      el.textContent = value;
    });
    timer = setTimeout(refresh,(target-now-1)%1000+1);
  }

  const canvas = banner.querySelector('canvas');
  const ctx = canvas.getContext('2d',{willReadFrequently:true});
  let w,h,frame,last=-100,visible=true;
  const sparks = Array.from({length:350},()=>[Math.random(),Math.random(),Math.random()]);
  function firework(x,y,r,age) {
    if(age>1) return;
    const spread = 1-Math.pow(1-age,3);
    ctx.save();
    ctx.translate(x,y);
    for(let i=0;i<105;i++){
      const angle=i*2.4, scale=.48+.52*((i*71)%103)/103;
      const dx=Math.cos(angle)*r*scale,dy=Math.sin(angle)*r*scale;
      const fall=r*age*age*.39;
      const px=dx*spread,py=dy*spread+fall;
      const tail=.38*(1-age)+.025;
      ctx.globalAlpha=Math.min(1,age*18,(1-age)*1.7)*(.6+.4*Math.sin(i+age*14));
      ctx.strokeStyle=i%3?'#ffb449':'#fff5c3';
      ctx.lineWidth=i%4?.85:1.5;
      ctx.beginPath();
      ctx.moveTo(px-dx*tail,py-dy*tail-fall*.3);
      ctx.quadraticCurveTo(px-dx*tail*.35,py-dy*tail*.35-fall*.23,px,py);
      ctx.stroke();
      ctx.fillStyle='#fff5c3';
      ctx.fillRect(px-1,py-1,2,2);
    }
    ctx.restore();
  }
  function draw(t) {
    ctx.clearRect(0,0,w,h);
    const mobile=w<=760;
    const finale=midnight!==undefined && !reduced.matches && performance.now()-midnight<6500;
    for(let side=0;side<2;side++){
      ctx.save();
      if(side){ctx.translate(w,0);ctx.scale(-1,1)}
      const reach=mobile?w*.38:w*.32;
      const radius=Math.min(h*.53,w*(mobile?.154:.09));
      firework(w*(mobile?.145:.115),h*(mobile?.28:.41),radius,((t+side*1.57+.95)%4.2)/3.4);
      firework(w*.032,h*.62,radius*.56,((t+side*.87+2.5)%3.5)/2.9);
      if(finale) firework(w*(mobile?.22:.24),h*.36,radius*.8,((t+side*.6)%1.45)/1.45);
      for(let i=0;i<24;i++){
        const k=i/23;
        ctx.strokeStyle='rgba(245,179,75,'+(i===12?.95:.12+.17*k)+')';
        ctx.lineWidth=i===12?1.6:.55;
        ctx.beginPath();
        ctx.moveTo(0,h*(.56+.38*k));
        ctx.bezierCurveTo(reach*.35,h*(1.22-.35*k),reach*.63,h*(.74+.28*k+.06*Math.sin(t+k)),reach,h*1.05);
        ctx.stroke();
      }
      ctx.restore();
    }
    for(const [a,b,c] of sparks){
      const x=a*w, y=((b+1-(t*.025*c)%1)%1)*h;
      const edge=Math.min(a,1-a);
      const size=c*c*2+.5;
      ctx.globalAlpha=(.5+.48*Math.sin(80*b+t*2))*(edge<(mobile?.17:.2)?1:.18);
      ctx.fillStyle='#ffda84';
      ctx.fillRect(x,y,size,size);
      if(c>.94){ctx.fillRect(x-3,y+.6,8,.8);ctx.fillRect(x+.6,y-3,.8,8)}
    }
    ctx.globalAlpha=1;
  }
  function animate(ms){
    if(ms-last>=32){draw(ms/1000);last=ms}
    frame=requestAnimationFrame(animate);
  }
  function resize(){
    cancelAnimationFrame(frame);
    if(!ctx || !visible || document.hidden || expired) return;
    w=banner.clientWidth;h=banner.clientHeight;
    const d=Math.min(devicePixelRatio||1,2);
    canvas.width=w*d;canvas.height=h*d;
    ctx.setTransform(d,0,0,d,0,0);
    draw(reduced.matches?0:performance.now()/1000);
    if(!reduced.matches) frame=requestAnimationFrame(animate);
  }
  const size=new ResizeObserver(resize);
  const view=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;resize()});
  function resume(){refresh();resize()}
  function cleanup(){
    size.disconnect();view.disconnect();cancelAnimationFrame(frame);
    reduced.removeEventListener('change',resize);
    document.removeEventListener('visibilitychange',resume);
    window.removeEventListener('pageshow',resume);
  }
  size.observe(banner);view.observe(banner);
  reduced.addEventListener('change',resize);
  document.addEventListener('visibilitychange',resume);
  window.addEventListener('pageshow',resume);
  refresh();
})();
// Each ornament is clipped to its own section and sits outside the controls.
function installCelebration() {
  const sections = [...document.querySelectorAll('.site-header,.hero,.timings-strip,.menu-section,.inside-section,.location-section,.site-footer')];
  const layers = sections.map(section=>{
    const layer=document.createElement('div');
    layer.className='gala';
    layer.setAttribute('aria-hidden','true');
    if(section.matches('.timings-strip')) section.prepend(layer); else section.append(layer);
    return layer;
  });
  const observer=new IntersectionObserver(entries=>entries.forEach(e=>e.target.classList.toggle('in-view',e.isIntersecting)),{rootMargin:'80px'});
  const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
  function render(layer,index){
    const host=layer.parentElement;
    const w=document.documentElement.clientWidth,h=host.clientHeight;
    const key=w+'-'+h;
    if(layer.dataset.size===key)return;
    layer.dataset.size=key;
    layer.style.left=-host.getBoundingClientRect().left+'px';
    layer.style.width=w+'px';
    const phone=w<760, gold='url(#foil'+index+')', light=index===0||index===3||index===5;
    const ink=light?'#be7815':'#ffe09b';
    const margin=index===4?host.firstElementChild.getBoundingClientRect().left+parseFloat(getComputedStyle(host.firstElementChild).paddingLeft):
      host.getBoundingClientRect().left+parseFloat(getComputedStyle(host).paddingLeft);
    const edge=Math.max(12,margin-4);
    let seed=913+index;
    const rand=()=> (seed=seed*16807%2147483647)/2147483647;
    const star=(x,y,r)=>`<g transform="translate(${x} ${y}) scale(${r/10})"><path class="glint" style="animation-delay:-${rand()*4}s" fill="${ink}" d="M0 -13Q1 -1 10 0Q1 1 0 13Q-1 1 -10 0Q-1 -1 0 -13Z"/></g>`;
    const bloom=(x,y,r,delay)=>`<g transform="translate(${x} ${y}) scale(${r/100})"><g class="bloom" style="animation-delay:-${delay}s">${repeat(52,i=>{
      const d=48+rand()*46;
      return `<g transform="rotate(${i*360/52})"><path d="M0 14 Q-2 45 0 ${d-7} Q3 42 0 14" fill="${i%2?gold:ink}"/><circle cy="${d}" r="${1+rand()*1.7}" fill="${ink}"/></g>`;
    })}</g>${star(0,0,13)}</g>`;
    const curl=(x,y,s,angle)=>`<g transform="translate(${x} ${y}) rotate(${angle}) scale(${s})"><g class="curl">
      <path fill="#a56011" d="M-13 20Q-26 28 12 45L14 32Q-9 27 -9 13ZM-12 61Q-21 69 10 85L12 73Q-8 68 -7 56Z"/>
      <path fill="${gold}" d="M3 0Q-18 8 -14 25Q-12 19 10 8ZM13 31C21 40 -18 47 -13 65C-11 58 24 52 13 31ZM12 73Q14 80 -7 94L0 106Q19 86 12 73Z"/></g></g>`;
    const wave=(length,height)=>`<g transform="translate(0 ${h}) scale(${length/400} ${-height/100})">${repeat(13,i=>`<path d="M-2 ${95-i*5} C100 ${-48+i*6} 195 ${65-i*4} 400 -2" fill="none" stroke="${gold}" stroke-width="${i===3?5:1}" opacity="${i===3?1:.6}"/>`)}<path class="shine" d="M0 80 C100 -30 195 53 400 -2" fill="none" stroke="#fff6cb" stroke-width="2.5"/></g>`;
    const dial=`<g transform="translate(${w-(phone?61:Math.min(175,w*.14))} ${phone?58:152}) scale(${phone?.43:Math.min(1,w/1300)})">
      <circle r="102" fill="#1c0c06" fill-opacity=".43" stroke="${gold}" stroke-width="3"/><circle r="95" stroke="${gold}" fill="none"/>
      ${repeat(60,i=>`<path transform="rotate(${i*6})" d="M0 -89v${i%5?5:11}" stroke="${ink}" stroke-width="${i%5?1:3}"/>`)}
      ${repeat(12,i=>`<text font-family="Georgia,serif" font-size="16" fill="#ffedbf" text-anchor="middle" x="${65*Math.sin(i*Math.PI/6)}" y="${5-65*Math.cos(i*Math.PI/6)}">${'XII I II III IV V VI VII VIII IX X XI'.split(' ')[i]}</text>`)}
      <path fill="${gold}" d="M0 5L-4 -37L0 -48L4 -37Z M0 5L-34 -57L-38 -66L-29 -58Z"/>
      <path class="second-hand" d="M0 15V-77" stroke="#fff1bd" stroke-width="1.5"/><circle r="5" fill="${gold}"/>${star(72,-71,15)}${star(-90,44,11)}</g>`;
    let art='';
    for(let side=0;side<2;side++){
      art+=`<g transform="translate(${side?w:0} 0) scale(${side?-1:1} 1)">`;
      const space=index===1?(phone?16:w*.057):edge;
      const count=Math.ceil(h/(phone?46:27));
      art+=repeat(count,i=>{
        const x=space*(.08+.8*rand()), y=h*(i+rand())/count;
        return i%4===0?star(x,y,Math.min(space*.32,5+rand()*9)):`<circle cx="${x}" cy="${y}" r="${.8+rand()*1.9}" fill="${ink}"/>`;
      });
      if(index===0){
        if(!phone)art+=bloom(0,h*.55,Math.min(edge,64),1.8+side);
        art+=wave(Math.min(w*.24,320),phone?10:19);
      }else if(index===1){
        art+=wave(w*(side?.55:.4),phone?47:115);
        if(!side)art+=curl(phone?22:48,-13,phone?.72:1.15,-18)+bloom(phone?82:162,phone?48:59,phone?42:68,2);
        else if(!phone)art+=bloom(60,h*.66,88,1.2);
      }else if(index===2){
        if(!phone)art+=bloom(w*.098,h*.5,Math.min(h*.52,w*.085),1.6+side);
        art+=wave(w*.3,phone?17:50);
      }else{
        const radius=Math.min(115,space*.66);
        const steps=Math.ceil(h/720);
        art+=repeat(steps,i=>{
          const y=(i+(side?.48:.25))*h/steps;
          return bloom(space*(i%2?.58:.38),y,radius*(i%2?.54:1),1.4+rand()*2)+curl(space*.48,y+radius*1.24,Math.min(space/68,1)*.87,side?16:-15);
        });
        if(phone||space<85)art+=bloom(index===6?10:38,20,index===6?23:40,2+side);
        art+=wave(Math.min(w*.37,450),Math.min(110,space*.72,phone?25:95));
      }
      art+='</g>';
    }
    if(index===1)art+=dial;
    layer.innerHTML=`<svg width="100%" height="100%" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none"><defs><linearGradient id="foil${index}" x2="100%" y2="30%">${['#af6312','#ffcf60','#fff3bc','#d79026','#ffe9a6','#a96314'].map((c,i)=>`<stop offset="${i*20}%" stop-color="${c}"/>`).join('')}</linearGradient></defs>${art}</svg>`;
  }
  const sizing=new ResizeObserver(()=>layers.forEach(render));
  sections.forEach(s=>sizing.observe(s));
  layers.forEach(l=>observer.observe(l));
  return ()=>{sizing.disconnect();observer.disconnect();layers.forEach(l=>l.remove())};
}
