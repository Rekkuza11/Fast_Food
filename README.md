# Fast_Food

**Fastfood – Sistema Web de Gestión Integral para Restaurantes.**

El proyecto centraliza en una única plataforma web todos los procesos operativos de un restaurante: exhibición del menú digital con fotografías reales, toma de pedidos, gestión de mesas y reservas, comunicación con cocina, control de inventario, reportes administrativos y autenticación real con roles mediante **Node.js + Express + SQLite**.

## Objetivo general
Desarrollar una plataforma web que centralice y digitalice los procesos operativos de un restaurante —menú, pedidos, reservas, cocina, inventario y administración— para optimizar la eficiencia interna y mejorar la experiencia de los clientes.

## Funcionalidades principales y requisitos ABP
- **Despliegue unificado (Express + Frontend estático):** `backend/server.js` sirve directamente `sitio-web-empresa/` junto con la API REST (`/api/health`, `/api/registro`, `/api/login`), con detección automática de `API_URL` y configuración lista para **Render.com** en [`render.yaml`](render.yaml).
- **Consumo de API externa (Open-Meteo):** Widget en tiempo real del clima de **Mocoa, Putumayo** en `index.html` y `reserva.html` con recomendación dinámica entre terraza al aire libre y salón interior climatizado.
- **Carrusel Bootstrap 5:** Exhibición interactiva de platos estrella y experiencias en `index.html`.
- **Galería interactiva con filtros y modal Lightbox:** Filtrado por categorías (`Todas`, `Espacios`, `Gastronomía`, `Eventos`) y visor modal con navegación anterior/siguiente y soporte de teclado en `galeria.html`.
- **Acordeón FAQ (Bootstrap 5):** Sección de preguntas frecuentes en `contacto.html`.
- **Preferencias en `localStorage` y modo claro/oscuro:** Selector persistente de tema (`🌙 Oscuro / ☀️ Claro`) en la barra de navegación global, además de persistencia de filtros activos en menú y galería.
- **Diseño CSS3 y animaciones:** Variables CSS por tema, transiciones suaves, `@keyframes` de entrada y pulso, y respeto a `prefers-reduced-motion`.
- **Código fuente documentado:** JSDoc en `backend/server.js`, `sitio-web-empresa/js/datos.js` y `sitio-web-empresa/js/script.js`; comentarios estructurados en `backend/schema.sql` y `sitio-web-empresa/css/estilos.css`.

## Estructura del proyecto
- `backend/` — API REST en Node.js + Express con base de datos SQLite (`fastfood.db`), esquema documentado (`schema.sql`) y contraseñas encriptadas con `bcryptjs`.
- `sitio-web-empresa/` — Frontend en HTML5, CSS3, Bootstrap 5.3 y JavaScript, con 11 vistas e imágenes reales organizadas en `img/platos/`, `img/galeria/` e `img/banner/`.
- `render.yaml` — Manifiesto de despliegue automático en producción para Render.com.
- `docs/capturas/` — Capturas de pantalla reales de los módulos del sistema.
- [`MANUAL_USUARIO.md`](MANUAL_USUARIO.md) — Manual de Usuario completo paso a paso.

## Usuarios y credenciales de prueba
Al iniciar el backend por primera vez se crean automáticamente los siguientes usuarios en `backend/fastfood.db`:

| Rol | Correo electrónico | Contraseña | Acceso principal |
|---|---|---|---|
| Cliente | `cliente@fastfood.com` | `Cliente123*` | Consulta el menú, hace pedidos y reservas, revisa su historial en `cuenta.html`. |
| Cocina | `cocina@fastfood.com` | `Cocina123*` | Ve los pedidos entrantes y actualiza su estado en `cocina.html`. |
| Administrador | `admin@fastfood.com` | `Admin123*` | Gestiona menú, inventario, mesas, pedidos, cocina y reportes en `admin.html`. |

## Inicio rápido (modo unificado)

```bash
cd backend
npm install
npm start
```

El servidor quedará activo en `http://localhost:3000`:
- **Frontend completo:** `http://localhost:3000/`
- **Estado de la API:** `http://localhost:3000/api/health`

> También sigue siendo compatible con **Live Server** o `python -m http.server 8080` en `sitio-web-empresa/`, ya que `API_URL` detecta automáticamente el entorno local.

## Despliegue en producción (Render.com)
1. Conecta el repositorio en [Render.com](https://render.com) usando **New + → Blueprint** (detecta automáticamente `render.yaml`) o creando un **Web Service** con:
   - **Root Directory:** `backend`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Health Check Path:** `/api/health`
2. Al desplegarse, tanto el sitio web como la API REST se sirven bajo el mismo origen HTTPS sin problemas de CORS.

## Documentación adicional
- Consulta el [Manual de Usuario (`MANUAL_USUARIO.md`)](MANUAL_USUARIO.md) para la guía paso a paso de clientes, cocina y administración.
- Ver más detalles técnicos del frontend en [`sitio-web-empresa/README.md`](sitio-web-empresa/README.md).
