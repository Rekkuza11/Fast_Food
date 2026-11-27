/**
 * @fileoverview Catálogo semilla de datos iniciales para el frontend de Fastfood.
 * Define los arreglos globales `MENU`, `INVENTARIO` y `MESAS`, los cuales se cargan
 * por primera vez en `localStorage` desde `js/script.js`.
 * La autenticación de usuarios se gestiona en el backend SQLite (`backend/fastfood.db`).
 *
 * @module sitio-web-empresa/js/datos
 */

/**
 * @typedef {Object} Plato
 * @property {number} id - Identificador único del plato.
 * @property {string} nombre - Nombre comercial del plato.
 * @property {'entradas'|'fuertes'|'postres'|'bebidas'} categoria - Categoría del menú.
 * @property {number} precio - Precio unitario en pesos colombianos (COP).
 * @property {string} emoji - Emoji de respaldo visual.
 * @property {string} imagen - Ruta relativa a la fotografía local en `img/platos/`.
 * @property {string} descripcion - Descripción corta del plato.
 * @property {string[]} ingredientes - Lista de ingredientes principales.
 */

/**
 * @typedef {Object} Insumo
 * @property {string} insumo - Nombre del ingrediente o materia prima.
 * @property {number} cantidad - Existencia actual en bodega.
 * @property {string} unidad - Unidad de medida (`kg`, `und`, etc.).
 * @property {number} minimo - Umbral mínimo antes de emitir alerta de reposición.
 */

/**
 * @typedef {Object} Mesa
 * @property {number} numero - Número visible de la mesa en el restaurante.
 * @property {number} capacidad - Capacidad máxima de comensales.
 * @property {'libre'|'reservada'|'ocupada'} estado - Estado operativo actual.
 */

/** @type {Plato[]} Catálogo inicial del menú digital. */
const MENU = [
  { id: 1, nombre: 'Hamburguesa de la casa', categoria: 'fuertes', precio: 28000, emoji: '🍔',
    imagen: 'img/platos/hamburguesa-clasica.jpg',
    descripcion: 'Carne artesanal, queso cheddar y salsa especial.',
    ingredientes: ['Carne de res', 'Pan brioche', 'Queso cheddar', 'Lechuga y tomate', 'Salsa de la casa'] },
  { id: 2, nombre: 'Ensalada fresca del día', categoria: 'entradas', precio: 19000, emoji: '🥗',
    imagen: 'img/platos/ensalada-fresca.jpg',
    descripcion: 'Mix de vegetales de temporada con vinagreta cítrica.',
    ingredientes: ['Lechuga', 'Tomate', 'Zanahoria', 'Pepino', 'Vinagreta cítrica'] },
  { id: 3, nombre: 'Pizza artesanal', categoria: 'fuertes', precio: 34000, emoji: '🍕',
    imagen: 'img/platos/pizza-artesanal.jpg',
    descripcion: 'Masa madre, tomate San Marzano y albahaca fresca.',
    ingredientes: ['Masa madre', 'Tomate San Marzano', 'Mozzarella', 'Albahaca'] },
  { id: 4, nombre: 'Alitas BBQ', categoria: 'entradas', precio: 24000, emoji: '🍗',
    imagen: 'img/platos/alitas-bbq.jpg',
    descripcion: 'Ocho alitas bañadas en salsa BBQ ahumada.',
    ingredientes: ['Alitas de pollo', 'Salsa BBQ', 'Ajo', 'Papas rústicas'] },
  { id: 5, nombre: 'Pasta carbonara', categoria: 'fuertes', precio: 31000, emoji: '🍝',
    imagen: 'img/platos/pasta-carbonara.jpg',
    descripcion: 'Spaghetti con tocineta crocante, huevo y queso parmesano.',
    ingredientes: ['Spaghetti', 'Tocineta', 'Huevo', 'Parmesano', 'Pimienta negra'] },
  { id: 6, nombre: 'Perro caliente especial', categoria: 'fuertes', precio: 18000, emoji: '🌭',
    imagen: 'img/platos/perro-caliente.jpg',
    descripcion: 'Salchicha, queso fundido, papas ripio y salsas.',
    ingredientes: ['Salchicha', 'Pan', 'Queso', 'Papa ripio', 'Salsas'] },
  { id: 7, nombre: 'Brownie con helado', categoria: 'postres', precio: 15000, emoji: '🍫',
    imagen: 'img/platos/brownie-helado.jpg',
    descripcion: 'Brownie tibio de chocolate con bola de helado de vainilla.',
    ingredientes: ['Chocolate', 'Harina', 'Huevo', 'Helado de vainilla'] },
  { id: 8, nombre: 'Torta tres leches', categoria: 'postres', precio: 14000, emoji: '🍰',
    imagen: 'img/platos/torta-tres-leches.jpg',
    descripcion: 'Porción de torta húmeda con crema y canela.',
    ingredientes: ['Leche', 'Crema de leche', 'Huevo', 'Canela'] },
  { id: 9, nombre: 'Limonada de coco', categoria: 'bebidas', precio: 9000, emoji: '🍹',
    imagen: 'img/platos/limonada-coco.jpg',
    descripcion: 'Limón natural con crema de coco, bien fría.',
    ingredientes: ['Limón', 'Crema de coco', 'Hielo'] },
  { id: 10, nombre: 'Jugo natural', categoria: 'bebidas', precio: 8000, emoji: '🥤',
    imagen: 'img/platos/jugo-natural.jpg',
    descripcion: 'Maracuyá, mora o lulo, en agua o en leche.',
    ingredientes: ['Fruta natural', 'Agua o leche', 'Azúcar'] }
];

/** @type {Insumo[]} Existencias semilla para el control de inventario en administración. */
const INVENTARIO = [
  { insumo: 'Carne de res', cantidad: 12, unidad: 'kg', minimo: 5 },
  { insumo: 'Queso mozzarella', cantidad: 3, unidad: 'kg', minimo: 4 },
  { insumo: 'Pan brioche', cantidad: 40, unidad: 'und', minimo: 20 },
  { insumo: 'Pollo (alitas)', cantidad: 8, unidad: 'kg', minimo: 6 },
  { insumo: 'Pasta spaghetti', cantidad: 2, unidad: 'kg', minimo: 3 },
  { insumo: 'Limones', cantidad: 60, unidad: 'und', minimo: 30 }
];

/** @type {Mesa[]} Distribución inicial de mesas del salón y terraza. */
const MESAS = [
  { numero: 1, capacidad: 2, estado: 'libre' },
  { numero: 2, capacidad: 2, estado: 'ocupada' },
  { numero: 3, capacidad: 4, estado: 'libre' },
  { numero: 4, capacidad: 4, estado: 'libre' },
  { numero: 5, capacidad: 4, estado: 'reservada' },
  { numero: 6, capacidad: 6, estado: 'libre' },
  { numero: 7, capacidad: 8, estado: 'libre' },
  { numero: 8, capacidad: 12, estado: 'libre' }
];
