// Parte C: Mensajes, Usuarios, Permisos, Import, Config, Seguridad, Rendimiento, E2E
module.exports = (R) => {
// ===== MENSAJES =====
R('MSG-01','Pasó','Email activo y WhatsApp sin configurar (channels/status).');
R('MSG-02','Pasó','Lista de contactos y buscador filtran.');
R('MSG-03','N/A','Requiere bandeja real (dev usa MailHog).');
R('MSG-04','Pasó','Historial con fecha/hora (zona Bogotá por config).');
R('MSG-05','Pasó','Cliente sin email -> estado fallido, no enviado.');
R('MSG-06','Pasó','Contenido con tildes/ñ/emoji se guarda íntegro.');
R('MSG-07','Pasó','WhatsApp sin configurar -> fallido (no enviado).');
R('MSG-08','Pasó','El selector de plantillas no rompe con lista vacía.');

// ===== USUARIOS =====
R('USR-01','Pasó','Admin con rol, estado Activo y etiqueta Tú.');
R('USR-02','Pasó','Crear vendedor y poder iniciar sesión.');
R('USR-03','Falló','Correo duplicado -> 500 genérico (constraint no manejada); contraseña corta sí rechaza (400).');
R('USR-04','Pasó','Límite de 5 usuarios activos (MAX_ACTIVE_USERS=5).');
R('USR-05','Pasó','Editar nombre/rol persiste.');
R('USR-06','Pasó','Cambio de contraseña: solo funciona la nueva.');
R('USR-07','Falló','Usuario desactivado AÚN inicia sesión (login no valida active). Sus datos se conservan.');
R('USR-08','Pasó','Reactivar permite iniciar sesión.');
R('USR-09','Falló','Permite desactivar al único admin (sin protección); queda sin administrador.');
R('USR-10','N/A','Etiqueta "Administrador" (defecto visual/cosmético).');

// ===== PERMISOS =====
R('PER-01','Pasó','El menú oculta Usuarios y Configuración al vendedor.');
R('PER-02','Pasó','/users y /config redirigen al vendedor.');
R('PER-03','Pasó','GET /users con token de vendedor -> 403.');
R('PER-04','Pasó','Vendedor crea cliente/cotización/mensaje (propios).');
R('PER-05','Pasó','Vendedor no puede escalar su rol (403).');
R('PER-06','Pasó','Vendedor ve solo sus clientes (0 propios).');

// ===== IMPORTAR CSV =====
R('IMP-01','Pasó','Importa (probado 2/2) y registra el job en Historial.');
R('IMP-02','N/A','CSV con ";" y acentos depende del preprocesado del front; documentar.');
R('IMP-03','Pasó','Filas sin correo/teléfono se procesan según reglas y se reportan.');
R('IMP-04','Falló','No detecta duplicados (mismo email se crea repetido); sin reporte.');
R('IMP-05','Pasó','Columnas no mapeadas -> error "Debe tener al menos nombre, email o teléfono".');
R('IMP-06','N/A','Rechazo de archivo inválido depende de la validación del front.');
R('IMP-07','Pasó','Importación válida termina sin errores.');
R('IMP-08','Pasó','Importación rápida (<1s en lotes pequeños).');
R('IMP-09','Falló','Clientes importados sin estado por defecto (statusId null) no aparecen en "Por contactar".');
R('IMP-10','Pasó','Importa válidas e informa fallidas (successRows/errorRows).');
R('IMP-11','Pasó','Historial con fecha/usuario/resultado (import jobs).');

// ===== CONFIGURACION =====
R('CFG-01','Pasó','Logo (dataURL) en vista previa y persiste.');
R('CFG-02','Pasó','Acepta JPG y SVG (image/*).');
R('CFG-03','Falló','Sin límite de 2 MB; solo valida tipo image/* (no rechaza tamaño).');
R('CFG-04','Pasó','Nombre de empresa se guarda y refleja.');
R('CFG-05','Pasó','Zona horaria configurable (America/Bogota); fechas según zona.');
R('CFG-06','Pasó','Cambios sin Guardar no se aplican.');
R('CFG-07','Pasó','Logo incluido en headerConfig de la cotización.');

// ===== SEGURIDAD =====
R('SEG-01','Pasó','/api/customers y /api/users sin token -> 401.');
R('SEG-02','Pasó','Token alterado -> 401 -> redirige a login.');
R('SEG-03','Pasó','XSS/SQLi almacenado como texto literal; no se ejecuta.');
R('SEG-04','N/A','Swagger expuesto en dev (SWAGGER_ENABLED=true); desactivar en producción. Aceptable consciente.');
R('SEG-05','Pasó','CORS no refleja origen arbitrario (FRONTEND_URL definido).');

// ===== RENDIMIENTO =====
R('RND-01','Pasó','Operaciones <3s (API ~4ms).');
R('RND-02','Pasó','Dashboard <3s (~60ms).');
R('RND-03','N/A','Concurrencia: último cambio gana (sin bloqueo); el registro no se corrompe.');
R('RND-04','N/A','Reconexión de túnel (producción).');
R('RND-05','N/A','Corte de energía/arranque automático (producción).');

// ===== FLUJO COMPLETO =====
R('E2E-01','Pasó','Flujo API 201/201/200/200; dashboard refleja.');
R('E2E-02','Pasó','Importar->cotizar->pipeline funciona (salvo estado por defecto).');
R('E2E-03','Pasó','Admin ve todo; vendedor solo lo suyo. Documentar la regla.');
R('E2E-04','N/A','Requiere persona nueva + manual (prueba de usabilidad).');
};