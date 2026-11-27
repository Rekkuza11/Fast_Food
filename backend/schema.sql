-- =============================================================================
-- Fastfood · Esquema de Base de Datos (SQLite 3)
-- Archivo: backend/schema.sql
-- Propósito: Definir la tabla de usuarios para autenticación y control de roles
--            (cliente, cocina, admin). Se ejecuta automáticamente al iniciar
--            backend/server.js de forma idempotente (IF NOT EXISTS).
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Tabla: usuarios
-- Almacena las cuentas registradas del sistema con contraseña cifrada (bcrypt).
-- Restricciones:
--   * PRIMARY KEY AUTOINCREMENT en `id`
--   * UNIQUE NOT NULL en `correo` (evita cuentas duplicadas)
--   * CHECK en `rol` limitando valores a ('cliente', 'cocina', 'admin')
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS usuarios (
    id INTEGER PRIMARY KEY AUTOINCREMENT,                                      -- Identificador único del usuario
    nombre TEXT NOT NULL,                                                      -- Nombre completo visible en la interfaz
    correo TEXT UNIQUE NOT NULL,                                               -- Correo electrónico único (normalizado a minúsculas)
    password_hash TEXT NOT NULL,                                               -- Hash seguro generado con bcryptjs (10 rondas)
    rol TEXT NOT NULL DEFAULT 'cliente' CHECK (rol IN ('cliente', 'cocina', 'admin')), -- Perfil de permisos del usuario
    creado_en DATETIME DEFAULT CURRENT_TIMESTAMP                               -- Marca de tiempo UTC de creación del registro
);
