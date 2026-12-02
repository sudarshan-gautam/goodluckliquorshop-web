const SHOP_WHATSAPP = '9779842383939';

const ICON_SVG = {
  Beer: `<svg width="46" height="46" viewBox="0 0 24 24" fill="none" stroke="#e6b355" stroke-width="1.6"><path d="M17 11h1a3 3 0 0 1 0 6h-1"/><path d="M9 12v6"/><path d="M13 12v6"/><path d="M14 7.5c-1 0-1.44.5-3 .5s-2-.5-3-.5-1.72.5-2.5.5a2.5 2.5 0 0 1 0-5c.78 0 1.57.5 2.5.5S9.44 3 11 3s2 .5 3 .5 1.72-.5 2.5-.5a2.5 2.5 0 0 1 0 5c-.78 0-1.5-.5-2.5-.5Z"/><path d="M5 8v12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V8"/></svg>`,
  Wine: `<svg width="46" height="46" viewBox="0 0 24 24" fill="none" stroke="#e6b355" stroke-width="1.6"><path d="M8 22h8"/><path d="M12 15v7"/><path d="M7 2h10l-1 8a4 4 0 0 1-8 0L7 2Z"/><path d="M7.5 6h9"/></svg>`,
  'Hard Drinks': `<svg width="46" height="46" viewBox="0 0 24 24" fill="none" stroke="#e6b355" stroke-width="1.6"><path d="M10 2h4"/><path d="M11 2v3l-4 3v12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2V8l-4-3V2"/><path d="M7 13h10"/></svg>`
};

let products = [];
let activeCategory = 'All';
let searchQuery = '';
let selectedVariants = {};
let cart = JSON.parse(localStorage.getItem('gl_cart_v2') || '{}');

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

function getActiveVariant(p) {
  const idx = selectedVariants[p.id] || 0;
  return p.variants[idx] || p.variants[0];
}

function cartKey(id, label) {
  return `${id}::${label}`;
}

function saveCart() {
  localStorage.setItem('gl_cart_v2', JSON.stringify(cart));
  updateCartUI();
}

function addQty(key, delta) {
  const next = (cart[key] || 0) + delta;
  if (next <= 0) delete cart[key];
  else cart[key] = next;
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
    const activeV = getActiveVariant(p);
    const key = cartKey(p.id, activeV.label);
    const qty = cart[key] || 0;
    const card = document.createElement('article');
    card.className = 'card';

    const variantsHtml =
      p.variants.length > 1
        ? `<div class="variant-row">
            ${p.variants
              .map(
                (v, i) =>
                  `<button type="button" class="v-pill${v.label === activeV.label ? ' active' : ''}" data-v="${i}">${v.label}</button>`
              )
              .join('')}
          </div>`
        : `<div class="card-size">${activeV.label}</div>`;

    card.innerHTML = `
      <div class="card-visual">
        <span class="card-tag">${p.tag || p.category}</span>
        ${
          p.image
            ? `<img class="card-img" src="${p.image}" alt="${p.name} (${activeV.label})" loading="lazy" />`
            : ICON_SVG[p.category] || ICON_SVG.Beer
        }
      </div>
      <div class="card-cat">${p.category}</div>
      <div class="card-title">${p.name}</div>
      ${variantsHtml}
      <div class="card-foot">
        <span class="price">Rs. ${activeV.price.toLocaleString()}</span>
        ${
          qty > 0
            ? `<div class="qty-box">
                <button type="button" data-dec="${key}">−</button>
                <span>${qty}</span>
                <button type="button" data-inc="${key}">+</button>
              </div>`
            : `<button type="button" class="btn-gold" style="padding:6px 14px;font-size:12px;" data-inc="${key}">Add</button>`
        }
      </div>`;

    card.querySelectorAll('[data-v]').forEach((b) => {
      b.onclick = () => {
        selectedVariants[p.id] = Number(b.dataset.v);
        renderProducts();
      };
    });
    card.querySelectorAll('[data-inc]').forEach((b) => (b.onclick = () => addQty(b.dataset.inc, 1)));
    card.querySelectorAll('[data-dec]').forEach((b) => (b.onclick = () => addQty(b.dataset.dec, -1)));
    productGrid.appendChild(card);
  }
}

function getCartEntries() {
  return Object.entries(cart)
    .map(([key, qty]) => {
      const [id, label] = key.split('::');
      const prod = products.find((p) => p.id === id);
      if (!prod) return null;
      const v = prod.variants.find((x) => x.label === label) || prod.variants[0];
      return { key, name: prod.name, label: v.label, price: v.price, qty, lineTotal: v.price * qty };
    })
    .filter(Boolean);
}

function updateCartUI() {
  const entries = getCartEntries();
  const count = entries.reduce((s, e) => s + e.qty, 0);
  const total = entries.reduce((s, e) => s + e.lineTotal, 0);
  cartCountEl.textContent = count;
  const bCount = document.getElementById('bottomCartCount');
  if (bCount) bCount.textContent = count;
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
        <div class="muted small">${e.label} · Rs. ${e.price} × ${e.qty}</div>
      </div>
      <div class="qty-box">
        <button type="button" data-dec="${e.key}">−</button>
        <span>${e.qty}</span>
        <button type="button" data-inc="${e.key}">+</button>
      </div>`;
    row.querySelector('[data-inc]').onclick = () => addQty(e.key, 1);
    row.querySelector('[data-dec]').onclick = () => addQty(e.key, -1);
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
    ...entries.map((e) => `• ${e.name} (${e.label}) × ${e.qty} = Rs. ${e.lineTotal}`),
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
const bCartBtn = document.getElementById('bottomCartBtn');
if (bCartBtn) bCartBtn.onclick = () => overlay.classList.add('show');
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
