# 📘 Manual de Usuario — Royal CRM 2026

**Versión:** 1.0.0.3  
**Sistema:** Gestión de relaciones con clientes (CRM) para PyMEs  
**Canales:** Email (SMTP/Resend) y WhatsApp Business

---

## Tabla de contenido

1. [Introducción](#1-introducción)
2. [Requisitos y acceso](#2-requisitos-y-acceso)
3. [Roles y permisos](#3-roles-y-permisos)
4. [Dashboard](#4-dashboard)
5. [Clientes](#5-clientes)
6. [Etiquetas](#6-etiquetas)
7. [Segmentos (listas dinámicas)](#7-segmentos-listas-dinámicas)
8. [Pipeline](#8-pipeline)
9. [Productos](#9-productos)
10. [Cotizaciones](#10-cotizaciones)
11. [Plantillas de correo](#11-plantillas-de-correo)
12. [Campañas de email masivo](#12-campañas-de-email-masivo)
13. [Mensajes 1:1 (WhatsApp/Email)](#13-mensajes-11-whatsappemail)
14. [Contactar desde Clientes (con plantilla y adjuntos)](#14-contactar-desde-clientes)
15. [Tracking y consentimiento](#15-tracking-y-consentimiento)
16. [Usuarios](#16-usuarios)
17. [Importar CSV](#17-importar-csv)
18. [Configuración](#18-configuración)
19. [Auditoría](#19-auditoría)
20. [Preguntas frecuentes](#20-preguntas-frecuentes)

---

## 1. Introducción

Royal CRM 2026 es un sistema para gestionar clientes, oportunidades de venta y comunicación (email y WhatsApp) en un solo lugar. Incluye un embudo de ventas (Pipeline), cotizaciones, y un módulo de marketing con plantillas, segmentos y campañas masivas con seguimiento de aperturas y clics.

**Autor:** Royal X / Área de Ingeniería.

---

## 2. Requisitos y acceso

- **Navegador:** Chrome, Edge o Firefox actualizado.
- **URL de acceso:** `http://localhost:3000` (desarrollo) o la URL de producción.
- **Credenciales iniciales (desarrollo):**
  - Email: `admin@royalcrm.com`
  - Contraseña: `admin123`
- **Inicio de sesión social:** si el administrador configuró Google/Microsoft, aparecen botones para entrar con esas cuentas.

> Cambia la contraseña por defecto después del primer ingreso.

---

## 3. Roles y permisos

| Rol | Alcance |
|---|---|
| **Administrador** | Acceso total: usuarios, productos, configuración, campañas, etiquetas, segmentos, plantillas, importación. |
| **Gerente (manager)** | Ve y gestiona clientes y pipeline de todos. |
| **Vendedor** | Solo sus propios clientes (aislamiento por vendedor). |
| **Soporte** | Acceso de apoyo según configuración. |
| **Solo lectura (lectura)** | Consulta el dashboard sin editar. |

El menú lateral muestra solo las opciones permitidas para tu rol.
---

## 4. Dashboard

Resumen del estado del negocio con indicadores (KPIs):

| Indicador | Significado |
|---|---|
| **Total Clientes** | Número total de clientes registrados. |
| **Conversión** | % de clientes que llegaron a estado "Ganado". |
| **WhatsApp / Email** | Cantidad de mensajes enviados por cada canal. |
| **Valor del Pipeline** | Dinero en cotizaciones abiertas (Borrador/Enviada). |
| **Ticket Promedio** | Valor promedio de cotizaciones aprobadas. |
| **Tiempo Prom. Cierre** | Días promedio hasta marcar "Ganado" (N/A si no hay datos). |

Incluye gráficos por estado, por vendedor y alertas (clientes sin seguimiento, cotizaciones por vencer). El botón **Actualizar** recarga los datos sin refrescar la página.

---

## 5. Clientes

Es el listado central de contactos.

**Columnas:** Cliente, Empresa, Contacto (teléfono/email), Estado, Vendedor, Acciones.

**Crear cliente:** botón **Nuevo Cliente**. El único campo obligatorio es el nombre. Si no pones empresa, aparece *"Sin empresa"*. Los clientes nuevos entran en estado **"Por contactar"**.

**Menú de tres puntos (⋮) de cada fila:**
- **✏️ Editar:** modificar datos, empresa, estado y (admin) vendedor.
- **💬 Enviar WhatsApp:** abrir el envío por WhatsApp.
- **✉️ Enviar Email:** abrir el envío por email (con plantilla y adjuntos).
- **👤 Asignar** (solo admin): cambiar el vendedor responsable.
- **🗑️ Eliminar:** borrar el cliente.

**Detalle del cliente** (clic en la fila): muestra datos, notas editables, **etiquetas** (activar/desactivar con un clic), línea de tiempo de interacciones (notas, llamadas, visitas, recordatorios, alarmas) y mensajes.

---

## 6. Etiquetas

Menú **Etiquetas** (solo admin). Sirven para clasificar y segmentar clientes.

- **Nueva Etiqueta:** nombre + color.
- Editar o eliminar con los íconos.
- **Asignar a un cliente:** desde el **detalle del cliente**, haz clic en las etiquetas para activarlas/desactivarlas.

Las etiquetas se usan en Segmentos y Campañas para dirigir mensajes.

---

## 7. Segmentos (listas dinámicas)

Menú **Segmentos** (solo admin). Son listas que **se actualizan solas** según reglas.

**Crear segmento:** nombre + reglas (puedes combinar):
- **Estados** (ej. Por contactar, En negociación).
- **Origen** (Manual, CSV, Web).
- **Etiquetas** (VIP, etc.).

Dejar una categoría vacía = incluye todos. Cada tarjeta muestra el **número de clientes** que cumplen las reglas (botón 🔄 para recalcular).

Los segmentos se eligen como **audiencia** al crear una campaña.

---

## 8. Pipeline

Embudo de ventas tipo Kanban con 6 columnas:
**Por contactar → Contactado → En seguimiento → En negociación → Ganado / Perdido.**

- **Arrastrar y soltar** una tarjeta cambia su estado (se guarda automáticamente).
- El estado del cliente en el listado coincide con su columna del pipeline.
---

## 9. Productos

Menú **Productos** (solo admin). Catálogo de productos/servicios.

- Crear producto: nombre, modelo, categoría, precio base, imagen, características.
- Sirven para armar los **ítems de las cotizaciones**.

---

## 10. Cotizaciones

Menú **Cotizaciones**. Crea presupuestos para tus clientes.

- **Nueva cotización:** elige cliente, agrega productos (cantidad, precio, descuento), notas.
- **Estados:** Borrador, Enviada, Aprobada, Rechazada, Vencida.
- **Vista previa / Descargar PDF:** genera una versión imprimible (usar "Guardar como PDF" del navegador).
- **Enviar por correo:** envía la cotización al cliente.

> También puedes adjuntar la cotización en PDF al enviar un email desde Clientes (ver sección 14).

---

## 11. Plantillas de correo

Menú **Plantillas** (solo admin). Diseña correos reutilizables.

- **Nueva/Editar plantilla:** nombre, canal (Email/WhatsApp), asunto y contenido HTML.
- **Editor con "todos los juguetes":** negrita, cursiva, título, enlace, imagen, lista.
- **Vista previa por defecto:** ves el diseño renderizado (no el código). El botón **Ver código** cambia a HTML.
- **Variables automáticas:** `{{nombre}}`, `{{empresa}}`, `{{email}}` se rellenan con los datos del cliente.
- **★ Predeterminada:** marca una plantilla como predeterminada; el envío la toma automáticamente. Solo una por canal.

---

## 12. Campañas de email masivo

Menú **Campañas** (solo admin). Envía correos a muchos clientes a la vez.

**Crear campaña:**
1. **Nombre** y **Asunto** (con variables).
2. **Audiencia:** elige un **Segmento** o **Etiquetas** (o todos).
3. **Contenido HTML** con vista previa.
4. **Guardar borrador** o **Crear y enviar**.

- El envío usa tu servidor de correo (HostGator SMTP), respeta el consentimiento (omite a los dados de baja) y muestra **stats**: enviados / fallidos / omitidos.
- Cada correo incluye enlace de baja y tracking de apertura/clics.

---

## 13. Mensajes 1:1 (WhatsApp/Email)

Menú **Mensajes**. Conversación individual con un cliente.

- Selecciona cliente y canal (WhatsApp/Email).
- Aplica una plantilla, escribe y envía.
- Historial por cliente con estado (pendiente/enviado/entregado/leído/fallido).
- Indicador de mensajes no leídos en el menú.

---

## 14. Contactar desde Clientes

Desde **Clientes → ⋮ → Enviar Email** (o WhatsApp) sin salir del listado:

**Envío de Email:**
- **Plantilla:** elige cualquiera (la ★ es la predeterminada); se rellena con los datos del cliente.
- **Mensaje:** editor gráfico (edición directa sobre el diseño, sin ver HTML).
- **Adjuntos:**
  - **Adjuntar cotización:** selecciona una cotización del cliente y genera su **PDF real** para adjuntar.
  - **Subir archivo:** adjunta cualquier PDF/imagen desde tu equipo.
  - Lista de adjuntos con opción de quitar.
- **Enviar:** el correo llega con la plantilla + los adjuntos.

**WhatsApp:** campo de texto simple (no usa HTML ni adjuntos).
---

## 15. Tracking y consentimiento

- **Tracking de email:** al enviar un email se registra la **apertura** (pixel invisible) y los **clics** en los enlaces. Se guardan en cada mensaje.
- **Consentimiento / darse de baja:** cada correo incluye un enlace **"date de baja aquí"**. Al pulsarlo, el cliente queda marcado como dado de baja y **no** recibe más correos (se omite en campañas y envíos 1:1).
- En producción, configura `PUBLIC_API_URL` con la URL pública de la API para que los enlaces de tracking y de baja funcionen.

---

## 16. Usuarios

Menú **Usuarios** (solo admin).

- Crear usuarios con rol (admin, manager, vendedor, soporte, lectura).
- Activar/desactivar usuarios.
- No permite dejar el sistema sin administrador.

---

## 17. Importar CSV

Menú **Importar CSV** (solo admin).

- Sube un archivo CSV con clientes (columnas: nombre, email, teléfono, empresa...).
- Los clientes importados entran en estado "Por contactar".
- Historial de importaciones con fecha, usuario y resultados (filas válidas / descartadas).

---

## 18. Configuración

Menú **Configuración** (solo admin).

- Datos de la empresa (nombre, logo, zona horaria).
- Configuración de canales (WhatsApp/Email).

---

## 19. Auditoría

Registro de acciones (crear/editar/eliminar) por usuario y entidad, para trazabilidad.

---

## 20. Preguntas frecuentes

**¿Por qué un cliente aparece "Sin empresa"?**  
Se creó sin el campo empresa. Entra a **Editar** y agrégala.

**¿Por qué el envío de WhatsApp falla?**  
Faltan credenciales de Meta (WHATSAPP_PHONE_NUMBER_ID y WHATSAPP_ACCESS_TOKEN) o el cliente no tiene teléfono válido.

**¿Dónde veo los correos en desarrollo?**  
En MailHog: `http://localhost:8025`.

**¿Cómo cambio la plantilla predeterminada?**  
En **Plantillas**, pulsa la ★ de la que quieras usar por defecto.

**¿Cómo evito que un cliente reciba campañas?**  
Al marcar "darse de baja" en el enlace del correo, o desmarcándolo en su ficha (campo de consentimiento).

**¿Se pueden adjuntar archivos a los correos?**  
Sí: cotización en PDF o cualquier archivo, desde el envío en Clientes.

---

*Fin del manual — Royal CRM 2026 v1.0.0.3*
- Filtra por vendedor/estado para enfocarte.