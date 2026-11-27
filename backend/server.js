/**
 * @fileoverview Servidor HTTP y API REST de autenticación para Fastfood.
 * Sirve de forma unificada los archivos estáticos del frontend (`../sitio-web-empresa`)
 * y los endpoints de salud, registro e inicio de sesión respaldados por SQLite + bcryptjs.
 *
 * @module backend/server
 * @requires express
 * @requires sqlite3
 * @requires bcryptjs
 * @requires cors
 * @requires fs
 * @requires path
 */

const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcryptjs');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

/** @type {import('express').Express} Instancia principal de Express. */
const app = express();

/** @type {number|string} Puerto HTTP (Render inyecta `process.env.PORT`). */
const PORT = process.env.PORT || 3000;

/** @type {string} Ruta absoluta al archivo SQLite. */
const DB_PATH = path.join(__dirname, 'fastfood.db');

/** @type {string} Ruta absoluta al esquema SQL inicial. */
const SCHEMA_PATH = path.join(__dirname, 'schema.sql');

/** @type {string} Directorio raíz del frontend servido de forma estática. */
const FRONTEND_DIR = path.join(__dirname, '..', 'sitio-web-empresa');

/**
 * @typedef {Object} UsuarioPublico
 * @property {number} id - Identificador autoincremental del usuario en SQLite.
 * @property {string} nombre - Nombre completo del usuario.
 * @property {string} correo - Correo electrónico normalizado en minúsculas.
 * @property {'cliente'|'cocina'|'admin'} rol - Rol asignado para control de acceso.
 */

// Middlewares globales: CORS, parseo JSON y servicio estático del frontend
app.use(cors());
app.use(express.json());
app.use(express.static(FRONTEND_DIR));

/**
 * Conexión persistente a la base de datos SQLite local (`fastfood.db`).
 * Si falla la apertura del archivo, finaliza el proceso con código 1.
 */
const db = new sqlite3.Database(DB_PATH, (err) => {
  if (err) {
    console.error('Error al conectar con SQLite:', err.message);
    process.exit(1);
  }
  console.log('Conectado a la base de datos SQLite:', DB_PATH);
});

/**
 * Ejecuta el esquema `schema.sql` e inserta de forma idempotente (`INSERT OR IGNORE`)
 * los tres usuarios semilla de prueba (`admin`, `cocina` y `cliente`) con contraseñas
 * cifradas mediante `bcryptjs`.
 *
 * @returns {Promise<void>} Promesa que se resuelve cuando el esquema y los usuarios están listos.
 */
function inicializarBaseDatos() {
  return new Promise((resolve, reject) => {
    const schemaSql = fs.readFileSync(SCHEMA_PATH, 'utf8');
    db.exec(schemaSql, (err) => {
      if (err) return reject(err);

      const usuariosIniciales = [
        { nombre: 'Administrador', correo: 'admin@fastfood.com', password: 'Admin123*', rol: 'admin' },
        { nombre: 'Equipo de Cocina', correo: 'cocina@fastfood.com', password: 'Cocina123*', rol: 'cocina' },
        { nombre: 'Cliente Demo', correo: 'cliente@fastfood.com', password: 'Cliente123*', rol: 'cliente' }
      ];

      const stmt = db.prepare(
        'INSERT OR IGNORE INTO usuarios (nombre, correo, password_hash, rol) VALUES (?, ?, ?, ?)'
      );

      db.serialize(() => {
        for (const u of usuariosIniciales) {
          const hash = bcrypt.hashSync(u.password, 10);
          stmt.run(u.nombre, u.correo.toLowerCase(), hash, u.rol);
        }
        stmt.finalize((finErr) => {
          if (finErr) return reject(finErr);
          console.log('Tabla usuarios verificada y usuarios de prueba cargados.');
          resolve();
        });
      });
    });
  });
}

/**
 * Endpoint de verificación de salud (usado también por Render `healthCheckPath`).
 *
 * @route GET /api/health
 * @param {import('express').Request} req - Solicitud HTTP entrante.
 * @param {import('express').Response} res - Respuesta JSON `{ status: 'ok' }`.
 */
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

/**
 * Registra una nueva cuenta con rol `'cliente'` validando campos obligatorios,
 * formato de correo y longitud mínima de contraseña, cifrando la clave con bcrypt.
 *
 * @route POST /api/registro
 * @param {import('express').Request} req - Cuerpo esperado: `{ nombre, correo, password }`.
 * @param {import('express').Response} res - `201` con {@link UsuarioPublico}, `400` datos inválidos, `409` correo duplicado, `500` error interno.
 */
app.post('/api/registro', async (req, res) => {
  try {
    const nombre = String(req.body.nombre || '').trim();
    const correo = String(req.body.correo || '').trim().toLowerCase();
    const password = String(req.body.password || '');

    if (!nombre || !correo || !password) {
      return res.status(400).json({ error: 'Todos los campos (nombre, correo y contraseña) son obligatorios.' });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(correo)) {
      return res.status(400).json({ error: 'El formato del correo electrónico no es válido.' });
    }

    if (password.length < 4) {
      return res.status(400).json({ error: 'La contraseña debe tener al menos 4 caracteres.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    db.run(
      'INSERT INTO usuarios (nombre, correo, password_hash, rol) VALUES (?, ?, ?, ?)',
      [nombre, correo, passwordHash, 'cliente'],
      function (err) {
        if (err) {
          if (err.code === 'SQLITE_CONSTRAINT' || err.message.includes('UNIQUE')) {
            return res.status(409).json({ error: 'Ese correo electrónico ya está registrado.' });
          }
          console.error('Error en registro:', err.message);
          return res.status(500).json({ error: 'Error interno al registrar el usuario.' });
        }

        res.status(201).json({
          id: this.lastID,
          nombre,
          correo,
          rol: 'cliente'
        });
      }
    );
  } catch (error) {
    console.error('Excepción en /api/registro:', error);
    res.status(500).json({ error: 'Error interno del servidor.' });
  }
});

/**
 * Autentica a un usuario registrado comparando la contraseña recibida contra
 * el hash bcrypt almacenado en SQLite.
 *
 * @route POST /api/login
 * @param {import('express').Request} req - Cuerpo esperado: `{ correo, password }`.
 * @param {import('express').Response} res - `200` con {@link UsuarioPublico}, `400` faltan campos, `401` credenciales inválidas, `500` error interno.
 */
app.post('/api/login', (req, res) => {
  const correo = String(req.body.correo || '').trim().toLowerCase();
  const password = String(req.body.password || '');

  if (!correo || !password) {
    return res.status(400).json({ error: 'Debes ingresar correo y contraseña.' });
  }

  db.get(
    'SELECT id, nombre, correo, password_hash, rol FROM usuarios WHERE correo = ?',
    [correo],
    async (err, user) => {
      if (err) {
        console.error('Error en login:', err.message);
        return res.status(500).json({ error: 'Error interno del servidor.' });
      }

      if (!user) {
        return res.status(401).json({ error: 'Correo o contraseña incorrectos.' });
      }

      try {
        const valida = await bcrypt.compare(password, user.password_hash);
        if (!valida) {
          return res.status(401).json({ error: 'Correo o contraseña incorrectos.' });
        }

        res.json({
          id: user.id,
          nombre: user.nombre,
          correo: user.correo,
          rol: user.rol
        });
      } catch (cmpErr) {
        console.error('Error comparando contraseña:', cmpErr);
        res.status(500).json({ error: 'Error interno al validar credenciales.' });
      }
    }
  );
});

// Inicializa la base de datos antes de abrir el puerto HTTP
inicializarBaseDatos()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Servidor Fastfood escuchando en http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error('No se pudo inicializar la base de datos:', err);
    process.exit(1);
  });
