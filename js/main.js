const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// ============ Menú en teléfono ============
const menuBtn = document.getElementById('menu-btn');
const navbar = document.getElementById('navbar');

function cerrarMenu() {
    navbar.classList.remove('open');
    menuBtn.setAttribute('aria-expanded', 'false');
    menuBtn.querySelector('i').className = 'bx bx-menu';
}

menuBtn.addEventListener('click', () => {
    const open = navbar.classList.toggle('open');
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.querySelector('i').className = open ? 'bx bx-x' : 'bx bx-menu';
});
navbar.querySelectorAll('a').forEach(a => a.addEventListener('click', cerrarMenu));

// ============ Texto del inicio que se escribe solo ============
const typed = document.getElementById('typed');
const words = ['potenciado con IA', 'full stack .NET + Angular', 'de bases de datos', 'de banca y farmacéutica', 'a la medida de tu negocio'];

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

// ============ Terminales que se escriben al llegar ============
// Guarda el texto de cada nodo, lo vacía y lo va escribiendo letra por letra
// (respeta los <span> de colores).
function prepararTerminal(pre) {
    const nodos = [];
    const walker = document.createTreeWalker(pre, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) nodos.push({ nodo: walker.currentNode, texto: walker.currentNode.textContent });
    if (!reduceMotion) nodos.forEach(n => (n.nodo.textContent = ''));
    pre.dataset.listo = '0';
    pre._nodos = nodos;
}

function escribirTerminal(pre) {
    if (reduceMotion || pre.dataset.listo !== '0') return;
    pre.dataset.listo = '1';
    pre.classList.add('typing');
    let n = 0, c = 0;
    (function paso() {
        const actual = pre._nodos[n];
        if (!actual) { pre.classList.remove('typing'); return; }
        c++;
        actual.nodo.textContent = actual.texto.slice(0, c);
        const letra = actual.texto[c - 1];
        if (c >= actual.texto.length) { n++; c = 0; }
        setTimeout(paso, letra === '\n' ? 220 : 22);
    })();
}

const terminales = [...document.querySelectorAll('.term[data-type]')];
terminales.forEach(prepararTerminal);

// ============ Niveles: se encienden al llegar ============
const levels = [...document.querySelectorAll('.level')];
const hudLevel = document.getElementById('hud-level');
const hudFill = document.getElementById('hud-fill');
const hudPct = document.getElementById('hud-pct');

const obsNivel = new IntersectionObserver(entries => {
    entries.forEach(e => {
        if (!e.isIntersecting) return;
        e.target.classList.add('on');
        e.target.querySelectorAll('.term[data-type]').forEach(escribirTerminal);
    });
}, { threshold: 0.35 });
levels.forEach(l => obsNivel.observe(l));

// La terminal del contacto también se escribe al verla
const finalTerm = document.querySelector('.final-term');
if (finalTerm) {
    new IntersectionObserver(([e], obs) => {
        if (e.isIntersecting) { finalTerm.querySelectorAll('.term[data-type]').forEach(escribirTerminal); obs.disconnect(); }
    }, { threshold: 0.4 }).observe(finalTerm);
}

// ============ Cable de datos entre niveles ============
const journey = document.getElementById('recorrido');
const cableBase = document.getElementById('cable-base');
const cableLit = document.getElementById('cable-lit');
const packet = document.getElementById('cable-packet');
let largoCable = 0;

function trazarCable() {
    const caja = journey.getBoundingClientRect();
    const puntos = levels.map(l => {
        const r = l.querySelector('.level-node span').getBoundingClientRect();
        return { x: r.left + r.width / 2 - caja.left, y: r.top + r.height / 2 - caja.top };
    });
    if (!puntos.length) return;

    // En escritorio el cable serpentea; en teléfono baja recto por la izquierda
    const curva = window.innerWidth > 991 ? Math.min(caja.width * 0.06, 70) : 0;

    // Entra desde arriba, serpentea entre los nodos y sale hacia abajo
    let d = `M ${puntos[0].x} 0 L ${puntos[0].x} ${puntos[0].y}`;
    for (let i = 1; i < puntos.length; i++) {
        const a = puntos[i - 1], b = puntos[i];
        const lado = i % 2 ? 1 : -1;
        const mid = (a.y + b.y) / 2;
        d += ` C ${a.x + curva * lado} ${mid}, ${b.x + curva * lado} ${mid}, ${b.x} ${b.y}`;
    }
    const ult = puntos[puntos.length - 1];
    d += ` L ${ult.x} ${caja.height}`;

    cableBase.setAttribute('d', d);
    cableLit.setAttribute('d', d);
    document.querySelector('#cable-grad').setAttribute('y2', caja.height);
    largoCable = cableLit.getTotalLength();
    cableLit.style.strokeDasharray = `${largoCable}`;
    actualizar();
}

// ============ Avance al hacer scroll ============
const header = document.querySelector('.header');
const navLinks = [...navbar.querySelectorAll('a')];
const navSecciones = navLinks.map(a => document.querySelector(a.getAttribute('href'))).filter(Boolean);

function actualizar() {
    const vh = window.innerHeight;

    // Cable: se ilumina hasta la mitad de la pantalla
    if (largoCable) {
        const caja = journey.getBoundingClientRect();
        const objetivoY = vh * 0.55 - caja.top;
        const progreso = reduceMotion ? 1 : Math.max(0, Math.min(1, objetivoY / caja.height));
        const largo = buscarLargoEnY(objetivoY, progreso);
        cableLit.style.strokeDashoffset = `${largoCable - largo}`;
        const p = cableLit.getPointAtLength(largo);
        packet.setAttribute('cx', p.x);
        packet.setAttribute('cy', p.y);
        packet.style.opacity = largo > 2 && largo < largoCable - 2 ? 1 : 0;
    }

    // XP: avance total de la página
    const total = document.documentElement.scrollHeight - vh;
    const pct = total > 0 ? Math.round((window.scrollY / total) * 100) : 0;
    hudFill.style.width = pct + '%';
    hudPct.textContent = pct + '%';

    // Nivel actual en la barra
    let actual = null;
    levels.forEach(l => { if (l.getBoundingClientRect().top < vh * 0.55) actual = l; });
    const pasó = id => document.getElementById(id).getBoundingClientRect().top < vh * 0.6;
    if (pasó('contacto')) {
        hudLevel.textContent = 'NIVEL FINAL · CONTACTO';
        header.style.setProperty('--hud-color', '#39ff88');
    } else if (pasó('servicios')) {
        hudLevel.textContent = 'MISIÓN EXTRA · SERVICIOS';
        header.style.setProperty('--hud-color', '#00abf0');
    } else if (pasó('mapa')) {
        hudLevel.textContent = 'MAPA DEL PROYECTO';
        header.style.setProperty('--hud-color', '#ffb020');
    } else if (actual) {
        hudLevel.textContent = actual.dataset.level;
        header.style.setProperty('--hud-color', getComputedStyle(actual).getPropertyValue('--lv'));
    } else {
        hudLevel.textContent = 'INICIO';
        header.style.setProperty('--hud-color', '#00abf0');
    }

    // Enlace activo del menú
    const y = window.scrollY + vh * 0.35;
    let sec = navSecciones[0];
    for (const s of navSecciones) if (s.getBoundingClientRect().top + window.scrollY <= y) sec = s;
    navLinks.forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + sec.id));
}

// Busca qué largo del cable corresponde a una altura (búsqueda binaria; el cable siempre baja)
function buscarLargoEnY(yObjetivo, progreso) {
    if (progreso >= 1) return largoCable;
    if (progreso <= 0) return 0;
    let lo = 0, hi = largoCable;
    for (let k = 0; k < 18; k++) {
        const mid = (lo + hi) / 2;
        if (cableLit.getPointAtLength(mid).y < yObjetivo) lo = mid; else hi = mid;
    }
    return lo;
}

let pendiente = false;
window.addEventListener('scroll', () => {
    if (pendiente) return;
    pendiente = true;
    requestAnimationFrame(() => { actualizar(); pendiente = false; });
}, { passive: true });

new ResizeObserver(trazarCable).observe(journey);
window.addEventListener('load', trazarCable);
trazarCable();

document.getElementById('year').textContent = new Date().getFullYear();
