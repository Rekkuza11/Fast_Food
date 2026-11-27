const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcryptjs');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const DB_PATH = path.join(__dirname, 'fastfood.db');
const SCHEMA_PATH = path.join(__dirname, 'schema.sql');
const FRONTEND_DIR = path.join(__dirname, '..', 'sitio-web-empresa');

app.use(cors());
app.use(express.json());
app.use(express.static(FRONTEND_DIR));

// Conexión a SQLite
const db = new sqlite3.Database(DB_PATH, (err) => {
  if (err) {
    console.error('Error al conectar con SQLite:', err.message);
    process.exit(1);
  }
  console.log('Conectado a la base de datos SQLite:', DB_PATH);
});

// Inicializar esquema y usuarios de prueba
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

// GET /api/health
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

// POST /api/registro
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

// POST /api/login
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
