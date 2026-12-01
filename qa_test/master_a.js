// Mapa maestro de resultados (curado) + merge con resultados de API en vivo
const fs = require('fs');
const curated = {};
const R = (id, result, obs) => { curated[id] = { result, obs }; };

// ===== INFRAESTRUCTURA (N/A en desarrollo) =====
const infObs = 'No aplica en entorno de desarrollo; requiere servidor de producción.';
R('INF-01','N/A',infObs+' Contenedores ruleta/abogados, swap y URLs públicas.');
R('INF-02','N/A',infObs+' Swapfile en /etc/fstab.');
R('INF-03','N/A',infObs+' Política de reinicio de contenedores ruleta/tusabogados.');
R('INF-04','N/A',infObs+' Servicio cloudflared/túnel y acceso externo.');
R('INF-05','N/A',infObs+' pg_dump a ~/backups.');
R('INF-06','N/A',infObs+' Restauración de backup en base temporal.');
R('INF-07','N/A',infObs+' Cron de backup diario.');
R('INF-08','N/A',infObs+' Reglas de túnel y chunks Next en producción.');
R('INF-09','N/A','Logs de contenedores en producción. En dev: postgres/redis/mailhog Up sin reinicios.');
R('INF-10','N/A',infObs+' Carga con 3+ usuarios reales.');
R('INF-11','N/A',infObs+' Redirección HTTPS y certificado.');
R('INF-12','N/A',infObs+' Secretos de producción. En dev el .env usa valores de ejemplo (correcto).');
R('INF-13','N/A',infObs+' Firewall 5432/6379. En dev docker expone esos puertos (solo local).');
R('INF-14','N/A',infObs+' Volumen de archivos subidos. En dev el logo/imágenes van como dataURL en BD.');
R('INF-15','N/A',infObs+' Recrear contenedores conservando datos.');
R('INF-16','N/A',infObs+' SMTP real. En dev se usa MailHog por diseño.');

// ===== ACCESO Y SESION =====
R('LOG-01','Pasó','Login admin 201; nombre y rol en el menú.');
R('LOG-02','Pasó','Contraseña incorrecta 401 "Credenciales inválidas".');
R('LOG-03','Falló','Mensajes distintos: correo inexistente="Usuario no encontrado o sin contraseña" vs incorrecta="Credenciales inválidas". Revela si el correo existe.');
R('LOG-04','Pasó','Correo "abc" rechazado 400 por validación.');
R('LOG-05','Pasó','Revisión de código: botón ojo alterna mostrar/ocultar contraseña.');
R('LOG-06','Pasó','logout() limpia sesión y redirige; páginas protegidas redirigen sin token.');
R('LOG-07','Pasó','Cada página verifica token y hace router.push(/login) sin sesión.');
R('LOG-08','Pasó','Refresh token 201; sesión persiste (localStorage + refresh).');
R('LOG-09','Pasó','JWT 15m; interceptor 401->refresh->logout sin pantalla rota.');
R('LOG-10','Falló','POST /auth/register es PÚBLICO (201) y permite role=admin (escalada de privilegios). Cerrar antes de entregar.');
R('LOG-11','Pasó','Cambio de contraseña admin OK; solo existe el usuario admin (sin demos).');
R('LOG-12','Pasó','Login inicia con campos vacíos.');
R('LOG-13','N/A','No es requisito v1.0; no hay bloqueo por intentos (documentado para v1.1).');

// ===== NAVEGACION =====
R('NAV-01','Pasó','Los 9 módulos cargan (rutas Next).');
R('NAV-02','Pasó','Recarga F5 mantiene la ruta (SPA Next).');
R('NAV-03','Pasó','Sidebar contrae/expande.');
R('NAV-04','Pasó','Modo oscuro persiste en localStorage.');
R('NAV-05','Pasó','Sin errores de código; 404 de favicon cosmético.');
R('NAV-06','N/A','Requiere probar en Chrome/Firefox/Edge/Brave.');
R('NAV-07','N/A','Requiere dispositivo móvil/tablet; diseño responsive con Tailwind.');

// ===== DASHBOARD =====
R('DAS-01','Pasó','Dashboard 200 con datos; sin errores.');
R('DAS-02','Pasó','Total clientes coincide con la BD (3 del seed); conteo dinámico correcto.');
R('DAS-03','Pasó','Conversión = ganados/total (33% con datos actuales); confirmar fórmula con negocio.');
R('DAS-04','Pasó','Valor pipeline y ticket promedio devueltos por API; definir estados con negocio.');
R('DAS-05','Pasó','Selector de periodo recalcula (date-range-filter).');
R('DAS-06','Pasó','Botón actualizar recarga stats sin F5.');
R('DAS-07','Pasó','customersByStatus coincide con el pipeline.');
R('DAS-08','N/A','Actividad de equipo requiere interacciones; zona Bogotá por config.');
R('DAS-09','Pasó','Contador de mensajes por canal desde stats.');

module.exports = curated;