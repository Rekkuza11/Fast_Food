# Manual de Usuario — Sistema Web Fastfood

**Versión:** 2.0  
**Proyecto:** Fastfood — Sistema Web de Gestión Integral para Restaurantes  
**Ubicación:** Mocoa, Putumayo  
**Tecnologías:** HTML5, CSS3, Bootstrap 5.3, JavaScript, Node.js, Express y SQLite

---

## 1. Introducción

**Fastfood** es una plataforma web integral diseñada para centralizar y digitalizar las operaciones diarias de un restaurante en un solo entorno accesible desde el navegador. El sistema conecta la experiencia del comensal con el trabajo interno de cocina y administración, evitando la pérdida de información y agilizando la toma de pedidos y reservas.

### Alcance del sistema
- **Clientes:** Exploración del menú digital con fotografías reales, consulta detallada de ingredientes, armado y confirmación de pedidos (mesa, para llevar o domicilio), reserva de mesas en tiempo real, registro e inicio de sesión seguro, consulta de historial de pedidos, galería del local, información institucional y formulario de contacto.
- **Personal de Cocina:** Visualización de pedidos entrantes en tiempo real y control del flujo de preparación (`Pendiente` → `En preparación` → `Listo` → `Entregado`).
- **Administradores:** Gestión completa del menú (crear, editar y eliminar platos), control de inventario con alertas de reposición, monitoreo de pedidos, administración de mesas y reservas, acceso a cocina y panel de reportes e indicadores clave (KPIs).

---

## 2. Requisitos Técnicos e Instalación

### Requisitos previos
- **Node.js** (versión 18 o superior) y **npm**.
- Un navegador web moderno (Google Chrome, Microsoft Edge, Mozilla Firefox o Safari).
- Opcional: **Visual Studio Code** con la extensión **Live Server** (o Python 3 para servir archivos estáticos).

### Paso 1: Instalar dependencias e iniciar el backend (SQLite + Express)
El backend gestiona el registro de usuarios, el encriptado de contraseñas (`bcryptjs`) y el inicio de sesión contra la base de datos SQLite (`backend/fastfood.db`).

Abre una terminal en la raíz del proyecto (`Fast_Food/`) y ejecuta:

```bash
cd backend
npm install
npm start
```

Cuando el servidor inicie correctamente verás un mensaje similar a:

```text
Conectado a la base de datos SQLite: .../backend/fastfood.db
Tabla usuarios verificada y usuarios de prueba cargados.
Servidor Fastfood escuchando en http://localhost:3000
```

> **Comprobación rápida:** Abre `http://localhost:3000/api/health` en tu navegador. Debe responder `{"status":"ok"}`.

### Paso 2: Abrir el frontend
Manteniendo la terminal del backend en ejecución, abre el frontend mediante un servidor local:

- **Opción A (VS Code + Live Server):** Abre la carpeta del proyecto en VS Code, haz clic derecho sobre `sitio-web-empresa/index.html` y selecciona **Open with Live Server**.
- **Opción B (Python 3):** En otra terminal desde la raíz del proyecto ejecuta:
  ```bash
  cd sitio-web-empresa
  python -m http.server 8080
  ```
  Luego abre en tu navegador: `http://localhost:8080/index.html`.

---

## 3. Credenciales de Prueba

Al arrancar por primera vez, el servidor crea automáticamente en SQLite los siguientes 3 usuarios de prueba:

| Rol | Nombre | Correo electrónico | Contraseña | Redirección al ingresar |
|---|---|---|---|---|
| **Administrador** | Administrador | `admin@fastfood.com` | `Admin123*` | `admin.html` |
| **Cocina** | Equipo de Cocina | `cocina@fastfood.com` | `Cocina123*` | `cocina.html` |
| **Cliente** | Cliente Demo | `cliente@fastfood.com` | `Cliente123*` | `cuenta.html` (panel de perfil) |

> **Nota de seguridad:** Todas las contraseñas se almacenan encriptadas mediante `bcryptjs` en `backend/fastfood.db`. La sesión activa se guarda en `sessionStorage` bajo la clave `usuarioActivo` y se elimina al cerrar sesión o cerrar la pestaña del navegador.

---

## 4. Mapa de Módulos del Sistema

| Archivo HTML | Módulo / Función | Roles con acceso |
|---|---|---|
| `index.html` | **Inicio:** Banner principal, menú destacado, formulario de reserva rápida y vista previa de la galería. | Público (todos) |
| `menu.html` | **Menú digital:** Catálogo completo con fotografías reales, buscador por texto y filtros por categoría (`Todas`, `Entradas`, `Fuertes`, `Postres`, `Bebidas`). | Público (todos) |
| `detalle-plato.html` | **Detalle del plato:** Fotografía ampliada, descripción, lista de ingredientes, precio y selector de cantidad para agregar al pedido. | Público (todos) |
| `carrito.html` | **Tu pedido (Carrito):** Ajuste de cantidades, selección del tipo de pedido, notas para cocina y envío del pedido. | Público (todos) |
| `reserva.html` | **Reservas:** Formulario de reserva y tablero de disponibilidad de las 8 mesas en tiempo real. | Público (todos) |
| `cuenta.html` | **Mi cuenta:** Inicio de sesión, registro de nuevos clientes, datos del perfil, accesos según rol e historial de pedidos. | Público (acceso) / Autenticado (perfil) |
| `galeria.html` | **Galería:** Recorrido fotográfico por las 8 áreas y ambientes del restaurante. | Público (todos) |
| `nosotros.html` | **Nosotros:** Historia de Fastfood, misión, visión y servicios ofrecidos. | Público (todos) |
| `contacto.html` | **Contacto:** Datos de ubicación y horarios, mapa interactivo de Mocoa y formulario de mensajes. | Público (todos) |
| `cocina.html` | **Panel de Cocina:** Tablero Kanban de pedidos en tiempo real con actualización automática cada 5 segundos. | Solo `cocina` y `admin` |
| `admin.html` | **Panel Administrativo:** KPIs, gestión de menú, inventario, pedidos, mesas, reservas y reportes. | Solo `admin` |

---

## 5. Guía Paso a Paso para Clientes

### 5.1 Registro e inicio de sesión (`cuenta.html`)
1. En la barra de navegación superior, haz clic en **Mi cuenta**.
2. **Para crear una cuenta nueva:**
   - Selecciona la pestaña **Registrarme**.
   - Completa **Nombre completo**, **Correo electrónico**, **Teléfono (opcional)** y **Contraseña (mín. 4 caracteres)**.
   - Haz clic en **Crear cuenta**. El sistema registrará el usuario en SQLite con rol `cliente`, mostrará una notificación de confirmación y te llevará automáticamente a la pestaña **Iniciar sesión**.
3. **Para iniciar sesión:**
   - En la pestaña **Iniciar sesión**, ingresa tu **Correo electrónico** y **Contraseña**.
   - Haz clic en **Entrar**.
   - Si las credenciales son válidas, accederás a tu perfil (**Hola, [Nombre]**) donde podrás consultar tu **Historial de pedidos**.
4. **Para cerrar sesión:** Haz clic en el botón **Cerrar sesión** dentro de tu tarjeta de perfil o en la barra de navegación superior.

### 5.2 Exploración del menú y detalle de platos (`menu.html`, `detalle-plato.html`)
1. Haz clic en **Menú** en la barra superior (o en **Ver menú digital** desde la portada).
2. Utiliza el campo **Buscar plato…** para filtrar por nombre en tiempo real, o selecciona una categoría en los botones **Todas**, **Entradas**, **Fuertes**, **Postres** y **Bebidas**.
3. Para añadir un plato directamente, haz clic en el botón **Agregar** de su tarjeta; verás un aviso emergente y aumentará el contador del ícono **🛒**.
4. Para revisar los ingredientes antes de pedir, haz clic en **Ver** en cualquier plato:
   - Se abrirá `detalle-plato.html` con la fotografía ampliada, categoría, descripción, lista de **Ingredientes** y precio.
   - Ajusta la cantidad deseada (entre `1` y `20`) y presiona **Agregar al pedido**.

### 5.3 Uso del carrito y confirmación de pedido (`carrito.html`)
1. Haz clic en el ícono **🛒** de la barra de navegación.
2. Revisa cada producto agregado: puedes usar los botones **−** y **+** para cambiar la cantidad o el botón **🗑️** para eliminarlo.
3. En la tarjeta **Resumen** (columna derecha):
   - Verifica el **Subtotal** en pesos colombianos (COP).
   - Selecciona el **Tipo de pedido**: `En el restaurante (mesa)`, `Para llevar` o `Domicilio`.
   - Opcionalmente escribe indicaciones especiales en **Notas para cocina** (por ejemplo: *"Sin cebolla, término medio"*).
4. Haz clic en **Confirmar pedido**. Recibirás el número de confirmación del pedido (ej. *Pedido #1004 enviado a cocina*). Si iniciaste sesión, el pedido aparecerá inmediatamente en tu historial en `cuenta.html` y en el tablero de `cocina.html`.

### 5.4 Creación de una reserva (`reserva.html`)
1. Ingresa a **Reservas** desde el menú superior (o usa el bloque **Reserva tu mesa en segundos** en `index.html`, que precarga automáticamente tus datos en `reserva.html`).
2. Consulta el panel **Disponibilidad de mesas** a la derecha:
   - **Verde:** Mesa libre.
   - **Amarillo:** Mesa reservada.
   - **Rojo:** Mesa ocupada.
3. Completa el formulario **Datos de la reserva**:
   - **Fecha** (a partir del día actual) y **Hora** (entre `11:00` y `21:30`).
   - **Número de personas** (`1` a `12`).
   - **Teléfono**, **Nombre completo** y **Observaciones (opcional)**.
4. Haz clic en **Confirmar reserva**. El sistema asignará automáticamente la mesa libre más adecuada para el número de personas, cambiará su estado a `reservada` y mostrará el número de mesa asignado.

### 5.5 Consulta de galería, historia y contacto (`galeria.html`, `nosotros.html`, `contacto.html`)
- **Galería (`galeria.html`):** Permite recorrer visualmente las instalaciones del restaurante: *Fachada*, *Barra*, *Terraza*, *Eventos*, *Zona de postres*, *Salón principal*, *Cocina abierta* y *Noche en vivo*.
- **Nosotros (`nosotros.html`):** Presenta la historia de Fastfood en Mocoa, Putumayo, su **Misión**, **Visión** y el detalle de servicios (*Domicilios*, *Reservas* y *Eventos privados*).
- **Contacto (`contacto.html`):** Muestra dirección, correo (`contacto@fastfood.com`), teléfono (`300 000 0000`), horario (`Lun–Dom · 11am–10pm`), un mapa embebido de Google Maps y el formulario **Envíanos un mensaje** (elige el asunto *Consulta*, *Reclamo* o *Eventos privados* y haz clic en **Enviar mensaje**).

---

## 6. Guía para Personal Interno

> **Control de acceso:** Si un usuario sin sesión activa o sin los permisos requeridos intenta ingresar directamente a `cocina.html` o `admin.html`, el sistema bloquea la vista y lo redirige automáticamente a `cuenta.html`.

### 6.1 Panel de Cocina (`cocina.html`)
**Acceso permitido:** Roles `cocina` y `admin`.

1. Inicia sesión en `cuenta.html` con las credenciales de cocina (`cocina@fastfood.com` / `Cocina123*`). Serás redirigido automáticamente a `cocina.html`.
2. El tablero organiza los pedidos activos en tres columnas:
   - **🔴 Pendientes:** Pedidos recién confirmados por clientes.
   - **🟠 En preparación:** Pedidos que cocina está preparando actualmente.
   - **🟢 Listos para entregar:** Pedidos terminados listos para meseros, domicilio o entrega en barra.
3. Cada tarjeta muestra el número de pedido, la hora, el tipo (`En el restaurante`, `Para llevar`, `Domicilio`), la lista de platos con cantidades y las notas especiales de cocina (`📝`).
4. Para avanzar el estado de un pedido, haz clic en el botón inferior de su tarjeta:
   - En *Pendientes*: **Iniciar preparación** → mueve el pedido a *En preparación*.
   - En *En preparación*: **Marcar listo** → mueve el pedido a *Listos para entregar*.
   - En *Listos para entregar*: **Marcar entregado** → finaliza el pedido y lo retira del tablero activo.
5. El tablero se refresca automáticamente cada **5 segundos** y también al recibir nuevos pedidos desde otra pestaña del navegador.

### 6.2 Panel de Administración (`admin.html`)
**Acceso permitido:** Exclusivamente rol `admin`.

1. Inicia sesión en `cuenta.html` con las credenciales de administrador (`admin@fastfood.com` / `Admin123*`). Serás redirigido a `admin.html`.
2. Utiliza el menú vertical izquierdo para navegar entre las **6 secciones**:
   - **📊 Resumen:** Muestra 4 indicadores en tiempo real: *Ventas de hoy*, *Pedidos activos*, *Mesas no libres* e *Insumos por reponer*.
   - **🍽️ Menú:** Permite administrar el catálogo de platos:
     - Haz clic en **+ Nuevo plato** para abrir el formulario modal (Nombre, Categoría, Precio en COP, Emoji, Ruta de imagen relativa, Descripción e Ingredientes separados por coma) y presiona **Guardar**.
     - Usa **Editar** para modificar cualquier plato existente o **Eliminar** para retirarlo del menú.
   - **📦 Inventario:** Muestra existencias actuales frente al stock mínimo. Usa los botones **−** y **+** para ajustar cantidades; los insumos por debajo del mínimo muestran automáticamente la alerta roja **Reponer** (y verde **OK** cuando están abastecidos).
   - **🧾 Pedidos:** Lista histórica de todos los pedidos ordenados del más reciente al más antiguo, con cliente, detalle, total y etiqueta de estado.
   - **🪑 Mesas:** Permite cambiar manualmente el estado de cada una de las 8 mesas (`libre`, `reservada`, `ocupada`) mediante su selector desplegable y consultar la tabla inferior de **Reservas** registradas.
   - **📈 Reportes:** Presenta gráficas de barras con **Ventas por día**, **Productos más vendidos** (Top 5) y porcentaje de **Ocupación de mesas**.
3. Como administrador, también cuentas con acceso directo al enlace **Cocina** en la barra superior y puedes cerrar sesión en cualquier momento con el botón **Cerrar sesión**.

---

## 7. Solución de Problemas Frecuentes

| Problema | Causa probable | Solución |
|---|---|---|
| **Mensaje: *"No se pudo conectar con el servidor de autenticación (http://localhost:3000)"*** | El backend Node.js no está en ejecución o se cerró la terminal. | Abre una terminal, entra a `backend/` y ejecuta `npm start`. Verifica que `http://localhost:3000/api/health` devuelva `{"status":"ok"}`. |
| **Error `401`: *"Correo o contraseña incorrectos."*** | Contraseña escrita con mayúsculas/minúsculas incorrectas o usuario no registrado. | Verifica las credenciales de la Sección 3 (recuerda que las contraseñas distinguen mayúsculas y símbolos como `*`). Si eres un cliente nuevo, regístrate primero en la pestaña **Registrarme**. |
| **Error `409`: *"Ese correo electrónico ya está registrado."*** | Intentaste registrar un correo que ya existe en `fastfood.db`. | Inicia sesión con ese correo en la pestaña **Iniciar sesión** o utiliza un correo diferente. |
| **Error `EADDRINUSE` al iniciar el backend (`puerto 3000 ocupado`)** | Otra aplicación o instancia previa de `server.js` ya está usando el puerto `3000`. | Cierra la terminal donde ya está corriendo el backend, o libera el proceso que ocupa el puerto `3000` antes de volver a ejecutar `npm start`. |
| **Al entrar a `admin.html` o `cocina.html` me redirige a `cuenta.html`** | No has iniciado sesión o tu usuario no tiene el rol autorizado para esa vista. | Inicia sesión en `cuenta.html` con un usuario `admin` (para ambos paneles) o `cocina` (solo para `cocina.html`). Ten en cuenta que `sessionStorage` se limpia si cierras la pestaña. |
| **Las imágenes o estilos no cargan al abrir el archivo directamente** | Se abrió el HTML desde una ruta incorrecta o faltan archivos en `sitio-web-empresa/img/`. | Abre el proyecto desde un servidor local (Live Server o `python -m http.server 8080`) apuntando a la carpeta `sitio-web-empresa/`. |

---

## 8. Capturas de Pantalla del Sistema

Las siguientes capturas fueron tomadas directamente sobre la interfaz real del sistema en funcionamiento:

### Portada (`index.html`)
![Captura Inicio](docs/capturas/inicio.png)

### Menú Digital (`menu.html`)
![Captura Menú](docs/capturas/menu.png)

### Detalle del Plato (`detalle-plato.html`)
![Captura Detalle del Plato](docs/capturas/detalle-plato.png)

### Carrito de Pedidos (`carrito.html`)
![Captura Carrito](docs/capturas/carrito.png)

### Reservas y Disponibilidad de Mesas (`reserva.html`)
![Captura Reservas](docs/capturas/reserva.png)

### Galería del Restaurante (`galeria.html`)
![Captura Galería](docs/capturas/galeria.png)

### Acceso y Registro (`cuenta.html`)
![Captura Inicio de Sesión](docs/capturas/cuenta-login.png)

### Perfil de Cliente e Historial (`cuenta.html`)
![Captura Perfil Cliente](docs/capturas/cuenta-perfil.png)

### Panel de Cocina (`cocina.html`)
![Captura Panel de Cocina](docs/capturas/cocina.png)

### Panel Administrativo (`admin.html`)
![Captura Panel Administrativo](docs/capturas/admin.png)
