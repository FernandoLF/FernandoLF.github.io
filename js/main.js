// Menú en teléfono
const menuBtn = document.getElementById('menu-btn');
const navbar = document.getElementById('navbar');

menuBtn.addEventListener('click', () => {
    const open = navbar.classList.toggle('open');
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.querySelector('i').className = open ? 'bx bx-x' : 'bx bx-menu';
});

navbar.querySelectorAll('a').forEach(link =>
    link.addEventListener('click', () => {
        navbar.classList.remove('open');
        menuBtn.setAttribute('aria-expanded', 'false');
        menuBtn.querySelector('i').className = 'bx bx-menu';
    })
);

// Encabezado con fondo al bajar y enlace activo según la sección visible
const header = document.querySelector('.header');
const links = [...navbar.querySelectorAll('a')];
const sections = links
    .map(a => document.querySelector(a.getAttribute('href')))
    .filter(Boolean);

function onScroll() {
    header.classList.toggle('scrolled', window.scrollY > 20);
    const y = window.scrollY + window.innerHeight * 0.35;
    let current = sections[0];
    for (const s of sections) if (s.offsetTop <= y) current = s;
    links.forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + current.id));
}
window.addEventListener('scroll', onScroll, { passive: true });
onScroll();

// Texto que se escribe solo
const typed = document.getElementById('typed');
const words = ['potenciado con IA', 'full stack .NET + Angular', 'de datos y Power BI', 'a la medida de tu negocio'];
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

if (!reduceMotion) {
    let w = 0, i = words[0].length, deleting = true;
    setTimeout(function tick() {
        const word = words[w];
        i += deleting ? -1 : 1;
        typed.textContent = word.slice(0, i);
        let delay = deleting ? 45 : 90;
        if (!deleting && i === word.length) { deleting = true; delay = 1800; }
        else if (deleting && i === 0) { deleting = false; w = (w + 1) % words.length; delay = 300; }
        setTimeout(tick, delay);
    }, 2200);
}

// Aparición suave de secciones
const observer = new IntersectionObserver(entries => {
    entries.forEach(e => {
        if (e.isIntersecting) { e.target.classList.add('visible'); observer.unobserve(e.target); }
    });
}, { threshold: 0.12 });
document.querySelectorAll('.section').forEach(el => {
    el.classList.add('reveal');
    observer.observe(el);
});

document.getElementById('year').textContent = new Date().getFullYear();
