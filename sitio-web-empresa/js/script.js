/**
 * @fileoverview Lógica principal del frontend de Fastfood.
 * Archivo unificado para las 11 vistas HTML5: cada módulo se inicializa únicamente
 * si el contenedor DOM correspondiente existe en la página actual.
 *
 * Incluye: detección dinámica de `API_URL`, preferencias y modo claro/oscuro en
 * `localStorage`, navbar/footer compartidos, carrito, reservas, autenticación REST,
 * tablero de cocina, panel administrativo, widget de clima (Open-Meteo) y galería Lightbox.
 *
 * @module sitio-web-empresa/js/script
 */

/* ---------- Utilidades ---------- */

/**
 * URL base del backend REST.
 * En despliegue unificado (Render o `http://localhost:3000`) resuelve a cadena vacía
 * (mismo origen HTTPS/HTTP sin CORS). En servidores estáticos locales (Live Server,
 * `python -m http.server`, etc.) apunta a `http://localhost:3000`.
 * @type {string}
 */
const API_URL = window.FASTFOOD_API_URL || (
  (['localhost', '127.0.0.1', ''].includes(location.hostname) && location.port !== '3000')
    ? 'http://localhost:3000'
    : ''
);

/**
 * Atajo para obtener un elemento del DOM por su `id`.
 * @param {string} id - Atributo `id` del elemento.
 * @returns {HTMLElement|null} Elemento encontrado o `null`.
 */
const $ = id => document.getElementById(id);

/**
 * Formatea un valor numérico como moneda colombiana (COP) sin decimales.
 * @param {number|string} n - Valor monetario a formatear.
 * @returns {string} Cadena formateada (ej. `$ 28.000`).
 */
const moneda = n => Number(n).toLocaleString('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 });

/**
 * Lee y parsea un valor JSON desde `localStorage` con valor de respaldo seguro.
 * @template T
 * @param {string} k - Clave almacenada en `localStorage`.
 * @param {T} def - Valor por defecto si la clave no existe o el JSON es inválido.
 * @returns {T} Valor recuperado o respaldo.
 */
const leer = (k, def) => { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? def; } catch { return def; } };

/**
 * Serializa y persiste un valor en `localStorage`.
 * @param {string} k - Clave de almacenamiento.
 * @param {*} v - Dato serializable a JSON.
 * @returns {void}
 */
const guardar = (k, v) => localStorage.setItem(k, JSON.stringify(v));

/**
 * Escapa caracteres especiales HTML para prevenir inyección XSS en plantillas.
 * @param {*} t - Texto de entrada.
 * @returns {string} Cadena segura para inserción en HTML.
 */
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/**
 * Obtiene el usuario autenticado actualmente en `sessionStorage`.
 * @returns {{id: number, nombre: string, correo: string, rol: string}|null} Sesión activa o `null`.
 */
const sesion = () => { try { return JSON.parse(sessionStorage.getItem('usuarioActivo')); } catch { return null; } };

/**
 * Guarda la sesión del usuario autenticado en `sessionStorage`.
 * @param {{id: number, nombre: string, correo: string, rol: string}} u - Datos públicos del usuario.
 * @returns {void}
 */
const guardarSesion = u => sessionStorage.setItem('usuarioActivo', JSON.stringify(u));

/**
 * Finaliza la sesión activa y redirige a la vista de acceso (`cuenta.html`).
 * @returns {void}
 */
const cerrarSesion = () => { sessionStorage.removeItem('usuarioActivo'); location.href = 'cuenta.html'; };

/**
 * Retorna el catálogo del menú asegurando compatibilidad con las rutas de imagen locales.
 * @returns {Array<Object>} Arreglo de platos disponibles.
 */
const getMenu = () => {
  const guardado = leer('ff_menu', MENU);
  return guardado.map(item => {
    if (item.imagen) return item;
    const base = MENU.find(m => m.id === item.id);
    return base ? { ...item, imagen: base.imagen } : item;
  });
};

/**
 * Retorna el listado actual de mesas desde `localStorage` o el arreglo semilla `MESAS`.
 * @returns {Array<Object>} Arreglo de mesas.
 */
const getMesas = () => leer('ff_mesas', MESAS);

/** @type {string} Nombre del archivo HTML de la vista actual. */
const PAGINA = location.pathname.split('/').pop() || 'index.html';

/**
 * Muestra una notificación flotante (Toast de Bootstrap 5) en la esquina inferior derecha.
 * @param {string} msg - Mensaje HTML o texto breve a notificar.
 * @returns {void}
 */
function aviso(msg) {
  let c = $('avisos');
  if (!c) { c = document.createElement('div'); c.id = 'avisos'; c.className = 'toast-container position-fixed bottom-0 end-0 p-3'; document.body.appendChild(c); }
  const t = document.createElement('div');
  t.className = 'toast align-items-center text-bg-dark border-0';
  t.innerHTML = `<div class="d-flex"><div class="toast-body">${msg}</div><button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast"></button></div>`;
  c.appendChild(t);
  new bootstrap.Toast(t, { delay: 2500 }).show();
  t.addEventListener('hidden.bs.toast', () => t.remove());
}

/**
 * Verifica que el usuario en sesión posea alguno de los roles permitidos;
 * en caso contrario redirige a `cuenta.html`.
 * @param {string[]} roles - Lista de roles autorizados (`'admin'`, `'cocina'`, `'cliente'`).
 * @returns {boolean} `true` si el acceso está autorizado.
 */
function proteger(roles) {
  const s = sesion();
  if (!s || !roles.includes(s.rol)) { location.replace('cuenta.html'); return false; }
  return true;
}

// Protección inmediata de rutas restringidas
if (PAGINA === 'admin.html') proteger(['admin']);
if (PAGINA === 'cocina.html') proteger(['cocina', 'admin']);

/** @type {Record<string, [string, string]>} Mapa de estados de pedido a etiqueta y color Bootstrap. */
const ESTADOS = {
  pendiente: ['Pendiente', 'danger'], preparacion: ['En preparación', 'warning'],
  listo: ['Listo', 'success'], entregado: ['Entregado', 'secondary']
};

/**
 * Genera el badge HTML correspondiente a un estado de pedido.
 * @param {'pendiente'|'preparacion'|'listo'|'entregado'} e - Clave de estado.
 * @returns {string} HTML del badge Bootstrap.
 */
const badgeEstado = e => `<span class="badge text-bg-${ESTADOS[e][1]}">${ESTADOS[e][0]}</span>`;

/* ---------- Datos iniciales (una sola vez) ---------- */
if (!localStorage.getItem('ff_menu')) guardar('ff_menu', MENU);
if (!localStorage.getItem('ff_inventario')) guardar('ff_inventario', INVENTARIO);
if (!localStorage.getItem('ff_mesas')) guardar('ff_mesas', MESAS);
if (!localStorage.getItem('ff_pedidos')) {
  const dia = n => new Date(Date.now() - n * 864e5).toISOString();
  guardar('ff_pedidos', [
    { id: 1001, fecha: dia(2), cliente: 'cliente@fastfood.com', tipo: 'En el restaurante', notas: '', estado: 'entregado', total: 74000,
      items: [{ id: 1, nombre: 'Hamburguesa de la casa', precio: 28000, cant: 2 }, { id: 9, nombre: 'Limonada de coco', precio: 9000, cant: 2 }] },
    { id: 1002, fecha: dia(1), cliente: 'cliente@fastfood.com', tipo: 'Domicilio', notas: 'Sin cebolla', estado: 'entregado', total: 49000,
      items: [{ id: 3, nombre: 'Pizza artesanal', precio: 34000, cant: 1 }, { id: 7, nombre: 'Brownie con helado', precio: 15000, cant: 1 }] },
    { id: 1003, fecha: dia(0), cliente: 'Invitado', tipo: 'Para llevar', notas: '', estado: 'pendiente', total: 55000,
      items: [{ id: 5, nombre: 'Pasta carbonara', precio: 31000, cant: 1 }, { id: 4, nombre: 'Alitas BBQ', precio: 24000, cant: 1 }] }
  ]);
}

/* ---------- Preferencias en localStorage y modo claro/oscuro ---------- */

/** @type {{tema: 'light'|'dark', categoriaMenu: string, categoriaGaleria: string}} Preferencias por defecto. */
const PREFS_DEFAULT = { tema: 'light', categoriaMenu: 'todas', categoriaGaleria: 'todas' };

/**
 * Recupera las preferencias del usuario almacenadas en `localStorage`, detectando
 * el esquema de color del sistema cuando no existe una preferencia previa.
 * @returns {{tema: 'light'|'dark', categoriaMenu: string, categoriaGaleria: string}} Preferencias activas.
 */
const obtenerPreferencias = () => {
  const guardadas = leer('ff_preferencias', null);
  const temaLegado = localStorage.getItem('ff_tema');
  const temaSistema = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  const tema = (guardadas && guardadas.tema) || temaLegado || temaSistema;
  return { ...PREFS_DEFAULT, ...(guardadas || {}), tema };
};

/**
 * Combina y persiste cambios parciales en las preferencias del usuario en `localStorage`.
 * @param {Partial<{tema: 'light'|'dark', categoriaMenu: string, categoriaGaleria: string}>} cambios - Propiedades a actualizar.
 * @returns {{tema: 'light'|'dark', categoriaMenu: string, categoriaGaleria: string}} Objeto resultante guardado.
 */
const guardarPreferencias = cambios => {
  const nuevas = { ...obtenerPreferencias(), ...cambios };
  guardar('ff_preferencias', nuevas);
  localStorage.setItem('ff_tema', nuevas.tema);
  return nuevas;
};

/** @type {Record<string, string>} Íconos SVG inline minimalistas y monocromáticos para controles funcionales. */
const ICONOS = {
  carrito: '<svg class="ff-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 6h15l-1.5 9h-12z"/><path d="M6 6 5 3H2"/><circle cx="9" cy="20" r="1"/><circle cx="18" cy="20" r="1"/></svg>',
  sol: '<svg class="ff-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>',
  luna: '<svg class="ff-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>',
  actualizar: '<svg class="ff-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><path d="M21 3v6h-6"/></svg>'
};

/**
 * Aplica el atributo `data-bs-theme` al documento raíz y sincroniza el botón del navbar.
 * @param {'light'|'dark'} tema - Tema visual a aplicar.
 * @returns {void}
 */
function aplicarTema(tema) {
  const modo = tema === 'dark' ? 'dark' : 'light';
  document.documentElement.setAttribute('data-bs-theme', modo);
  const btn = $('btnTema');
  if (btn) {
    const esOscuro = modo === 'dark';
    btn.innerHTML = esOscuro
      ? `${ICONOS.sol}<span class="d-lg-none d-xl-inline">Claro</span>`
      : `${ICONOS.luna}<span class="d-lg-none d-xl-inline">Oscuro</span>`;
    btn.setAttribute('aria-pressed', String(esOscuro));
    btn.setAttribute('aria-label', esOscuro ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro');
    btn.title = esOscuro ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro';
  }
}

/**
 * Alterna entre modo claro y modo oscuro, guarda la elección en `localStorage`
 * y muestra un aviso visual al usuario.
 * @returns {void}
 */
function alternarTema() {
  const actual = document.documentElement.getAttribute('data-bs-theme') === 'dark' ? 'dark' : 'light';
  const siguiente = actual === 'dark' ? 'light' : 'dark';
  guardarPreferencias({ tema: siguiente });
  aplicarTema(siguiente);
  aviso(siguiente === 'dark' ? 'Modo oscuro activado' : 'Modo claro activado');
}
aplicarTema(obtenerPreferencias().tema);

/* ---------- Navbar y footer (se pintan en TODAS las páginas) ---------- */
(function pintarLayout() {
  const s = sesion();
  const activa = { 'detalle-plato.html': 'menu.html' }[PAGINA] || PAGINA;
  const li = (h, t) => `<li class="nav-item"><a class="nav-link ${activa === h ? 'active' : ''}" href="${h}">${t}</a></li>`;
  const cocina = s && ['cocina', 'admin'].includes(s.rol) ? li('cocina.html', 'Cocina') : '';
  const panelAdmin = s && s.rol === 'admin' ? li('admin.html', 'Panel admin') : '';
  const btnCerrarNav = s ? `<li class="nav-item ms-lg-2 mt-2 mt-lg-0"><button type="button" class="btn btn-outline-light btn-sm" id="btnSalirNav">Cerrar sesión</button></li>` : '';
  $('navbar-ff').innerHTML = `
  <nav class="navbar navbar-expand-lg bg-dark" data-bs-theme="dark"><div class="container">
    <a class="navbar-brand fw-bold ff-brand" href="index.html">FASTFOOD</a>
    <button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#menuPrincipal" aria-controls="menuPrincipal" aria-expanded="false" aria-label="Mostrar navegación"><span class="navbar-toggler-icon"></span></button>
    <div class="collapse navbar-collapse" id="menuPrincipal"><ul class="navbar-nav ms-auto align-items-lg-center">
      ${li('index.html', 'Inicio')}${li('menu.html', 'Menú')}${li('reserva.html', 'Reservas')}${li('galeria.html', 'Galería')}${li('cuenta.html', s ? esc(s.nombre) : 'Mi cuenta')}${cocina}${panelAdmin}
      <li class="nav-item"><a class="nav-link d-inline-flex align-items-center gap-1 ${activa === 'carrito.html' ? 'active' : ''}" href="carrito.html" aria-label="Carrito de pedido" title="Tu pedido">${ICONOS.carrito}<span class="badge text-bg-primary rounded-pill" id="contadorCarrito">0</span></a></li>
      <li class="nav-item ms-lg-2 mt-2 mt-lg-0"><button type="button" class="btn btn-outline-light btn-sm ff-btn-tema" id="btnTema" aria-label="Cambiar tema">Oscuro</button></li>
      ${btnCerrarNav}
    </ul></div></div></nav>`;
  aplicarTema(obtenerPreferencias().tema);
  if ($('btnTema')) $('btnTema').onclick = alternarTema;
  if ($('btnSalirNav')) $('btnSalirNav').onclick = cerrarSesion;
  const a = 'link-light link-underline-opacity-0 link-opacity-75-hover';
  $('footer-ff').outerHTML = `
  <footer class="bg-dark text-light py-5 mt-5" data-bs-theme="dark"><div class="container"><div class="row g-4">
    <div class="col-md-3"><strong class="ff-brand">FASTFOOD</strong><p class="small text-secondary mt-2 mb-0">Sistema web de gestión integral para restaurantes.</p></div>
    <div class="col-md-3"><strong>Navegación</strong><ul class="list-unstyled small mt-2">
      <li><a class="${a}" href="index.html">Inicio</a></li><li><a class="${a}" href="menu.html">Menú</a></li><li><a class="${a}" href="reserva.html">Reservas</a></li><li><a class="${a}" href="galeria.html">Galería</a></li><li><a class="${a}" href="nosotros.html">Nosotros</a></li></ul></div>
    <div class="col-md-3"><strong>Contacto</strong><ul class="list-unstyled small text-secondary mt-2">
      <li>Mocoa, Putumayo</li><li><a class="${a}" href="contacto.html">contacto@fastfood.com</a></li><li>Lun–Dom · 11am–10pm</li></ul></div>
    <div class="col-md-3"><strong>Acceso</strong><ul class="list-unstyled small mt-2">
      <li><a class="${a}" href="cuenta.html">Mi cuenta</a></li></ul></div>
  </div><p class="text-center small text-secondary mt-4 mb-0">© 2026 Fastfood - Todos los derechos reservados.</p></div></footer>`;
})();

/* ---------- Carrito ---------- */

/**
 * Obtiene la lista de ítems actualmente en el carrito desde `localStorage`.
 * @returns {Array<{id: number, cant: number}>} Ítems del carrito.
 */
const obtenerCarrito = () => leer('ff_carrito', []);

/**
 * Actualiza el contador numérico del ícono de carrito en la barra de navegación.
 * @returns {void}
 */
function actualizarContador() {
  const el = $('contadorCarrito');
  if (el) el.textContent = obtenerCarrito().reduce((s, x) => s + x.cant, 0);
}

/**
 * Agrega un plato al carrito (o incrementa su cantidad), actualiza `localStorage`
 * y muestra una notificación Toast.
 * @param {number} id - Identificador del plato a agregar.
 * @param {number} [cant=1] - Cantidad de unidades a añadir.
 * @returns {void}
 */
function agregarAlCarrito(id, cant = 1) {
  const c = obtenerCarrito();
  const it = c.find(x => x.id === id);
  it ? it.cant += cant : c.push({ id, cant });
  guardar('ff_carrito', c);
  actualizarContador();
  const p = getMenu().find(m => m.id === id);
  aviso(`${p ? esc(p.nombre) : 'Plato'} agregado al pedido`);
}
actualizarContador();

/* ---------- Tarjeta de plato (inicio y menú) ---------- */

/**
 * Construye el marcado HTML de una tarjeta de plato para las vistas de inicio y menú.
 * @param {Object} p - Objeto plato del catálogo.
 * @returns {string} Cadena HTML con la columna y tarjeta Bootstrap.
 */
function tarjetaPlato(p) {
  const media = p.imagen
    ? `<img src="${esc(p.imagen)}" alt="${esc(p.nombre)}" class="plato-card-img" loading="lazy">`
    : `<div class="bg-body-secondary text-secondary d-flex align-items-center justify-content-center small text-uppercase fw-semibold" style="height:210px;letter-spacing:0.06em">Sin imagen</div>`;
  return `<div class="col-md-6 col-lg-4"><div class="card border-0 h-100 overflow-hidden ff-card-hover">
    ${media}
    <div class="card-body d-flex flex-column">
      <h3 class="h6 fw-bold">${esc(p.nombre)}</h3>
      <p class="small text-secondary">${esc(p.descripcion)}</p>
      <div class="d-flex justify-content-between align-items-center mt-auto">
        <strong>${moneda(p.precio)}</strong>
        <div><a href="detalle-plato.html?id=${p.id}" class="small me-2">Ver</a>
        <button class="btn btn-dark btn-sm rounded-pill" onclick="agregarAlCarrito(${p.id})">Agregar</button></div>
      </div>
    </div></div></div>`;
}

/* ---------- Inicio: destacados ---------- */
if ($('destacados')) $('destacados').innerHTML = getMenu().slice(0, 3).map(tarjetaPlato).join('');

/* ---------- Menú: buscador y filtros ---------- */
if ($('listaPlatos')) {
  let cat = obtenerPreferencias().categoriaMenu || 'todas', txt = '';
  const botonesFiltro = document.querySelectorAll('#filtros button');
  const actualizarBotones = () => botonesFiltro.forEach(x => {
    x.className = 'btn btn-sm ' + (x.dataset.cat === cat ? 'btn-dark' : 'btn-outline-dark');
  });
  const pintar = () => {
    const r = getMenu().filter(p => (cat === 'todas' || p.categoria === cat) && p.nombre.toLowerCase().includes(txt.toLowerCase()));
    $('listaPlatos').innerHTML = r.length ? r.map(tarjetaPlato).join('') : '<p class="text-secondary">No se encontraron platos.</p>';
  };
  $('buscador').addEventListener('input', e => { txt = e.target.value; pintar(); });
  botonesFiltro.forEach(b => b.addEventListener('click', () => {
    cat = b.dataset.cat;
    guardarPreferencias({ categoriaMenu: cat });
    actualizarBotones();
    pintar();
  }));
  actualizarBotones();
  pintar();
}

/* ---------- Detalle del plato ---------- */
if ($('detallePlato')) {
  const id = new URLSearchParams(location.search).get('id');
  const p = getMenu().find(x => String(x.id) === id);
  const mediaDetalle = p && p.imagen
    ? `<img src="${esc(p.imagen)}" alt="${esc(p.nombre)}" class="plato-detalle-img shadow-sm" loading="lazy">`
    : `<div class="bg-body-secondary text-secondary rounded-4 d-flex align-items-center justify-content-center small text-uppercase fw-semibold" style="height:340px;letter-spacing:0.06em">Sin imagen disponible</div>`;
  $('detallePlato').innerHTML = p ? `
    <div class="col-md-5">${mediaDetalle}</div>
    <div class="col-md-7">
      <span class="badge text-bg-success text-capitalize">${esc(p.categoria)}</span>
      <h2 class="fw-bold mt-2">${esc(p.nombre)}</h2>
      <p class="text-secondary">${esc(p.descripcion)}</p>
      <h3 class="h6">Ingredientes</h3>
      <ul>${(p.ingredientes || []).map(i => `<li>${esc(i)}</li>`).join('')}</ul>
      <p class="fs-3 fw-bold">${moneda(p.precio)}</p>
      <div class="d-flex gap-3 align-items-center">
        <input id="cantDetalle" type="number" min="1" max="20" value="1" class="form-control" style="width:90px" aria-label="Cantidad">
        <button class="btn btn-primary" id="btnAgregarDetalle">Agregar al pedido</button>
      </div></div>`
    : '<p>Plato no encontrado. <a href="menu.html">Volver al menú</a></p>';
  if (p) $('btnAgregarDetalle').onclick = () => agregarAlCarrito(p.id, Math.max(1, parseInt($('cantDetalle').value) || 1));
}

/* ---------- Carrito / pedido ---------- */
function pintarCarrito() {
  const cont = $('itemsCarrito');
  if (!cont) return;
  const menu = getMenu();
  const c = obtenerCarrito().map(i => ({ ...i, p: menu.find(m => m.id === i.id) })).filter(i => i.p);
  if (!c.length) {
    cont.innerHTML = '<div class="text-center py-5"><p class="h5 fw-bold mb-2">Tu pedido está vacío</p><p class="text-secondary mb-4">Explora nuestro menú y agrega los platos que prefieras.</p><a href="menu.html" class="btn btn-primary">Ir al menú</a></div>';
    $('subtotal').textContent = moneda(0);
    return;
  }
  cont.innerHTML = c.map(i => `<div class="card border-0 shadow-sm mb-3"><div class="card-body d-flex align-items-center gap-3 flex-wrap">
    ${i.p.imagen ? `<img src="${esc(i.p.imagen)}" alt="${esc(i.p.nombre)}" class="carrito-thumb" loading="lazy">` : `<div class="carrito-thumb bg-body-secondary text-secondary d-flex align-items-center justify-content-center small fw-semibold">${esc(i.p.nombre.slice(0, 2).toUpperCase())}</div>`}
    <div class="flex-grow-1"><strong>${esc(i.p.nombre)}</strong><br><small class="text-secondary">${moneda(i.p.precio)} c/u</small></div>
    <div class="btn-group btn-group-sm"><button class="btn btn-outline-dark" data-act="menos" data-id="${i.id}">−</button><span class="btn btn-light disabled">${i.cant}</span><button class="btn btn-outline-dark" data-act="mas" data-id="${i.id}">+</button></div>
    <strong class="text-end" style="min-width:90px">${moneda(i.p.precio * i.cant)}</strong>
    <button class="btn btn-sm btn-outline-danger" data-act="quitar" data-id="${i.id}" aria-label="Eliminar ${esc(i.p.nombre)}">Eliminar</button></div></div>`).join('');
  $('subtotal').textContent = moneda(c.reduce((s, i) => s + i.p.precio * i.cant, 0));
}
if ($('itemsCarrito')) {
  $('itemsCarrito').addEventListener('click', e => {
    const b = e.target.closest('button[data-act]');
    if (!b) return;
    const id = Number(b.dataset.id);
    let c = obtenerCarrito();
    const it = c.find(x => x.id === id);
    if (b.dataset.act === 'mas') it.cant++;
    if (b.dataset.act === 'menos') it.cant--;
    c = c.filter(x => x.cant > 0 && !(b.dataset.act === 'quitar' && x.id === id));
    guardar('ff_carrito', c);
    actualizarContador(); pintarCarrito();
  });
  $('btnConfirmar').onclick = () => {
    const menu = getMenu();
    const items = obtenerCarrito().map(i => { const p = menu.find(m => m.id === i.id); return p && { id: p.id, nombre: p.nombre, precio: p.precio, cant: i.cant }; }).filter(Boolean);
    if (!items.length) return aviso('Agrega al menos un plato');
    const s = sesion(), ped = leer('ff_pedidos', []);
    const id = Math.max(1000, ...ped.map(p => p.id)) + 1;
    ped.push({ id, fecha: new Date().toISOString(), cliente: s ? s.correo : 'Invitado', items, total: items.reduce((t, i) => t + i.precio * i.cant, 0),
      tipo: $('tipoPedido').value, notas: $('notasPedido').value.trim(), estado: 'pendiente' });
    guardar('ff_pedidos', ped); guardar('ff_carrito', []);
    actualizarContador(); pintarCarrito(); $('notasPedido').value = '';
    $('resultadoPedido').innerHTML = `<div class="alert alert-success mt-3">Pedido #${id} enviado a cocina. ${s ? 'Puedes seguirlo en <a href="cuenta.html">Mi cuenta</a>.' : ''}</div>`;
  };
  pintarCarrito();
}

/* ---------- Reserva ---------- */
if ($('formReserva')) {
  const fr = $('formReserva');
  const q = new URLSearchParams(location.search);
  ['fecha', 'hora', 'personas', 'telefono'].forEach(k => { if (q.get(k)) $(k).value = q.get(k); });
  $('fecha').min = new Date().toISOString().slice(0, 10);
  const color = { libre: 'success', reservada: 'warning', ocupada: 'danger' };
  const pintarMesas = () => $('mesasDisp').innerHTML = getMesas().map(m =>
    `<div class="col-6 col-md-3"><div class="rounded-3 p-2 text-center bg-${color[m.estado]}-subtle"><strong>Mesa ${m.numero}</strong><br><small>${m.capacidad} pers. · ${m.estado}</small></div></div>`).join('');
  pintarMesas();
  fr.addEventListener('submit', e => {
    e.preventDefault();
    fr.classList.add('was-validated');
    if (!fr.checkValidity()) return;
    const mesas = getMesas(), n = parseInt($('personas').value);
    const mesa = mesas.filter(m => m.estado === 'libre' && m.capacidad >= n).sort((a, b) => a.capacidad - b.capacidad)[0];
    if (!mesa) { $('mensajeReserva').innerHTML = '<div class="alert alert-warning mt-3">No hay mesas libres para ese número de personas. Llámanos al 300 000 0000.</div>'; return; }
    mesa.estado = 'reservada'; guardar('ff_mesas', mesas);
    const r = leer('ff_reservas', []);
    r.push({ id: Date.now(), fecha: $('fecha').value, hora: $('hora').value, personas: n, nombre: $('nombreReserva').value.trim(), telefono: $('telefono').value.trim(), notas: $('notasReserva').value.trim(), mesa: mesa.numero });
    guardar('ff_reservas', r);
    $('mensajeReserva').innerHTML = `<div class="alert alert-success mt-3">¡Reserva confirmada! Mesa ${mesa.numero} para ${n} persona(s).</div>`;
    fr.reset(); fr.classList.remove('was-validated'); pintarMesas();
  });
}

/* ---------- Mi cuenta (autenticación real con SQLite/Express) ---------- */
if ($('vistaAcceso')) {
  const msg = (t, tipo = 'danger') => {
    $('msgCuenta').innerHTML = `<div class="alert alert-${tipo} alert-dismissible fade show" role="alert">${esc(t)}<button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Cerrar"></button></div>`;
  };
  const render = () => {
    const s = sesion();
    $('vistaAcceso').classList.toggle('d-none', !!s);
    $('vistaCuenta').classList.toggle('d-none', !s);
    if (!s) return;
    $('saludoCuenta').textContent = 'Hola, ' + s.nombre;
    $('datosCuenta').innerHTML = `<li>Correo: ${esc(s.correo)}</li><li class="text-capitalize">Rol: ${esc(s.rol)}</li>`;
    $('accesosRol').innerHTML = s.rol === 'admin' ? '<a class="btn btn-primary btn-sm me-2" href="admin.html">Ir al panel</a><a class="btn btn-outline-dark btn-sm" href="cocina.html">Ir a cocina</a>'
      : s.rol === 'cocina' ? '<a class="btn btn-primary btn-sm" href="cocina.html">Ir a cocina</a>' : '';
    const ped = leer('ff_pedidos', []).filter(p => p.cliente === s.correo).reverse();
    $('tablaHistorial').innerHTML = ped.length ? ped.map(p => `<tr><td>#${p.id}</td><td>${new Date(p.fecha).toLocaleDateString('es-CO')}</td>
      <td>${p.items.map(i => i.cant + '× ' + esc(i.nombre)).join(', ')}</td><td>${moneda(p.total)}</td><td>${badgeEstado(p.estado)}</td></tr>`).join('')
      : '<tr><td colspan="5" class="text-center text-secondary">Aún no has hecho pedidos.</td></tr>';
  };

  $('formLogin').addEventListener('submit', async e => {
    e.preventDefault();
    const f = $('formLogin');
    f.classList.add('was-validated');
    if (!f.checkValidity()) return;

    const btn = $('btnLoginSubmit');
    const correo = $('correoLogin').value.trim().toLowerCase();
    const password = $('claveLogin').value;

    btn.disabled = true;
    btn.textContent = 'Verificando...';
    $('msgCuenta').innerHTML = '';

    try {
      const resp = await fetch(`${API_URL}/api/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ correo, password })
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        return msg(data.error || 'Correo o contraseña incorrectos.', 'danger');
      }
      guardarSesion({ id: data.id, nombre: data.nombre, correo: data.correo, rol: data.rol });
      if (data.rol === 'admin') location.href = 'admin.html';
      else if (data.rol === 'cocina') location.href = 'cocina.html';
      else location.href = 'cuenta.html';
    } catch {
      msg(`No se pudo conectar con el servidor de autenticación (${API_URL || location.origin}). Verifica que el backend esté iniciado.`, 'danger');
    } finally {
      btn.disabled = false;
      btn.textContent = 'Entrar';
    }
  });

  $('formRegistro').addEventListener('submit', async e => {
    e.preventDefault();
    const f = $('formRegistro');
    f.classList.add('was-validated');
    if (!f.checkValidity()) return;

    const btn = $('btnRegSubmit');
    const nombre = $('nombreReg').value.trim();
    const correo = $('correoReg').value.trim().toLowerCase();
    const password = $('claveReg').value;

    btn.disabled = true;
    btn.textContent = 'Creando cuenta...';
    $('msgCuenta').innerHTML = '';

    try {
      const resp = await fetch(`${API_URL}/api/registro`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nombre, correo, password })
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        return msg(data.error || 'No se pudo completar el registro.', resp.status === 409 ? 'warning' : 'danger');
      }
      f.reset();
      f.classList.remove('was-validated');
      msg('Cuenta creada correctamente. Ya puedes iniciar sesión.', 'success');
      if ($('correoLogin')) $('correoLogin').value = correo;
      if ($('btnTabLogin') && window.bootstrap) bootstrap.Tab.getOrCreateInstance($('btnTabLogin')).show();
    } catch {
      msg(`No se pudo conectar con el servidor de autenticación (${API_URL || location.origin}). Verifica que el backend esté iniciado.`, 'danger');
    } finally {
      btn.disabled = false;
      btn.textContent = 'Crear cuenta';
    }
  });

  $('btnSalir').onclick = cerrarSesion;
  render();
}

/* ---------- Contacto ---------- */
if ($('formContacto')) {
  $('formContacto').addEventListener('submit', e => {
    e.preventDefault();
    const f = $('formContacto'); f.classList.add('was-validated');
    if (!f.checkValidity()) return;
    const m = leer('ff_mensajes', []);
    m.push({ fecha: new Date().toISOString(), nombre: $('nombre').value, correo: $('correo').value, asunto: $('asunto').value, mensaje: $('mensaje').value });
    guardar('ff_mensajes', m);
    f.reset(); f.classList.remove('was-validated');
    $('msgContacto').innerHTML = '<div class="alert alert-success mt-3">¡Gracias! Recibimos tu mensaje y te responderemos pronto.</div>';
  });
}

/* ---------- Cocina (rol cocina / admin) ---------- */
if ($('colPendiente') && proteger(['cocina', 'admin'])) {
  const SIG = { pendiente: ['preparacion', 'Iniciar preparación', 'primary'], preparacion: ['listo', 'Marcar listo', 'success'], listo: ['entregado', 'Marcar entregado', 'dark'] };
  const COL = { pendiente: ['colPendiente', 'danger'], preparacion: ['colPreparacion', 'warning'], listo: ['colListo', 'success'] };
  const pintar = () => {
    const ped = leer('ff_pedidos', []);
    Object.keys(COL).forEach(est => {
      const l = ped.filter(p => p.estado === est);
      $(COL[est][0]).innerHTML = l.length ? l.map(p => `<div class="card border-0 border-start border-4 border-${COL[est][1]} shadow-sm mb-3"><div class="card-body">
        <div class="d-flex justify-content-between"><strong>Pedido #${p.id}</strong><small class="text-secondary">${new Date(p.fecha).toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' })}</small></div>
        <small class="text-secondary">${esc(p.tipo)}</small>
        <ul class="mb-2 mt-2 small">${p.items.map(i => `<li>${i.cant}× ${esc(i.nombre)}</li>`).join('')}</ul>
        ${p.notas ? `<p class="small text-secondary fst-italic mb-2"><strong class="fst-normal text-body">Nota:</strong> ${esc(p.notas)}</p>` : ''}
        <button class="btn btn-${SIG[est][2]} btn-sm w-100" data-id="${p.id}">${SIG[est][1]}</button></div></div>`).join('')
        : '<p class="text-secondary small mb-0">Sin pedidos.</p>';
    });
  };
  document.querySelector('main').addEventListener('click', e => {
    const b = e.target.closest('button[data-id]');
    if (!b) return;
    const ped = leer('ff_pedidos', []), p = ped.find(x => x.id === Number(b.dataset.id));
    p.estado = SIG[p.estado][0]; guardar('ff_pedidos', ped); pintar();
  });
  setInterval(pintar, 5000);
  window.addEventListener('storage', pintar);   // se actualiza si otra pestaña crea un pedido
  pintar();
}

/* ---------- Panel administrativo (rol admin) ---------- */
if ($('panelAdmin') && proteger(['admin'])) {
  const modal = new bootstrap.Modal($('modalPlato'));
  const barra = (pct, color = 'primary') => `<div class="progress" style="height:10px"><div class="progress-bar" style="width:${pct}%"></div></div>`;
  const pintar = () => {
    const menu = getMenu(), inv = leer('ff_inventario', INVENTARIO), mesas = getMesas(), ped = leer('ff_pedidos', []), res = leer('ff_reservas', []);
    const hoy = new Date().toDateString();
    const kpi = [['Ventas de hoy', moneda(ped.filter(p => new Date(p.fecha).toDateString() === hoy).reduce((s, p) => s + p.total, 0))],
      ['Pedidos activos', ped.filter(p => p.estado !== 'entregado').length],
      ['Mesas no libres', mesas.filter(m => m.estado !== 'libre').length + ' / ' + mesas.length],
      ['Insumos por reponer', inv.filter(i => i.cantidad < i.minimo).length]];
    $('kpis').innerHTML = kpi.map(([t, v]) => `<div class="col-6 col-lg-3"><div class="card border-0 shadow-sm text-center p-3"><div class="fs-3 fw-bold">${v}</div><small class="text-secondary">${t}</small></div></div>`).join('');

    $('tablaMenu').innerHTML = menu.map(p => `<tr><td>${p.imagen ? `<img src="${esc(p.imagen)}" alt="${esc(p.nombre)}" class="admin-thumb me-2" loading="lazy">` : ''}${esc(p.nombre)}</td><td class="text-capitalize">${esc(p.categoria)}</td><td>${moneda(p.precio)}</td>
      <td class="text-end"><button class="btn btn-sm btn-outline-dark" data-act="editar" data-id="${p.id}">Editar</button> <button class="btn btn-sm btn-outline-danger" data-act="eliminar" data-id="${p.id}">Eliminar</button></td></tr>`).join('');

    $('tablaInventario').innerHTML = inv.map((i, n) => `<tr><td>${esc(i.insumo)}</td>
      <td><div class="btn-group btn-group-sm"><button class="btn btn-outline-dark" data-act="ins-menos" data-n="${n}">−</button><span class="btn btn-light disabled">${i.cantidad} ${esc(i.unidad)}</span><button class="btn btn-outline-dark" data-act="ins-mas" data-n="${n}">+</button></div></td>
      <td>${i.minimo} ${esc(i.unidad)}</td><td>${i.cantidad < i.minimo ? '<span class="badge text-bg-danger">Reponer</span>' : '<span class="badge text-bg-success">OK</span>'}</td></tr>`).join('');

    $('tablaPedidos').innerHTML = ped.slice().reverse().map(p => `<tr><td>#${p.id}</td><td>${new Date(p.fecha).toLocaleDateString('es-CO')}</td><td>${esc(p.cliente)}</td>
      <td>${p.items.map(i => i.cant + '× ' + esc(i.nombre)).join(', ')}</td><td>${moneda(p.total)}</td><td>${badgeEstado(p.estado)}</td></tr>`).join('');

    $('mesasAdmin').innerHTML = mesas.map((m, n) => `<div class="col-6 col-md-3"><div class="card border-0 shadow-sm p-3"><strong>Mesa ${m.numero}</strong><small class="text-secondary mb-2">${m.capacidad} personas</small>
      <select class="form-select form-select-sm" data-mesa="${n}"><option ${m.estado === 'libre' ? 'selected' : ''}>libre</option><option ${m.estado === 'reservada' ? 'selected' : ''}>reservada</option><option ${m.estado === 'ocupada' ? 'selected' : ''}>ocupada</option></select></div></div>`).join('');
    $('tablaReservas').innerHTML = res.length ? res.slice().reverse().map(r => `<tr><td>${esc(r.fecha)}</td><td>${esc(r.hora)}</td><td>${esc(r.nombre)}</td><td>${r.personas}</td><td>Mesa ${r.mesa}</td><td>${esc(r.telefono)}</td></tr>`).join('')
      : '<tr><td colspan="6" class="text-center text-secondary">Sin reservas todavía.</td></tr>';

    // Reportes
    const porDia = {}, porPlato = {};
    ped.forEach(p => { const d = new Date(p.fecha).toLocaleDateString('es-CO'); porDia[d] = (porDia[d] || 0) + p.total; p.items.forEach(i => porPlato[i.nombre] = (porPlato[i.nombre] || 0) + i.cant); });
    const maxD = Math.max(1, ...Object.values(porDia));
    $('repVentas').innerHTML = Object.entries(porDia).map(([d, v]) => `<div class="mb-2"><div class="d-flex justify-content-between small"><span>${d}</span><strong>${moneda(v)}</strong></div>${barra(v / maxD * 100)}</div>`).join('') || '<p class="text-secondary">Sin ventas.</p>';
    const top = Object.entries(porPlato).sort((a, b) => b[1] - a[1]).slice(0, 5), maxP = Math.max(1, ...top.map(t => t[1]));
    $('repTop').innerHTML = top.map(([n, c]) => `<div class="mb-2"><div class="d-flex justify-content-between small"><span>${esc(n)}</span><strong>${c} und</strong></div>${barra(c / maxP * 100)}</div>`).join('') || '<p class="text-secondary">Sin datos.</p>';
    const oc = Math.round(mesas.filter(m => m.estado !== 'libre').length / mesas.length * 100);
    $('repOcupacion').innerHTML = `<div class="fs-3 fw-bold">${oc}%</div>${barra(oc)}<small class="text-secondary">de las mesas están reservadas u ocupadas</small>`;
  };

  $('panelAdmin').addEventListener('click', e => {
    const b = e.target.closest('button[data-act]');
    if (!b) return;
    const act = b.dataset.act;
    if (act === 'editar' || act === 'eliminar') {
      const menu = getMenu(), p = menu.find(x => x.id === Number(b.dataset.id));
      if (act === 'eliminar') { if (confirm('¿Eliminar "' + p.nombre + '" del menú?')) { guardar('ff_menu', menu.filter(x => x !== p)); pintar(); } return; }
      $('platoId').value = p.id; $('platoNombre').value = p.nombre; $('platoCat').value = p.categoria; $('platoPrecio').value = p.precio;
      if ($('platoImagen')) $('platoImagen').value = p.imagen || ''; $('platoDesc').value = p.descripcion; $('platoIng').value = (p.ingredientes || []).join(', ');
      $('tituloModal').textContent = 'Editar plato'; modal.show();
    }
    if (act === 'nuevo') { $('formPlato').reset(); $('platoId').value = ''; $('tituloModal').textContent = 'Nuevo plato'; modal.show(); }
    if (act === 'ins-mas' || act === 'ins-menos') {
      const inv = leer('ff_inventario', INVENTARIO), i = inv[b.dataset.n];
      i.cantidad = Math.max(0, i.cantidad + (act === 'ins-mas' ? 1 : -1)); guardar('ff_inventario', inv); pintar();
    }
  });
  $('panelAdmin').addEventListener('change', e => {
    if (e.target.dataset.mesa === undefined) return;
    const mesas = getMesas(); mesas[e.target.dataset.mesa].estado = e.target.value; guardar('ff_mesas', mesas); pintar();
  });
  $('formPlato').addEventListener('submit', e => {
    e.preventDefault();
    const menu = getMenu(), id = Number($('platoId').value);
    const datos = { nombre: $('platoNombre').value.trim(), categoria: $('platoCat').value, precio: Number($('platoPrecio').value),
      imagen: $('platoImagen') ? $('platoImagen').value.trim() : '',
      descripcion: $('platoDesc').value.trim(), ingredientes: $('platoIng').value.split(',').map(x => x.trim()).filter(Boolean) };
    if (id) Object.assign(menu.find(x => x.id === id), datos);
    else menu.push({ id: Math.max(0, ...menu.map(x => x.id)) + 1, ...datos });
    guardar('ff_menu', menu); modal.hide(); pintar();
  });
  pintar();
}

/* ---------- API externa Open-Meteo: Clima en vivo de Mocoa, Putumayo ---------- */

/**
 * Traduce un código meteorológico estándar WMO devuelto por Open-Meteo
 * a una descripción legible en español y un indicador de lluvia.
 * @param {number} codigo - Código numérico WMO (`weather_code`).
 * @returns {{texto: string, lluvia: boolean}} Información climática interpretada.
 */
function interpretarClimaWMO(codigo) {
  if (codigo === 0) return { texto: 'Despejado', lluvia: false };
  if ([1, 2, 3].includes(codigo)) return { texto: 'Parcialmente nublado', lluvia: false };
  if ([45, 48].includes(codigo)) return { texto: 'Neblina amazónica', lluvia: false };
  if ([51, 53, 55, 56, 57].includes(codigo)) return { texto: 'Llovizna ligera', lluvia: true };
  if ([61, 63, 65, 80, 81, 82].includes(codigo)) return { texto: 'Lluvia en Mocoa', lluvia: true };
  if ([95, 96, 99].includes(codigo)) return { texto: 'Tormenta eléctrica', lluvia: true };
  return { texto: 'Clima variable', lluvia: false };
}

/**
 * Consulta la API pública Open-Meteo para Mocoa, Putumayo (1.1493, -76.6464)
 * y renderiza las condiciones actuales con recomendación de terraza o salón interior
 * en `#widgetClima` (inicio) y `#widgetClimaReserva` (reservas).
 * @async
 * @returns {Promise<void>}
 */
async function cargarClimaMocoa() {
  const contInicio = $('widgetClima');
  const contReserva = $('widgetClimaReserva');
  if (!contInicio && !contReserva) return;

  const url = 'https://api.open-meteo.com/v1/forecast?latitude=1.1493&longitude=-76.6464&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m&timezone=America%2FBogota';
  try {
    const resp = await fetch(url);
    if (!resp.ok) throw new Error('HTTP ' + resp.status);
    const data = await resp.json();
    const cur = data.current || {};
    const temp = Math.round(cur.temperature_2m);
    const hum = Math.round(cur.relative_humidity_2m);
    const viento = Math.round(cur.wind_speed_10m);
    const info = interpretarClimaWMO(cur.weather_code);
    const recomendacion = info.lluvia
      ? 'Clima lluvioso: te recomendamos reservar en nuestro salón interior climatizado o pedir a domicilio.'
      : 'Excelente clima: ideal para disfrutar nuestra terraza al aire libre o el salón principal.';

    if (contInicio) {
      contInicio.innerHTML = `
        <div class="d-flex flex-wrap align-items-center justify-content-between gap-3">
          <div>
            <div class="d-flex align-items-center gap-2 mb-1">
              <span class="ff-clima-dot" aria-hidden="true"></span>
              <span class="small fw-semibold text-uppercase text-secondary">Clima en vivo · Mocoa, Putumayo (Open-Meteo)</span>
            </div>
            <p class="mb-0 fw-bold">${temp}°C · ${esc(info.texto)} <span class="fw-normal text-secondary small ms-2">Humedad ${hum}% · Viento ${viento} km/h</span></p>
            <p class="small text-secondary mb-0">${esc(recomendacion)}</p>
          </div>
          <div class="d-flex gap-2">
            <a href="reserva.html" class="btn btn-primary btn-sm">Reservar ahora</a>
            <button type="button" class="btn btn-outline-dark btn-sm d-inline-flex align-items-center gap-1" id="btnRefrescarClima" title="Actualizar clima" aria-label="Actualizar clima">${ICONOS.actualizar}<span>Actualizar</span></button>
          </div>
        </div>`;
      if ($('btnRefrescarClima')) $('btnRefrescarClima').onclick = cargarClimaMocoa;
    }

    if (contReserva) {
      contReserva.innerHTML = `
        <div>
          <div class="small fw-bold">Mocoa ahora: ${temp}°C · ${esc(info.texto)} <span class="fw-normal text-secondary">(Humedad ${hum}%)</span></div>
          <div class="small text-secondary">${esc(recomendacion)}</div>
        </div>`;
    }
  } catch {
    const fallback = '<div class="small text-secondary">No fue posible consultar Open-Meteo en este momento. Nuestro salón climatizado y terraza están disponibles de 11am a 10pm.</div>';
    if (contInicio) contInicio.innerHTML = fallback;
    if (contReserva) contReserva.innerHTML = fallback;
  }
}
cargarClimaMocoa();

/* ---------- Galería interactiva: filtros y modal Lightbox ---------- */
if ($('gridGaleria')) {
  const items = Array.from(document.querySelectorAll('#gridGaleria [data-gal-item]'));
  const botones = Array.from(document.querySelectorAll('#filtrosGaleria button[data-gal-cat]'));
  const modalEl = $('modalLightbox');
  const modalLightbox = modalEl && window.bootstrap ? new bootstrap.Modal(modalEl) : null;
  let catActiva = obtenerPreferencias().categoriaGaleria || 'todas';
  let visibles = items;
  let indiceActual = 0;

  const aplicarFiltroGaleria = cat => {
    catActiva = cat;
    guardarPreferencias({ categoriaGaleria: cat });
    botones.forEach(b => {
      b.className = 'btn btn-sm ' + (b.dataset.galCat === cat ? 'btn-dark' : 'btn-outline-dark');
    });
    visibles = [];
    items.forEach(col => {
      const coincide = cat === 'todas' || col.dataset.galCat === cat;
      col.classList.toggle('d-none', !coincide);
      if (coincide) visibles.push(col);
    });
    if ($('contadorGaleria')) {
      $('contadorGaleria').textContent = `Mostrando ${visibles.length} fotografía${visibles.length === 1 ? '' : 's'}`;
    }
  };

  const mostrarEnLightbox = idx => {
    if (!visibles.length || !modalLightbox) return;
    indiceActual = (idx + visibles.length) % visibles.length;
    const fig = visibles[indiceActual].querySelector('figure');
    const img = fig.querySelector('img');
    $('lightboxImg').src = img.getAttribute('src');
    $('lightboxImg').alt = img.getAttribute('alt') || fig.dataset.galTitulo || '';
    $('lightboxTitulo').textContent = fig.dataset.galTitulo || img.alt || 'Fotografía';
    $('lightboxCat').textContent = fig.dataset.galCategoria || 'Galería';
    $('lightboxDesc').textContent = fig.dataset.galDesc || '';
    $('lightboxContador').textContent = `${indiceActual + 1} / ${visibles.length}`;
  };

  botones.forEach(b => b.addEventListener('click', () => aplicarFiltroGaleria(b.dataset.galCat)));

  items.forEach(col => {
    const fig = col.querySelector('figure');
    const abrir = () => {
      const pos = visibles.indexOf(col);
      if (pos === -1 || !modalLightbox) return;
      mostrarEnLightbox(pos);
      modalLightbox.show();
    };
    fig.addEventListener('click', abrir);
    fig.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        abrir();
      }
    });
  });

  if ($('lightboxPrev')) $('lightboxPrev').onclick = () => mostrarEnLightbox(indiceActual - 1);
  if ($('lightboxNext')) $('lightboxNext').onclick = () => mostrarEnLightbox(indiceActual + 1);
  if (modalEl) {
    document.addEventListener('keydown', e => {
      if (!modalEl.classList.contains('show')) return;
      if (e.key === 'ArrowLeft') mostrarEnLightbox(indiceActual - 1);
      if (e.key === 'ArrowRight') mostrarEnLightbox(indiceActual + 1);
    });
  }

  aplicarFiltroGaleria(catActiva);
}
