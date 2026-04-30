/* =====================================================
   FRUTARIA EMPÓRIO NORTE — script.js
   ===================================================== */

/* ---- Navbar: add .scrolled when page is scrolled ---- */
const navbar = document.getElementById('navbar');

function onScroll() {
    navbar.classList.toggle('scrolled', window.scrollY > 50);
}

window.addEventListener('scroll', onScroll, { passive: true });
onScroll();

/* ---- Smooth scroll for anchor links ---- */
document.querySelectorAll('a[href^="#"]').forEach(link => {
    link.addEventListener('click', e => {
        const id = link.getAttribute('href');
        if (id === '#') return;
        const target = document.querySelector(id);
        if (!target) return;
        e.preventDefault();
        const top = target.getBoundingClientRect().top + window.scrollY - 78;
        window.scrollTo({ top, behavior: 'smooth' });
    });
});

/* ---- Scroll reveal via IntersectionObserver ---- */
const revealObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('in');
        revealObserver.unobserve(entry.target);
    });
}, { threshold: 0.12, rootMargin: '0px 0px -36px 0px' });

document.querySelectorAll('.reveal').forEach(el => revealObserver.observe(el));

/* ---- Hero image: subtle parallax on desktop only ---- */
const heroImg = document.querySelector('.hero-img');

if (heroImg && window.matchMedia('(min-width: 768px)').matches) {
    let ticking = false;
    window.addEventListener('scroll', () => {
        if (ticking) return;
        requestAnimationFrame(() => {
            const y = window.scrollY * 0.22;
            heroImg.style.transform = `scale(1.06) translateY(${y}px)`;
            ticking = false;
        });
        ticking = true;
    }, { passive: true });
}

/* ---- WhatsApp float: dim when hero CTA is visible ---- */
const heroSection = document.querySelector('.hero');
const waFloat     = document.querySelector('.whatsapp-float');

if (heroSection && waFloat) {
    const dimObserver = new IntersectionObserver(entries => {
        const visible = entries[0].isIntersecting;
        waFloat.style.opacity   = visible ? '0.45' : '1';
        waFloat.style.transform = visible ? 'scale(0.85)' : '';
    }, { threshold: 0.5 });
    dimObserver.observe(heroSection);
}

/* =====================================================
   MINI CART SYSTEM
   ===================================================== */

/* ---- State ---- */
let cart = [];

/* ---- DOM refs ---- */
const cartBtn      = document.getElementById('cartBtn');
const cartBadge    = document.getElementById('cartBadge');
const cartBackdrop = document.getElementById('cartBackdrop');
const cartDrawer   = document.getElementById('cartDrawer');
const cartBody     = document.getElementById('cartBody');
const cartFoot     = document.getElementById('cartFoot');
const cartClose    = document.getElementById('cartClose');

/* ---- Safe HTML helpers (prevent XSS in rendered strings) ---- */
function esc(s) {
    return String(s)
        .replace(/&/g,'&amp;').replace(/</g,'&lt;')
        .replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}
function escAttr(s) {
    return String(s).replace(/"/g,'&quot;').replace(/'/g,'&#39;');
}

/* ---- Cart actions ---- */
function addToCart(name, price) {
    const existing = cart.find(i => i.name === name);
    if (existing) {
        existing.quantity++;
    } else {
        cart.push({ name, price, quantity: 1 });
    }
    persist();
    renderCart();
    bounceCartBtn();
}

function updateQuantity(name, delta) {
    const item = cart.find(i => i.name === name);
    if (!item) return;
    item.quantity = Math.max(0, item.quantity + delta);
    if (item.quantity === 0) cart = cart.filter(i => i.name !== name);
    persist();
    renderCart();
}

function removeFromCart(name) {
    cart = cart.filter(i => i.name !== name);
    persist();
    renderCart();
}

function clearCart() {
    if (!cart.length) return;
    if (!confirm('Deseja limpar todos os itens do carrinho?')) return;
    cart = [];
    persist();
    renderCart();
}

/* ---- Render ---- */
function renderCart() {
    const totalQty = cart.reduce((s, i) => s + i.quantity, 0);

    /* Badge */
    cartBadge.textContent = totalQty > 99 ? '99+' : totalQty;
    cartBadge.hidden = totalQty === 0;

    /* Update catalog "Adicionar" buttons to reflect cart state */
    document.querySelectorAll('.cat-add-btn').forEach(btn => {
        const item = cart.find(i => i.name === btn.dataset.name);
        if (item) {
            btn.classList.add('in-cart');
            btn.innerHTML = `<svg width="13" height="13" fill="currentColor" aria-hidden="true"><use href="#ico-check"/></svg>${item.quantity} no carrinho`;
        } else {
            btn.classList.remove('in-cart');
            btn.innerHTML = `<svg width="13" height="13" fill="currentColor" aria-hidden="true"><use href="#ico-plus"/></svg>Adicionar`;
        }
    });

    /* Empty state */
    if (cart.length === 0) {
        cartBody.innerHTML = `
            <div class="cart-empty">
                <span class="cart-empty-icon">🛒</span>
                <h3>Seu carrinho está vazio</h3>
                <p>Adicione produtos do catálogo para<br>montar seu pedido personalizado.</p>
                <button class="cart-browse" id="cartBrowseBtn">Ver catálogo</button>
            </div>`;
        cartFoot.innerHTML = '';

        document.getElementById('cartBrowseBtn')?.addEventListener('click', () => {
            closeCart();
            setTimeout(() => {
                document.getElementById('catalogo')?.scrollIntoView({ behavior: 'smooth' });
            }, 340);
        });
        return;
    }

    /* Items list */
    cartBody.innerHTML = cart.map(item => `
        <div class="cart-item">
            <div class="cart-item-info">
                <span class="cart-item-name">${esc(item.name)}</span>
                <span class="cart-item-price">${esc(item.price)}</span>
            </div>
            <div class="cart-item-ctrl">
                <button class="qty-btn" data-action="dec" data-name="${escAttr(item.name)}" aria-label="Diminuir">−</button>
                <span class="qty-val">${item.quantity}</span>
                <button class="qty-btn" data-action="inc" data-name="${escAttr(item.name)}" aria-label="Aumentar">+</button>
                <button class="remove-btn" data-action="remove" data-name="${escAttr(item.name)}" aria-label="Remover ${esc(item.name)}">
                    <svg width="14" height="14" fill="currentColor" aria-hidden="true"><use href="#ico-trash"/></svg>
                </button>
            </div>
        </div>`).join('');

    /* Footer */
    const word = totalQty === 1 ? 'produto' : 'produtos';
    cartFoot.innerHTML = `
        <p class="cart-summary"><strong>${totalQty}</strong> ${word} no pedido</p>
        <button class="cart-clear" id="cartClearBtn">🗑️ Limpar carrinho</button>
        <a class="cart-checkout" href="${buildWAUrl()}" target="_blank" rel="noopener" id="cartCheckout">
            <svg width="20" height="20" fill="currentColor" aria-hidden="true"><use href="#ico-wa"/></svg>
            Finalizar no WhatsApp
        </a>`;

    document.getElementById('cartClearBtn').addEventListener('click', clearCart);
    document.getElementById('cartCheckout').addEventListener('click', () => {
        closeCart();
        console.info('[Empório Norte] Cart WhatsApp checkout — items:', totalQty);
    });
}

/* ---- WhatsApp message builder ---- */
function buildWAUrl() {
    let msg = 'Olá! Gostaria de fazer o seguinte pedido:\n\n';
    cart.forEach(item => {
        msg += `• ${item.name} (x${item.quantity}) — ${item.price}\n`;
    });
    const total = cart.reduce((s, i) => s + i.quantity, 0);
    msg += `\nTotal: ${total} ${total === 1 ? 'item' : 'itens'}\n\nObrigado! 😊`;
    return `https://wa.me/5517991666094?text=${encodeURIComponent(msg)}`;
}

/* ---- Persistence (localStorage) ---- */
function persist() {
    try { localStorage.setItem('emporio-cart', JSON.stringify(cart)); } catch (_) {}
}

function loadCart() {
    try {
        const saved = JSON.parse(localStorage.getItem('emporio-cart') || '[]');
        if (Array.isArray(saved)) cart = saved;
    } catch (_) {}
}

/* ---- Animations ---- */
function bounceCartBtn() {
    cartBtn.classList.remove('bounce');
    void cartBtn.offsetWidth; // force reflow so animation restarts
    cartBtn.classList.add('bounce');
}

/* ---- Open / Close ---- */
function openCart()  {
    renderCart();
    cartDrawer.classList.add('open');
    cartBackdrop.classList.add('show');
    document.body.style.overflow = 'hidden';
}
function closeCart() {
    cartDrawer.classList.remove('open');
    cartBackdrop.classList.remove('show');
    document.body.style.overflow = '';
}

/* ---- Event delegation (cart body clicks) ---- */
cartBody.addEventListener('click', e => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const { action, name } = btn.dataset;
    if (action === 'inc')    updateQuantity(name, 1);
    if (action === 'dec')    updateQuantity(name, -1);
    if (action === 'remove') removeFromCart(name);
});

/* ---- Cart open/close triggers ---- */
cartBtn.addEventListener('click', openCart);
cartClose.addEventListener('click', closeCart);
cartBackdrop.addEventListener('click', closeCart);
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeCart(); });

/* ---- Transform catalog "Pedir" links → "Adicionar" buttons ---- */
// Reads name/emoji/price from the card DOM; no HTML changes needed
document.querySelectorAll('.cat-card').forEach(card => {
    const waBtn   = card.querySelector('.cat-wa-btn');
    if (!waBtn) return;

    const emoji   = card.querySelector('.cat-card-emoji')?.textContent.trim() ?? '';
    const base    = card.querySelector('.cat-card-name')?.textContent.trim() ?? '';
    const name    = emoji ? `${base} ${emoji}` : base;
    const priceEl = card.querySelector('.cat-card-price');
    const price   = priceEl?.textContent.trim().replace(/\s+/g, ' ') ?? '';

    const btn = document.createElement('button');
    btn.className = card.classList.contains('cat-card--prontos')
        ? 'cat-add-btn cat-add-btn--prontos'
        : 'cat-add-btn';
    btn.dataset.name  = name;
    btn.dataset.price = price;
    btn.setAttribute('aria-label', `Adicionar ${name} ao carrinho`);
    btn.innerHTML = `<svg width="13" height="13" fill="currentColor" aria-hidden="true"><use href="#ico-plus"/></svg>Adicionar`;
    btn.addEventListener('click', () => addToCart(name, price));

    waBtn.replaceWith(btn);
});

/* ---- Init: load persisted cart AFTER buttons are built ---- */
loadCart();
renderCart();

/* ---- Catalog: category tab filter ---- */
const catTabs  = document.querySelectorAll('.cat-tab');
const catCards = document.querySelectorAll('.cat-card');

catTabs.forEach(tab => {
    tab.addEventListener('click', () => {
        // Update active tab
        catTabs.forEach(t => {
            t.classList.remove('active');
            t.setAttribute('aria-selected', 'false');
        });
        tab.classList.add('active');
        tab.setAttribute('aria-selected', 'true');

        const filter = tab.dataset.filter;

        // Show / hide cards — re-trigger reveal for newly shown cards
        catCards.forEach(card => {
            const match = filter === 'all' || card.dataset.cat === filter;
            if (match) {
                card.classList.remove('hidden');
                // Re-observe so staggered reveal fires when switching tabs
                if (!card.classList.contains('in')) {
                    revealObserver.observe(card);
                }
            } else {
                card.classList.add('hidden');
            }
        });
    });
});

/* ---- Track WhatsApp clicks (console log for now, wire up to GA/Pixel later) ---- */
document.querySelectorAll('a[href*="wa.me"]').forEach(link => {
    link.addEventListener('click', () => {
        console.info('[Empório Norte] WhatsApp CTA clicked');
        // gtag('event', 'whatsapp_click', { event_category: 'CTA' });
    });
});
