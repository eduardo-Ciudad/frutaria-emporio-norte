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

/* ---- Track WhatsApp clicks (console log for now, wire up to GA/Pixel later) ---- */
document.querySelectorAll('a[href*="wa.me"]').forEach(link => {
    link.addEventListener('click', () => {
        console.info('[Empório Norte] WhatsApp CTA clicked');
        // gtag('event', 'whatsapp_click', { event_category: 'CTA' });
    });
});
