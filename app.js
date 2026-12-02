const SHOP_WHATSAPP = '9779860606735';

const ICON_SVG = {
  Beer: `<svg width="46" height="46" viewBox="0 0 24 24" fill="none" stroke="#e6b355" stroke-width="1.6"><path d="M17 11h1a3 3 0 0 1 0 6h-1"/><path d="M9 12v6"/><path d="M13 12v6"/><path d="M14 7.5c-1 0-1.44.5-3 .5s-2-.5-3-.5-1.72.5-2.5.5a2.5 2.5 0 0 1 0-5c.78 0 1.57.5 2.5.5S9.44 3 11 3s2 .5 3 .5 1.72-.5 2.5-.5a2.5 2.5 0 0 1 0 5c-.78 0-1.5-.5-2.5-.5Z"/><path d="M5 8v12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V8"/></svg>`,
  Wine: `<svg width="46" height="46" viewBox="0 0 24 24" fill="none" stroke="#e6b355" stroke-width="1.6"><path d="M8 22h8"/><path d="M12 15v7"/><path d="M7 2h10l-1 8a4 4 0 0 1-8 0L7 2Z"/><path d="M7.5 6h9"/></svg>`,
  'Hard Drinks': `<svg width="46" height="46" viewBox="0 0 24 24" fill="none" stroke="#e6b355" stroke-width="1.6"><path d="M10 2h4"/><path d="M11 2v3l-4 3v12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2V8l-4-3V2"/><path d="M7 13h10"/></svg>`,
  Juice: `<svg width="46" height="46" viewBox="0 0 24 24" fill="none" stroke="#e6b355" stroke-width="1.6"><path d="M8 2h8l1 4v14a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V6l1-4Z"/><path d="M7 10h10"/></svg>`,
  Water: `<svg width="46" height="46" viewBox="0 0 24 24" fill="none" stroke="#e6b355" stroke-width="1.6"><path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/></svg>`,
  Noodles: `<svg width="46" height="46" viewBox="0 0 24 24" fill="none" stroke="#e6b355" stroke-width="1.6"><path d="M4 12h16a8 8 0 0 1-16 0Z"/><path d="M7 12V5"/><path d="M11 12V4"/><path d="M15 12V6"/><path d="M9 20h6"/></svg>`,
  Chips: `<svg width="46" height="46" viewBox="0 0 24 24" fill="none" stroke="#e6b355" stroke-width="1.6"><rect x="6" y="3" width="12" height="18" rx="3"/><path d="M9 8h6"/><path d="M9 12h6"/><path d="M9 16h4"/></svg>`
};

let products = [];
let activeCategory = 'All';
let searchQuery = '';
let cart = JSON.parse(localStorage.getItem('gl_cart') || '{}');

const productGrid = document.getElementById('productGrid');
const categoryTabs = document.getElementById('categoryTabs');
const cartCountEl = document.getElementById('cartCount');
const cartItemsEl = document.getElementById('cartItems');
const cartTotalEl = document.getElementById('cartTotal');
const overlay = document.getElementById('checkoutOverlay');
const toastEl = document.getElementById('toast');

function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  clearTimeout(window._tTimer);
  window._tTimer = setTimeout(() => toastEl.classList.remove('show'), 2600);
}

function saveCart() {
  localStorage.setItem('gl_cart', JSON.stringify(cart));
  updateCartUI();
}

function addQty(id, delta) {
  const next = (cart[id] || 0) + delta;
  if (next <= 0) delete cart[id];
  else cart[id] = next;
  saveCart();
  renderProducts();
}

function renderCategories() {
  const cats = ['All', ...new Set(products.map((p) => p.category))];
  categoryTabs.innerHTML = '';
  for (const cat of cats) {
    const btn = document.createElement('button');
    btn.className = 'chip' + (cat === activeCategory ? ' active' : '');
    btn.textContent = cat;
    btn.onclick = () => {
      activeCategory = cat;
      renderCategories();
      renderProducts();
    };
    categoryTabs.appendChild(btn);
  }
}

function renderProducts() {
  const q = searchQuery.trim().toLowerCase();
  const list = products.filter((p) => {
    if (activeCategory !== 'All' && p.category !== activeCategory) return false;
    if (q && !p.name.toLowerCase().includes(q) && !p.category.toLowerCase().includes(q)) return false;
    return true;
  });

  productGrid.innerHTML = '';
  if (list.length === 0) {
    productGrid.innerHTML = '<p class="muted">No matching items found.</p>';
    return;
  }

  for (const p of list) {
    const qty = cart[p.id] || 0;
    const card = document.createElement('article');
    card.className = 'card';
    card.innerHTML = `
      <div class="card-visual">
        <span class="card-tag">${p.tag || p.category}</span>
        ${
          p.image
            ? `<img class="card-img" src="${p.image}" alt="${p.name} (${p.size})" loading="lazy" />`
            : ICON_SVG[p.category] || ICON_SVG.Beer
        }
      </div>
      <div class="card-cat">${p.category}</div>
      <div class="card-title">${p.name}</div>
      <div class="card-size">${p.size}</div>
      <div class="card-foot">
        <span class="price">Rs. ${p.price.toLocaleString()}</span>
        ${
          qty > 0
            ? `<div class="qty-box">
                <button type="button" data-dec="${p.id}">−</button>
                <span>${qty}</span>
                <button type="button" data-inc="${p.id}">+</button>
              </div>`
            : `<button type="button" class="btn-gold" style="padding:6px 14px;font-size:12px;" data-inc="${p.id}">Add</button>`
        }
      </div>`;
    card.querySelectorAll('[data-inc]').forEach((b) => (b.onclick = () => addQty(p.id, 1)));
    card.querySelectorAll('[data-dec]').forEach((b) => (b.onclick = () => addQty(p.id, -1)));
    productGrid.appendChild(card);
  }
}

function getCartEntries() {
  return Object.entries(cart)
    .map(([id, qty]) => {
      const prod = products.find((p) => p.id === id);
      return prod ? { ...prod, qty, lineTotal: prod.price * qty } : null;
    })
    .filter(Boolean);
}

function updateCartUI() {
  const entries = getCartEntries();
  const count = entries.reduce((s, e) => s + e.qty, 0);
  const total = entries.reduce((s, e) => s + e.lineTotal, 0);
  cartCountEl.textContent = count;
  cartTotalEl.textContent = total.toLocaleString();

  cartItemsEl.innerHTML = '';
  if (entries.length === 0) {
    cartItemsEl.innerHTML = '<p class="muted small">Your cart is empty. Add drinks or snacks from the shop.</p>';
    return;
  }

  for (const e of entries) {
    const row = document.createElement('div');
    row.className = 'cart-row';
    row.innerHTML = `
      <div>
        <strong>${e.name}</strong>
        <div class="muted small">${e.size} · Rs. ${e.price} × ${e.qty}</div>
      </div>
      <div class="qty-box">
        <button type="button" data-dec="${e.id}">−</button>
        <span>${e.qty}</span>
        <button type="button" data-inc="${e.id}">+</button>
      </div>`;
    row.querySelector('[data-inc]').onclick = () => addQty(e.id, 1);
    row.querySelector('[data-dec]').onclick = () => addQty(e.id, -1);
    cartItemsEl.appendChild(row);
  }
}

function buildOrderMessage() {
  const entries = getCartEntries();
  const total = entries.reduce((s, e) => s + e.lineTotal, 0);
  const name = document.getElementById('custName').value.trim();
  const phone = document.getElementById('custPhone').value.trim();
  const address = document.getElementById('custAddress').value.trim();
  const pay = document.getElementById('payMethod').value;

  const lines = [
    '*New Order — Good Luck Liquor Shop*',
    ...entries.map((e) => `• ${e.name} (${e.size}) × ${e.qty} = Rs. ${e.lineTotal}`),
    `*Total: Rs. ${total.toLocaleString()}*`,
    '',
    `Name: ${name || '-'}`,
    `Phone: ${phone || '-'}`,
    `Address: ${address || '-'}`,
    `Payment: ${pay}`,
    `Legal Age Confirmed (18+): Yes`
  ];
  return lines.join('\n');
}

document.getElementById('searchInput').oninput = (e) => {
  searchQuery = e.target.value;
  renderProducts();
};
document.getElementById('cartBtn').onclick = () => overlay.classList.add('show');
document.getElementById('closeDrawer').onclick = () => overlay.classList.remove('show');
overlay.onclick = (e) => {
  if (e.target === overlay) overlay.classList.remove('show');
};

document.getElementById('checkoutForm').onsubmit = (e) => {
  e.preventDefault();
  if (getCartEntries().length === 0) return showToast('Please add at least one item first.');
  if (!document.getElementById('ageConfirm').checked) return showToast('Please confirm legal drinking age.');
  const msg = buildOrderMessage();
  window.open(`https://wa.me/${SHOP_WHATSAPP}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener');
  showToast('Opening WhatsApp with your order...');
};

document.getElementById('copyOrderBtn').onclick = async () => {
  if (getCartEntries().length === 0) return showToast('Cart is empty.');
  try {
    await navigator.clipboard.writeText(buildOrderMessage());
    showToast('Order summary copied!');
  } catch {
    showToast('Could not copy automatically.');
  }
};

fetch('products.json')
  .then((r) => r.json())
  .then((data) => {
    products = data;
    renderCategories();
    renderProducts();
    updateCartUI();
  });
