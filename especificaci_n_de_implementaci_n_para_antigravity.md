# Especificación de Implementación: Sistema Web Fast Food

> **Instrucción para el agente (Antigravity):** Lee este documento completo, inspecciona la estructura actual del repositorio (carpeta `sitio-web-empresa/`) y ejecuta las 3 fases descritas a continuación en orden. Al finalizar cada fase, verifica que no existan errores en consola ni rutas rotas.

---

## Contexto del Proyecto

Actualmente el repositorio es un sitio web estático en HTML, CSS y JavaScript ubicado en `sitio-web-empresa/` con los siguientes archivos principales:
- Vistas: `index.html`, `menu.html`, `detalle-plato.html`, `carrito.html`, `cuenta.html`, `reserva.html`, `galeria.html`, `nosotros.html`, `contacto.html`, `cocina.html`, `admin.html`.
- Lógica y datos: `js/datos.js`, `js/script.js`.
- Estilos: `css/estilos.css`.

### Objetivos Generales
1. Implementar una **base de datos sencilla (SQLite)** con un backend mínimo en **Node.js + Express** para habilitar un **inicio de sesión y registro real** con roles (`cliente`, `cocina`, `admin`).
2. Descargar/adjuntar **imágenes reales** optimizadas y conectarlas correctamente al catálogo, portada y galería sin enlaces rotos.
3. Generar un **Manual de Usuario** completo y adaptado a la interfaz real del proyecto (`MANUAL_USUARIO.md`).

---

## Fase 1: Base de Datos SQLite e Inicio de Sesión Real

### 1.1 Crear el Backend
1. Crea una carpeta `backend/` en la raíz del proyecto (al mismo nivel que `sitio-web-empresa/`).
2. Inicializa Node.js e instala las dependencias necesarias:
   ```bash
   cd backend
   npm init -y
   npm install express sqlite3 bcryptjs cors
   ```
3. Crea el archivo `backend/schema.sql` con la definición de la tabla `usuarios`:
   ```sql
   CREATE TABLE IF NOT EXISTS usuarios (
       id INTEGER PRIMARY KEY AUTOINCREMENT,
       nombre TEXT NOT NULL,
       correo TEXT UNIQUE NOT NULL,
       password_hash TEXT NOT NULL,
       rol TEXT NOT NULL DEFAULT 'cliente' CHECK (rol IN ('cliente', 'cocina', 'admin')),
       creado_en DATETIME DEFAULT CURRENT_TIMESTAMP
   );
   ```
4. Crea `backend/server.js` con las siguientes características:
   - Conexión a `./fastfood.db` mediante `sqlite3`.
   - Creación automática de la tabla `usuarios` al arrancar.
   - Inserción inicial (`INSERT OR IGNORE`) de **3 usuarios de prueba** con contraseñas encriptadas usando `bcryptjs`:
     - **Admin:** `admin@fastfood.com` / `Admin123*` (rol: `admin`)
     - **Cocina:** `cocina@fastfood.com` / `Cocina123*` (rol: `cocina`)
     - **Cliente:** `cliente@fastfood.com` / `Cliente123*` (rol: `cliente`)
   - Endpoints REST:
     - `GET /api/health` -> Devuelve `{ status: "ok" }`.
     - `POST /api/registro` -> Recibe `{ nombre, correo, password }`, valida campos, encripta la contraseña con `bcryptjs`, guarda con rol `'cliente'` y retorna `201` (o `409` si el correo ya existe).
     - `POST /api/login` -> Recibe `{ correo, password }`, verifica hash con `bcryptjs` y retorna `{ id, nombre, correo, rol }` (o `401` si las credenciales son inválidas).
   - Servir el servidor en el puerto `3000` con `cors()` habilitado.
   - Agrega un script `"start": "node server.js"` en `backend/package.json`.

### 1.2 Conectar el Frontend al Backend Real
1. Inspecciona `sitio-web-empresa/cuenta.html` y `sitio-web-empresa/js/script.js` para identificar los formularios y funciones actuales de login/registro.
2. Reemplaza cualquier autenticación simulada o basada únicamente en `localStorage` por peticiones reales con `fetch()` a `http://localhost:3000/api/login` y `http://localhost:3000/api/registro`.
3. Al iniciar sesión correctamente:
   - Guarda el objeto de usuario (`id`, `nombre`, `correo`, `rol`) en `sessionStorage` bajo la clave `usuarioActivo`.
   - Redirige según el rol:
     - `admin` -> `admin.html`
     - `cocina` -> `cocina.html`
     - `cliente` -> `cuenta.html` (mostrando el panel del perfil y botón de cerrar sesión).
4. Agrega protección de rutas en `js/script.js`:
   - Si alguien entra a `admin.html` sin sesión o con rol distinto de `admin`, redirigir a `cuenta.html`.
   - Si alguien entra a `cocina.html` sin sesión o con rol distinto de `cocina` o `admin`, redirigir a `cuenta.html`.
5. Implementa un botón funcional de **Cerrar sesión** que limpie `sessionStorage` y redirija a `cuenta.html` o `index.html`.
6. Muestra mensajes de error claros en la interfaz (evitar `alert()` si ya existe un contenedor de notificaciones, o mostrar mensajes visuales limpios en el formulario) cuando las credenciales sean incorrectas o el backend no responda.

---

## Fase 2: Integración de Imágenes Reales

### 2.1 Estructura de Carpetas
Crea la siguiente estructura dentro de `sitio-web-empresa/`:
- `sitio-web-empresa/img/platos/`
- `sitio-web-empresa/img/galeria/`
- `sitio-web-empresa/img/banner/`

### 2.2 Obtención y Optimización de Imágenes
1. Inspecciona `sitio-web-empresa/js/datos.js` y todos los archivos `.html` (`index.html`, `menu.html`, `detalle-plato.html`, `galeria.html`, `nosotros.html`) para listar cada plato, banner y espacio de galería que requiera una imagen.
2. Descarga fotografías reales de alta calidad y libres de derechos (por ejemplo, desde Unsplash o Pexels) correspondientes a cada plato del menú (hamburguesas, pizzas, papas, bebidas, combos, etc.), al banner principal y a la galería del restaurante.
3. Guárdalas localmente en las subcarpetas de `sitio-web-empresa/img/` en formato `.jpg` o `.webp` con nombres descriptivos en minúsculas y sin espacios (ej. `hamburguesa-clasica.jpg`, `pizza-pepperoni.jpg`, `banner-principal.jpg`, `local-1.jpg`).

### 2.3 Conexión en Datos, HTML y CSS
1. Actualiza `sitio-web-empresa/js/datos.js` para que cada producto apunte a su ruta relativa local (sin `/` inicial), por ejemplo: `imagen: "img/platos/hamburguesa-clasica.jpg"`.
2. Actualiza las etiquetas `<img>` en `index.html`, `galeria.html`, `nosotros.html` y las plantillas renderizadas dinámicamente en `js/script.js` para incluir:
   - Rutas relativas válidas (`img/...`).
   - Atributo `alt` descriptivo para cada imagen.
   - Atributo `loading="lazy"` (excepto en el banner principal de `index.html`).
3. En `sitio-web-empresa/css/estilos.css`, asegúrate de que las imágenes mantengan proporciones uniformes y no se deformen aplicando `object-fit: cover` y alturas consistentes en tarjetas de menú y galería.

---

## Fase 3: Generación del Manual de Usuario

Crea el archivo `MANUAL_USUARIO.md` en la raíz del proyecto, redactado en español claro y profesional, reflejando fielmente los botones, textos y pantallas actuales del sitio. Debe incluir:

1. **Portada e Introducción:** Propósito del sistema web Fast Food y alcance.
2. **Requisitos Técnicos e Instalación:**
   - Cómo instalar dependencias e iniciar el backend (`cd backend && npm install && npm start`).
   - Cómo abrir el frontend (por ejemplo, con Live Server o servidor local).
3. **Credenciales de Prueba:** Tabla con los usuarios creados por defecto (`admin`, `cocina`, `cliente`).
4. **Mapa de Módulos del Sistema:** Tabla con cada archivo HTML, su función y qué roles tienen acceso.
5. **Guía Paso a Paso para Clientes:**
   - Registro e inicio de sesión (`cuenta.html`).
   - Exploración del menú y detalle de platos (`menu.html`, `detalle-plato.html`).
   - Uso del carrito y confirmación de pedido (`carrito.html`).
   - Creación de una reserva (`reserva.html`).
   - Consulta de galería, historia y contacto (`galeria.html`, `nosotros.html`, `contacto.html`).
6. **Guía para Personal Interno:**
   - Uso del Panel de Cocina (`cocina.html`).
   - Uso del Panel de Administración (`admin.html`).
7. **Solución de Problemas Frecuentes:** Errores de conexión con el servidor local, credenciales inválidas, puertos ocupados.
8. **Sección de Capturas de Pantalla:** Incluir bloques marcados (ej. `![Captura Inicio](docs/capturas/inicio.png)`) o, si el entorno permite navegador headless, tomar las capturas reales y guardarlas en `docs/capturas/`.

---

## Criterios de Aceptación y Verificación Final

Antes de dar la tarea por terminada, ejecuta las siguientes comprobaciones:
- [ ] El servidor `backend/server.js` inicia sin errores en `http://localhost:3000` y crea el archivo `fastfood.db`.
- [ ] Las peticiones a `POST /api/registro` y `POST /api/login` funcionan correctamente (probadas con `curl` o script de prueba) y rechazan contraseñas incorrectas con código `401`.
- [ ] El inicio de sesión desde `cuenta.html` redirige correctamente según el rol (`admin`, `cocina`, `cliente`) y bloquea el acceso directo no autorizado a `admin.html` y `cocina.html`.
- [ ] Todas las imágenes referenciadas en `js/datos.js` y archivos `.html` existen físicamente en `sitio-web-empresa/img/` y cargan sin errores 404.
- [ ] El archivo `MANUAL_USUARIO.md` está completo, bien formateado y coincide con la implementación real.
- [ ] Actualizar el `README.md` principal agregando las instrucciones rápidas para levantar el backend.