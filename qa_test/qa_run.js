// QA runner - ejecuta casos verificables por API contra el CRM dev
// Uso: node qa_run.js
const BASE = 'http://localhost:3001/api';
const WEB = 'http://localhost:3000';
const results = {}; // id -> {result, evidence}
function rec(id, result, evidence) { results[id] = { result, evidence }; console.log(`[${result}] ${id}: ${evidence}`); }

async function j(method, path, { token, body, raw } = {}) {
  const headers = {};
  if (token) headers['Authorization'] = 'Bearer ' + token;
  let payload;
  if (raw !== undefined) { headers['Content-Type'] = 'application/json'; payload = JSON.stringify(raw); }
  else if (body !== undefined) { headers['Content-Type'] = 'application/json'; payload = JSON.stringify(body); }
  const t0 = Date.now();
  try {
    const r = await fetch(BASE + path, { method, headers, body: payload });
    const text = await r.text();
    let json; try { json = JSON.parse(text); } catch { json = text; }
    return { status: r.status, json, ms: Date.now() - t0, headers: r.headers };
  } catch (e) { return { status: 0, json: null, ms: Date.now() - t0, error: String(e) }; }
}

(async () => {
  // ---------- LOG ----------
  const loginOk = await j('POST', '/auth/login', { raw: { email: 'admin@royalcrm.com', password: 'admin123' } });
  const token = loginOk.json?.accessToken;
  rec('LOG-01', loginOk.status === 201 && token ? 'Pasó' : 'Falló', `login admin status=${loginOk.status}, role=${loginOk.json?.user?.role}`);

  const badPw = await j('POST', '/auth/login', { raw: { email: 'admin@royalcrm.com', password: 'clave Incorrecta!' } });
  rec('LOG-02', badPw.status === 401 ? 'Pasó' : 'Falló', `login contraseña incorrecta status=${badPw.status} msg="${badPw.json?.message}"`);

  const noEmail = await j('POST', '/auth/login', { raw: { email: 'noexiste@correo.com', password: 'x12345' } });
  const sameMsg = noEmail.json?.message === badPw.json?.message;
  rec('LOG-03', sameMsg ? 'Pasó' : 'Falló', `correo inexistente msg="${noEmail.json?.message}" vs contraseña incorrecta msg="${badPw.json?.message}" (deben ser iguales)`);

  const badEmail = await j('POST', '/auth/login', { raw: { email: 'abc', password: 'x12345' } });
  rec('LOG-04', badEmail.status === 400 ? 'Pasó' : 'Falló', `login email inválido "abc" status=${badEmail.status}`);

  // LOG-10 register público + escalada de rol
  const reg = await j('POST', '/auth/register', { raw: { fullName: 'QA Hack', email: `qa.hack.${Date.now()}@correo.com`, password: 'abc12345', role: 'admin' } });
  let log10 = 'Falló';
  let log10ev = `register público status=${reg.status} (esperado 401/403)`;
  if (reg.status === 201) {
    log10ev += `; creó usuario role=${reg.json?.user?.role} accessToken=${reg.json?.accessToken ? 'sí' : 'no'} (ESCALADA DE ROL)`;
    // limpiar: desactivar el usuario creado
    if (reg.json?.user?.id) { await j('DELETE', `/users/${reg.json.user.id}`, { token }); log10ev += ' [usuario QA desactivado]'; }
  }
  rec('LOG-10', log10, log10ev);

  // LOG-11: usuarios existentes (no demo) + cambio de contraseña admin
  const usersList = await j('GET', '/users', { token });
  const nonAdmin = (usersList.json || []).filter(u => u.role !== 'admin');
  // cambiar contraseña admin a fuerte y verificar
  const adminId = loginOk.json?.user?.id;
  const newPw = 'N0vaCl4veQA!2026';
  const chg = await j('PUT', `/users/${adminId}`, { token, raw: { password: newPw } });
  const loginNew = await j('POST', '/auth/login', { raw: { email: 'admin@royalcrm.com', password: newPw } });
  const loginOld = await j('POST', '/auth/login', { raw: { email: 'admin@royalcrm.com', password: 'admin123' } });
  // restaurar contraseña original
  await j('PUT', `/users/${adminId}`, { token: loginNew.json?.accessToken || token, raw: { password: 'admin123' } });
  const tok = loginNew.json?.accessToken || token;
  rec('LOG-11', (nonAdmin.length === 0 && loginNew.status === 201 && loginOld.status === 401) ? 'Pasó' : 'Falló',
    `usuarios no-admin=${nonAdmin.length}; login nueva=${loginNew.status}, login antigua=${loginOld.status} (nueva debe 201, antigua 401)`);

  // refresh token
  const rt = await j('POST', '/auth/refresh', { raw: { refreshToken: loginOk.json?.refreshToken } });
  rec('LOG-08', rt.status === 201 && rt.json?.accessToken ? 'Pasó' : 'Falló', `refresh token status=${rt.status} nuevoAccessToken=${rt.json?.accessToken?'sí':'no'} (sesión se mantiene)`);

  global.__token = tok;
  global.__j = j; global.__rec = rec; global.__results = results; global.__WEB = WEB;
  require('./qa_run2.js');
})();