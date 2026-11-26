# Fast_Food

**Fastfood – Sistema Web de Gestión Integral para Restaurantes.**

El proyecto centraliza en una única plataforma web todos los procesos operativos de un restaurante: la exhibición del menú digital con fotografías reales, la toma de pedidos, la gestión de mesas y reservas, la comunicación con cocina, el control de inventario, los reportes administrativos y la autenticación real con roles mediante **Node.js + Express + SQLite**.

## Objetivo general
Desarrollar una plataforma web que centralice y digitalice los procesos operativos de un restaurante —menú, pedidos, reservas, cocina, inventario y administración— para optimizar la eficiencia interna y mejorar la experiencia de los clientes.

## Estructura del proyecto
- `backend/` — API REST en Node.js + Express con base de datos SQLite (`fastfood.db`) y contraseñas encriptadas con `bcryptjs`.
- `sitio-web-empresa/` — Frontend en HTML5, CSS3, Bootstrap 5.3 y JavaScript, con imágenes reales organizadas en `img/platos/`, `img/galeria/` e `img/banner/`.
- `docs/capturas/` — Capturas de pantalla reales de los módulos del sistema.
- [`MANUAL_USUARIO.md`](MANUAL_USUARIO.md) — Manual de Usuario completo paso a paso.

## Usuarios y credenciales de prueba
Al iniciar el backend por primera vez se crean automáticamente los siguientes usuarios en `backend/fastfood.db`:

| Rol | Correo electrónico | Contraseña | Acceso principal |
|---|---|---|---|
| Cliente | `cliente@fastfood.com` | `Cliente123*` | Consulta el menú, hace pedidos y reservas, revisa su historial en `cuenta.html`. |
| Cocina | `cocina@fastfood.com` | `Cocina123*` | Ve los pedidos entrantes y actualiza su estado en `cocina.html`. |
| Administrador | `admin@fastfood.com` | `Admin123*` | Gestiona menú, inventario, mesas, pedidos, cocina y reportes en `admin.html`. |

## Inicio rápido

### 1. Levantar el backend (obligatorio para iniciar sesión y registrarse)
```bash
cd backend
npm install
npm start
```
El servidor quedará activo en `http://localhost:3000` (puedes verificar su estado en `http://localhost:3000/api/health`) y creará automáticamente el archivo `backend/fastfood.db`.

### 2. Abrir el frontend
Abre `sitio-web-empresa/index.html` usando **Live Server** en VS Code o cualquier servidor local, por ejemplo:
```bash
cd sitio-web-empresa
python -m http.server 8080
```
Luego ingresa en tu navegador a `http://localhost:8080/index.html`.

## Documentación adicional
- Consulta el [Manual de Usuario (`MANUAL_USUARIO.md`)](MANUAL_USUARIO.md) para la guía paso a paso de clientes, cocina y administración.
- Ver más detalles técnicos del frontend en [`sitio-web-empresa/README.md`](sitio-web-empresa/README.md).
