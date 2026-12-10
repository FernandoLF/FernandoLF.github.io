// Red neuronal 3D del inicio: esfera de nodos conectados que gira, sigue el mouse
// y envía "señales" de luz por sus conexiones. Hecha con Three.js, sin modelos externos.
import * as THREE from 'https://unpkg.com/three@0.170.0/build/three.module.js';

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Cada contenedor con data-red-neuronal recibe su propia red.
// data-color y data-color2 cambian los colores de la capa exterior y del núcleo.
document.querySelectorAll('[data-red-neuronal]').forEach(el => {
    try {
        iniciar(el, el.dataset.color || '#00abf0', el.dataset.color2 || '#bfefff');
    } catch (e) {
        console.warn('No se pudo iniciar la red 3D:', e);
    }
});

function iniciar(contenedor, color1, color2) {
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    contenedor.appendChild(renderer.domElement);

    const escena = new THREE.Scene();
    const camara = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
    camara.position.z = 6.2;

    const red = new THREE.Group();
    escena.add(red);

    const CELESTE = new THREE.Color(color1);
    const BLANCO = new THREE.Color(color2);

    // ---- Nodos: dos capas (esfera exterior + núcleo) ----
    const nodos = [];
    const fibonacci = (n, radio) => {
        const pts = [];
        const dorado = Math.PI * (3 - Math.sqrt(5));
        for (let i = 0; i < n; i++) {
            const y = 1 - (i / (n - 1)) * 2;
            const r = Math.sqrt(1 - y * y);
            const t = dorado * i;
            const jitter = 1 + (Math.random() - 0.5) * 0.12;
            pts.push(new THREE.Vector3(Math.cos(t) * r, y, Math.sin(t) * r).multiplyScalar(radio * jitter));
        }
        return pts;
    };
    nodos.push(...fibonacci(150, 2.1));
    nodos.push(...fibonacci(36, 1.05));

    const posiciones = new Float32Array(nodos.length * 3);
    const colores = new Float32Array(nodos.length * 3);
    nodos.forEach((p, i) => {
        posiciones.set([p.x, p.y, p.z], i * 3);
        const c = i >= 150 ? BLANCO : CELESTE;
        colores.set([c.r, c.g, c.b], i * 3);
    });

    const geoNodos = new THREE.BufferGeometry();
    geoNodos.setAttribute('position', new THREE.BufferAttribute(posiciones, 3));
    geoNodos.setAttribute('color', new THREE.BufferAttribute(colores, 3));
    red.add(new THREE.Points(geoNodos, new THREE.PointsMaterial({
        size: 0.075,
        vertexColors: true,
        map: texturaPunto(),
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
    })));

    // ---- Conexiones entre nodos cercanos ----
    const aristas = [];
    for (let i = 0; i < nodos.length; i++) {
        for (let j = i + 1; j < nodos.length; j++) {
            const d = nodos[i].distanceTo(nodos[j]);
            const capaI = i >= 150, capaJ = j >= 150;
            const limite = capaI !== capaJ ? 1.25 : (capaI ? 0.75 : 0.62);
            if (d < limite && (capaI === capaJ || Math.random() < 0.18)) aristas.push([i, j]);
        }
    }
    const posLineas = new Float32Array(aristas.length * 6);
    aristas.forEach(([a, b], k) => {
        posLineas.set([nodos[a].x, nodos[a].y, nodos[a].z, nodos[b].x, nodos[b].y, nodos[b].z], k * 6);
    });
    const geoLineas = new THREE.BufferGeometry();
    geoLineas.setAttribute('position', new THREE.BufferAttribute(posLineas, 3));
    red.add(new THREE.LineSegments(geoLineas, new THREE.LineBasicMaterial({
        color: CELESTE,
        transparent: true,
        opacity: 0.16,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
    })));

    // ---- Señales que viajan por las conexiones ----
    const N_SENALES = 28;
    const senales = Array.from({ length: N_SENALES }, () => nuevaSenal());
    const posSenales = new Float32Array(N_SENALES * 3);
    const geoSenales = new THREE.BufferGeometry();
    geoSenales.setAttribute('position', new THREE.BufferAttribute(posSenales, 3));
    red.add(new THREE.Points(geoSenales, new THREE.PointsMaterial({
        size: 0.16,
        color: '#ffffff',
        map: texturaPunto(),
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
    })));

    function nuevaSenal() {
        return {
            arista: aristas[Math.floor(Math.random() * aristas.length)],
            t: Math.random(),
            vel: 0.006 + Math.random() * 0.012,
        };
    }

    // ---- Polvo exterior ----
    const N_POLVO = 260;
    const posPolvo = new Float32Array(N_POLVO * 3);
    for (let i = 0; i < N_POLVO; i++) {
        const v = new THREE.Vector3().randomDirection().multiplyScalar(2.6 + Math.random() * 1.8);
        posPolvo.set([v.x, v.y, v.z], i * 3);
    }
    const geoPolvo = new THREE.BufferGeometry();
    geoPolvo.setAttribute('position', new THREE.BufferAttribute(posPolvo, 3));
    const polvo = new THREE.Points(geoPolvo, new THREE.PointsMaterial({
        size: 0.03,
        color: CELESTE,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
    }));
    escena.add(polvo);

    // ---- Tamaño, mouse y visibilidad ----
    function ajustar() {
        const { width, height } = contenedor.getBoundingClientRect();
        renderer.setSize(width, height, false);
        camara.aspect = width / height;
        camara.updateProjectionMatrix();
    }
    new ResizeObserver(ajustar).observe(contenedor);
    ajustar();

    const mouse = { x: 0, y: 0 };
    window.addEventListener('pointermove', e => {
        const r = contenedor.getBoundingClientRect();
        mouse.x = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1));
        mouse.y = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1));
    }, { passive: true });

    let visible = true;
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(contenedor);

    // ---- Animación ----
    const reloj = new THREE.Clock();
    function cuadro() {
        const t = reloj.getElapsedTime();

        red.rotation.y = t * 0.12 + mouse.x * 0.5;
        red.rotation.x += ((mouse.y * 0.35) - red.rotation.x) * 0.05;
        polvo.rotation.y = -t * 0.03;
        red.scale.setScalar(1 + Math.sin(t * 1.4) * 0.015);

        senales.forEach((s, i) => {
            s.t += s.vel;
            if (s.t >= 1) Object.assign(s, nuevaSenal(), { t: 0 });
            const [a, b] = s.arista;
            const p = nodos[a].clone().lerp(nodos[b], s.t);
            posSenales.set([p.x, p.y, p.z], i * 3);
        });
        geoSenales.attributes.position.needsUpdate = true;

        renderer.render(escena, camara);
    }

    if (reduceMotion) {
        cuadro();
        return;
    }
    renderer.setAnimationLoop(() => { if (visible) cuadro(); });
}

// Punto redondo y difuminado para los nodos
function texturaPunto() {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.35, 'rgba(255,255,255,.8)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
}
