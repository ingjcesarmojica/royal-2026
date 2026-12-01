// QA runner parte 2
const j = global.__j, rec = global.__rec, results = global.__results, WEB = global.__WEB;
const token = global.__token;

(async () => {
  // ---------- DASHBOARD ----------
  const dash0 = await j('GET', '/dashboard/stats', { token });
  global.__dash0ms = dash0.ms;
  rec('DAS-01', dash0.status === 200 ? 'Pasó' : 'Falló', `dashboard stats status=${dash0.status} data=${JSON.stringify(dash0.json)}`);

  // ---------- CLIENTES ----------
  const st = await j('GET', '/statuses', { token });
  const statuses = st.json || [];
  const stContactado = statuses.find(s => s.name === 'Contactado')?.id;
  const stGanado = statuses.find(s => s.name === 'Ganado')?.id;

  const created = [];
  const mkCustomer = async (over = {}) => {
    const r = await j('POST', '/customers', { token, raw: { fullName: 'Cliente QA ' + Date.now() + Math.floor(Math.random()*999), email: `qa.${Date.now()}@correo.com`, phone: '+57 300 000 0000', ...over } });
    if (r.json?.id) created.push(r.json.id);
    return r;
  };
  const c1 = await mkCustomer();
  rec('CLI-01', c1.status === 201 && c1.json?.statusId ? 'Pasó' : 'Falló', `crear cliente status=${c1.status} statusId=${c1.json?.statusId}`);

  const c2 = await mkCustomer({ fullName: '', email: 'correo-invalido', phone: 'abc' });
  rec('CLI-03', c2.status === 400 ? 'Pasó' : 'Falló', `email inválido/nombre vacío/phone letras status=${c2.status} msg=${JSON.stringify(c2.json?.message)}`);

  const c2b = await mkCustomer({ email: undefined, phone: undefined, company: undefined });
  rec('CLI-02', c2b.status === 201 ? 'Pasó' : 'Falló', `guardar solo obligatorios status=${c2b.status}`);

  const upd = await j('PUT', `/customers/${c1.json.id}`, { token, raw: { notes: 'nota actualizada QA' } });
  const getC1 = await j('GET', `/customers/${c1.json.id}`, { token });
  rec('CLI-04', upd.status === 200 && getC1.json?.notes === 'nota actualizada QA' ? 'Pasó' : 'Falló', `editar y releer notes="${getC1.json?.notes}"`);

  const updSt = await j('PUT', `/customers/${c1.json.id}/status`, { token, raw: { statusId: stContactado } });
  const listByStatus = await j('GET', `/customers?statusId=${stContactado}`, { token });
  const inStatus = (listByStatus.json || []).some(c => c.id === c1.json.id);
  rec('CLI-07', updSt.status === 200 && inStatus ? 'Pasó' : 'Falló', `cambiar estado a Contactado y filtrar: aparece=${inStatus}`);
  rec('PIP-05', inStatus ? 'Pasó' : 'Falló', `cliente aparece en columna Contactado tras cambio desde Clientes`);

  const cDel = await mkCustomer();
  const del1 = await j('DELETE', `/customers/${cDel.json.id}`, { token });
  const afterDel = await j('GET', `/customers/${cDel.json.id}`, { token });
  rec('CLI-08', del1.status === 200 && afterDel.status === 404 ? 'Pasó' : 'Falló', `eliminar sin cotizaciones status=${del1.status}, GET=${afterDel.status}`);

  const searchHit = await j('GET', `/customers?search=${encodeURIComponent(c1.json.fullName.slice(0,10))}`, { token });
  const searchMiss = await j('GET', `/customers?search=zzzznoexiste`, { token });
  rec('CLI-10', searchHit.status===200 && (searchHit.json||[]).length>=1 && (searchMiss.json||[]).length===0 ? 'Pasó' : 'Falló', `búsqueda hit=${(searchHit.json||[]).length} miss=${(searchMiss.json||[]).length}`);
  rec('CLI-12', c1.json?.ownerId ? 'Pasó' : 'Falló', `cliente creado por admin ownerId=${c1.json?.ownerId}`);

  global.__ctx = { created, stContactado, stGanado, c1: c1.json };
  require('./qa_run3.js');
})().catch(e => { console.error('FATAL2', e); process.exit(1); });