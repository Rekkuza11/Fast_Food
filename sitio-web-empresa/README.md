# Fastfood – Frontend del Sistema Web de Gestión Integral

Frontend del proyecto académico de Programación Orientada a la Web, integrado con el backend REST + SQLite ubicado en `../backend/`.

## Tecnologías
HTML5 · CSS3 · Bootstrap 5.3 · JavaScript (autenticación real vía `fetch()` contra `http://localhost:3000` + `sessionStorage` para la sesión activa + `localStorage` para catálogo editable, carrito, pedidos, mesas e inventario).

## Vistas
| Archivo | Vista |
|---|---|
| `index.html` | Inicio (hero, menú destacado, reserva rápida y vista previa de galería) |
| `menu.html` | Menú digital con fotografías reales, búsqueda y filtros por categoría |
| `detalle-plato.html` | Detalle del plato (`?id=`) con ingredientes y selector de cantidad |
| `carrito.html` | Carrito / confirmación de pedido |
| `reserva.html` | Reserva de mesas con disponibilidad en tiempo real |
| `cuenta.html` | Registro, inicio de sesión real con SQLite e historial de pedidos |
| `galeria.html` | Galería fotográfica del restaurante |
| `nosotros.html` | Historia, misión, visión y servicios |
| `contacto.html` | Contacto, mapa interactivo y formulario |
| `cocina.html` | Tablero de cocina en tiempo real (rol `cocina` o `admin`) |
| `admin.html` | Panel administrativo completo (rol `admin`) |

## Estructura
```
css/estilos.css       Colores de marca y estilos responsivos de imágenes
img/banner/           Banner principal e imagen institucional
img/galeria/          Fotografías de instalaciones y ambiente
img/platos/           Fotografías optimizadas de cada plato del menú
js/datos.js           Catálogo inicial de menú, inventario y mesas
js/script.js          Navbar/footer, autenticación real, protección de rutas, carrito, reservas, cocina y admin
```

## Usuarios de prueba (backend SQLite)
- **Cliente:** `cliente@fastfood.com` / `Cliente123*`
- **Cocina:** `cocina@fastfood.com` / `Cocina123*`
- **Admin:** `admin@fastfood.com` / `Admin123*`

> Asegúrate de iniciar el backend (`cd ../backend && npm start`) antes de iniciar sesión o registrar cuentas nuevas.
