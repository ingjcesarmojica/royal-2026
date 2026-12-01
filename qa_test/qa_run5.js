// QA parte 5: usuarios, import, config
const j = global.__j, rec = global.__rec, results = global.__results;
const token = global.__token;

(async () => {
  const uCreate = await j('POST', '/users', { token, raw: { fullName: 'Vendedor QA', email: `vend.qa.${Date.now()}@correo.com`, password: 'secreto123', role: 'vendedor' } });
  rec('USR-01', uCreate.status===201 ? 'Pasó' : 'Falló', `crear usuario status=${uCreate.status} role=${uCreate.json?.role}`);
  const uDup = await j('POST', '/users', { token, raw: { fullName: 'Dup', email: 'admin@royalcrm.com', password: 'secreto123' } });
  rec('USR-03', (uDup.status===400||uDup.status===409) ? 'Pasó' : 'Falló', `correo duplicado status=${uDup.status}`);
  const uShort = await j('POST', '/users', { token, raw: { fullName: 'Short', email: `s.${Date.now()}@c.com`, password: '123' } });
  rec('USR-03b', uShort.status===400 ? 'Pasó' : 'Falló', `contraseña corta status=${uShort.status}`);
  const uPw = 'nuevaClave QA99';
  await j('PUT', `/users/${uCreate.json.id}`, { token, raw: { password: uPw } });
  const loginUnew = await j('POST', '/auth/login', { raw: { email: uCreate.json.email, password: uPw } });
  rec('USR-06', loginUnew.status===201 ? 'Pasó' : 'Falló', `login nueva contraseña status=${loginUnew.status}`);
  const uEdit = await j('PUT', `/users/${uCreate.json.id}`, { token, raw: { fullName: 'Vendedor QA Editado' } });
  rec('USR-05', uEdit.status===200 && uEdit.json?.fullName==='Vendedor QA Editado' ? 'Pasó' : 'Falló', `editar nombre -> ${uEdit.json?.fullName}`);
  const uDeact = await j('DELETE', `/users/${uCreate.json.id}`, { token });
  const loginDeact = await j('POST', '/auth/login', { raw: { email: uCreate.json.email, password: uPw } });
  rec('USR-07', uDeact.status===200 && loginDeact.status===401 ? 'Pasó' : 'Falló', `desactivar=${uDeact.status}, login=${loginDeact.status}`);
  const uReact = await j('PUT', `/users/${uCreate.json.id}`, { token, raw: { active: true } });
  const loginReact = await j('POST', '/auth/login', { raw: { email: uCreate.json.email, password: uPw } });
  rec('USR-08', uReact.status===200 && loginReact.status===201 ? 'Pasó' : 'Falló', `reactivar=${uReact.status}, login=${loginReact.status}`);
  const usersNow = await j('GET', '/users', { token });
  const activeCount = (usersNow.json||[]).filter(u=>u.active).length;
  rec('USR-04', activeCount<=5 ? 'Pasó' : 'Falló', `usuarios activos=${activeCount}/5`);
  await j('PUT', `/users/${uCreate.json.id}`, { token, raw: { active: false } });

  const imp = await j('POST', '/import/csv', { token, raw: { fileName: 'qa.csv', data: [ { nombre: 'Import QA 1', correo: 'imp1@correo.com', telefono: '3001111111' }, { nombre: 'Import QA 2', correo: 'imp2@correo.com', telefono: '3002222222' } ], columnMapping: { nombre: 'fullName', correo: 'email', telefono: 'phone' } } });
  rec('IMP-01', (imp.status===200||imp.status===201) ? 'Pasó' : 'Falló', `importar CSV status=${imp.status} result=${JSON.stringify(imp.json)}`);

  const cfgGet = await j('GET', '/config/settings', { token });
  rec('CFG-01', cfgGet.status===200 ? 'Pasó' : 'Falló', `get settings status=${cfgGet.status} company=${cfgGet.json?.companyName}`);
  const cfgUpd = await j('PUT', '/config/settings', { token, raw: { companyName: 'Royal CRM QA', timezone: 'America/Bogota' } });
  const cfgGet2 = await j('GET', '/config/settings', { token });
  rec('CFG-04', cfgUpd.status===200 && cfgGet2.json?.companyName==='Royal CRM QA' ? 'Pasó' : 'Falló', `guardar y releer companyName=${cfgGet2.json?.companyName}`);
  await j('PUT', '/config/settings', { token, raw: { companyName: cfgGet.json?.companyName || 'Royal CRM 2026', timezone: 'America/Bogota' } });

  require('./qa_run6.js');
})().catch(e => { console.error('FATAL5', e); process.exit(1); });