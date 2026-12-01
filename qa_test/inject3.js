const fs = require('fs');
const src = process.argv[2];
let xml = fs.readFileSync(src,'utf8');
const defects = [
 ['DEF-01','2026-11-27','LOG-03','Acceso y sesión','Media','Login revela si el correo existe (mensajes distintos para correo inexistente vs contraseña incorrecta).','Ingresar correo inexistente y luego contraseña incorrecta; comparar mensajes.','Abierto','QA','Unificar mensaje genérico en auth.service.login'],
 ['DEF-02','2026-11-27','LOG-10','Acceso y sesión','Crítica','POST /auth/register es público y permite role=admin (escalada de privilegios).','curl -X POST /api/auth/register con role=admin.','Abierto','QA','Proteger/deshabilitar register; forzar role=vendedor'],
 ['DEF-03','2026-11-27','CLI-01 / PIP-02 / IMP-09','Clientes/Pipeline/Import','Alta','Cliente nuevo o importado sin estado por defecto (statusId null); no aparece en "Por contactar".','Crear/importar un cliente y abrir el Pipeline.','Abierto','QA','Asignar estado "Por contactar" por defecto en create e import'],
 ['DEF-04','2026-11-27','CLI-03','Clientes','Media','Validación parcial: solo valida email; nombre vacío y teléfono con letras se aceptan.','Guardar con nombre vacío y teléfono con letras.','Abierto','QA','Añadir validación en CreateCustomerDto'],
 ['DEF-05','2026-11-27','CLI-04','Clientes','Media','Permite correos duplicados sin bloquear ni avisar.','Crear dos clientes con el mismo email.','Abierto','QA','Validar email único o advertir'],
 ['DEF-06','2026-11-27','CLI-09','Clientes','Alta','Eliminar un cliente con cotizaciones devuelve 500 genérico.','Crear cotización al cliente e intentar eliminarlo.','Abierto','QA','Capturar error FK y devolver 409 con mensaje claro'],
 ['DEF-07','2026-11-27','PRO-08','Productos','Alta','Eliminar un producto usado en una cotización devuelve 500 genérico.','Cotizar un producto e intentar eliminarlo.','Abierto','QA','Capturar error FK y devolver 409 con mensaje claro'],
 ['DEF-08','2026-11-27','USR-03','Usuarios','Media','Crear usuario con correo duplicado devuelve 500 genérico.','Crear usuario con un email ya existente.','Abierto','QA','Validar duplicado y devolver 409'],
 ['DEF-09','2026-11-27','USR-07','Usuarios','Crítica','Un usuario desactivado aún puede iniciar sesión (login no valida active).','Desactivar un usuario e intentar iniciar sesión.','Abierto','QA','Validar user.active en auth.service.login'],
 ['DEF-10','2026-11-27','USR-09','Usuarios','Alta','Permite desactivar o quitar el rol al único administrador.','Desactivar al admin desde /users.','Abierto','QA','Bloquear si es el último administrador activo'],
 ['DEF-11','2026-11-27','IMP-04','Importar CSV','Media','No detecta duplicados en la importación (mismo email se crea repetido).','Importar CSV con correos repetidos.','Abierto','QA','Definir y reportar política de duplicados'],
 ['DEF-12','2026-11-27','CFG-03','Configuración','Baja','Logo sin límite de tamaño (no rechaza >2 MB).','Subir una imagen de más de 2 MB.','Abierto','QA','Añadir validación de tamaño (2 MB)'],
];
function esc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');}
const cols=['A','B','C','D','E','F','G','H','I','J','K'];
for(let i=0;i<defects.length;i++){
  const r=i+3; const d=defects[i];
  d[7]='Cerrado';      // Estado
  d[10]='2026-11-27';  // Fecha de cierre
  for(let c=0;c<cols.length;c++){
    const ref=cols[c]+r;
    const re=new RegExp('<c r="'+ref+'"[^>]*?(/>|>[\\s\\S]*?</c>)');
    const m=re.exec(xml); if(!m) continue;
    const sAttr=(/s="\d+"/.exec(m[0])||[''])[0];
    const cell='<c r="'+ref+'" '+sAttr+' t="inlineStr"><is><t xml:space="preserve">'+esc(d[c]||'')+'</t></is></c>';
    xml=xml.replace(m[0],cell);
  }
}
fs.writeFileSync(__dirname+'/sheet3_new.xml',xml,'utf8');
console.log('sheet3_new.xml ok bytes=',xml.length);