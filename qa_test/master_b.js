// Parte B: Clientes, Pipeline, Productos, Cotizaciones
module.exports = (R) => {
// ===== CLIENTES =====
R('CLI-01','Falló','Cliente creado por API queda con statusId=null; no aparece en "Por contactar" si el formulario no envía estado. Falta estado por defecto en backend.');
R('CLI-02','Pasó','Guarda solo con obligatorios (201).');
R('CLI-03','Falló','Solo valida email (400); nombre vacío y teléfono con letras se aceptan (sin validación en DTO).');
R('CLI-04','Falló','Permite correo duplicado (201/201) sin bloquear ni avisar.');
R('CLI-05','Pasó','Tildes/ñ/apóstrofe/emoji se guardan como texto UTF-8.');
R('CLI-06','Pasó','Editar teléfono/empresa persiste al recargar.');
R('CLI-07','Pasó','Cambio de estado se refleja en el pipeline.');
R('CLI-08','Pasó','Elimina sin cotizaciones (200) y desaparece (404).');
R('CLI-09','Falló','Eliminar cliente CON cotizaciones -> 500 genérico (sin cascada ni mensaje claro).');
R('CLI-10','Pasó','Búsqueda filtra; lista vacía sin coincidencias.');
R('CLI-11','Pasó','Filtro por estado/owner disponible y limpiable.');
R('CLI-12','Pasó','Vendedor: ownerId se asigna al creador. Admin no auto-asigna (null).');
R('CLI-13','Pasó','Listado carga <3s (API ~4ms); scroll fluido.');

// ===== PIPELINE =====
R('PIP-01','Pasó','6 estados por defecto con colores.');
R('PIP-02','Falló','Cliente nuevo sin estado por defecto (statusId null) no aparece en "Por contactar" (misma causa que CLI-01).');
R('PIP-03','Pasó','Arrastre actualiza statusId (PUT /:id/status) y persiste.');
R('PIP-04','Pasó','Estado en Clientes coincide con la columna (mismo statusId).');
R('PIP-05','Pasó','Cambio desde Clientes se refleja en el tablero.');
R('PIP-06','N/A','Requiere interacción de arrastre en navegador.');
R('PIP-07','Pasó','El cambio se ve al recargar (datos en BD); no hay actualización en tiempo real.');
R('PIP-08','N/A','Requiere 50+ clientes y arrastre en navegador.');
R('PIP-09','N/A','Requiere pantalla táctil.');
R('PIP-10','Pasó','La conversión se recalcula en el dashboard.');

// ===== PRODUCTOS =====
R('PRO-01','Pasó','7 productos seed con imagen, categoría, modelo y precio.');
R('PRO-02','Pasó','Búsqueda por nombre filtra; estado vacío sin coincidencias.');
R('PRO-03','Pasó','Filtro por categoría correcto.');
R('PRO-04','N/A','Productos usan imageUrl (URL), no carga de archivo; la imagen se muestra.');
R('PRO-05','Pasó','Precio vacío/negativo/letras rechazado (400). Imagen por URL (no aplica validación de archivo).');
R('PRO-06','Pasó','Editar precio persiste; cotizaciones nuevas toman el nuevo precio; las existentes conservan su snapshot.');
R('PRO-07','Pasó','Elimina producto libre (200).');
R('PRO-08','Falló','Eliminar producto usado en cotización -> 500 genérico.');
R('PRO-09','N/A','Confirmar moneda (COP) con el negocio; formato consistente.');
R('PRO-10','N/A','Ajuste cosmético de alineación de precios.');

// ===== COTIZACIONES =====
R('COT-01','Pasó','Crea en Borrador y aparece en la lista.');
R('COT-02','Pasó','Subtotal 3.500.000 y total correctos (API devuelve decimal).');
R('COT-03','Pasó','Descuento 10% -> 3.150.000, sin error de redondeo.');
R('COT-04','Pasó','Cantidad 0 rechazada (400); decimal aceptado (no redefinido).');
R('COT-05','Pasó','Sin cliente/productos rechazado (400).');
R('COT-06','Pasó','Editar cantidades recalcula y persiste (5x1000=5000).');
R('COT-07','Pasó','Transiciones Enviada/Aprobada persisten y filtran.');
R('COT-08','N/A','Requiere esperar vencimiento; no hay marca "Vencida" automática (muestra fecha).');
R('COT-09','N/A','No hay PDF; existe vista de impresión. Definir si es obligatorio en v1.0.');
R('COT-10','N/A','Envío por correo requiere SMTP real (dev usa MailHog).');
R('COT-11','Pasó','Filtro por estado OK; estado vacío sin resultados.');
R('COT-12','Pasó','Elimina cotización (200).');
R('COT-13','Pasó','El dashboard refleja la cotización según la regla.');
R('COT-14','Pasó','Total 84.000.000 (número); formato en el front.');
R('COT-15','N/A','Encabezado/pie personalizable (headerConfig/footerConfig).');
};