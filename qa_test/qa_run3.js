// QA parte 3: productos, cotizaciones, borrados con dependencias
const j = global.__j, rec = global.__rec, results = global.__results;
const token = global.__token;
const ctx = global.__ctx;

(async () => {
  // ---------- PRODUCTOS ----------
  const prodCreate = await j('POST', '/products', { token, raw: { name: 'Producto QA', model: 'QA-1', basePrice: 1000000, category: 'ruleta' } });
  rec('PRO-01', prodCreate.status === 201 ? 'Pasó' : 'Falló', `crear producto status=${prodCreate.status}`);
  const prodBad = await j('POST', '/products', { token, raw: { name: 'X', model: 'X', basePrice: -5 } });
  rec('PRO-05', prodBad.status === 400 ? 'Pasó' : 'Falló', `precio negativo status=${prodBad.status} msg=${JSON.stringify(prodBad.json?.message)}`);
  const catFilter = await j('GET', `/products?category=ruleta`, { token });
  const allRuleta = (catFilter.json||[]).every(p => p.category === 'ruleta');
  rec('PRO-03', catFilter.status===200 && allRuleta ? 'Pasó' : 'Falló', `filtro categoría ruleta=${(catFilter.json||[]).length} todosRuleta=${allRuleta}`);
  const prodUpd = await j('PUT', `/products/${prodCreate.json.id}`, { token, raw: { basePrice: 2000000 } });
  rec('PRO-06', prodUpd.status===200 && prodUpd.json?.basePrice===2000000 ? 'Pasó' : 'Falló', `editar precio -> ${prodUpd.json?.basePrice}`);
  const prodDelFree = await j('DELETE', `/products/${prodCreate.json.id}`, { token });
  rec('PRO-07', prodDelFree.status===200 ? 'Pasó' : 'Falló', `eliminar producto libre status=${prodDelFree.status}`);
  const prodCreate2 = await j('POST', '/products', { token, raw: { name: 'Producto QA2', model: 'QA-2', basePrice: 1000000, category: 'terminal' } });
  global.__prod2 = prodCreate2.json;

  // ---------- COTIZACIONES ----------
  const qc = await j('POST', '/quotes', { token, raw: {
    customerId: ctx.c1.id, title: 'Cotización QA',
    items: [ { productId: prodCreate2.json.id, quantity: 2, unitPrice: 1000000 }, { productId: prodCreate2.json.id, quantity: 3, unitPrice: 500000 } ],
    discountPercent: 10,
  }});
  const q = qc.json;
  const expectedSub = 2*1000000 + 3*500000;
  const expectedTotal = Math.round(expectedSub * (1 - 0.10));
  rec('COT-01', qc.status===201 && q?.status ? 'Pasó' : 'Falló', `crear cotización status=${qc.status} estado=${q?.status}`);
  rec('COT-02', qc.status===201 && q?.subtotal===expectedSub ? 'Pasó' : 'Falló', `subtotal API=${q?.subtotal} esperado=${expectedSub}; total API=${q?.total}`);
  rec('COT-03', q && q.total === expectedTotal ? 'Pasó' : 'Falló', `descuento 10%: total API=${q?.total} esperado=${expectedTotal}`);
  const qBad = await j('POST', '/quotes', { token, raw: { customerId: ctx.c1.id, title: 'QA bad', items: [{ productId: prodCreate2.json.id, quantity: 0, unitPrice: 100 }] } });
  rec('COT-04', qBad.status===400 ? 'Pasó' : 'Falló', `cantidad 0 status=${qBad.status}`);
  const qEmpty = await j('POST', '/quotes', { token, raw: { title: 'vacio' } });
  rec('COT-05', qEmpty.status===400 ? 'Pasó' : 'Falló', `sin cliente/productos status=${qEmpty.status}`);
  const qUpd1 = await j('PUT', `/quotes/${q.id}`, { token, raw: { status: 'enviada' } });
  const qUpd2 = await j('PUT', `/quotes/${q.id}`, { token, raw: { status: 'aprobada' } });
  rec('COT-07', qUpd1.status===200 && qUpd2.status===200 && qUpd2.json?.status==='aprobada' ? 'Pasó' : 'Falló', `enviada=${qUpd1.json?.status} aprobada=${qUpd2.json?.status}`);
  const qFilter = await j('GET', `/quotes?status=aprobada`, { token });
  rec('COT-11', qFilter.status===200 ? 'Pasó' : 'Falló', `filtro estado aprobada=${(qFilter.json||[]).length}`);
  const qDel = await j('DELETE', `/quotes/${q.id}`, { token });
  rec('COT-12', qDel.status===200 ? 'Pasó' : 'Falló', `eliminar cotización status=${qDel.status}`);

  // dependencias: producto usado y cliente con cotización
  const q2 = await j('POST', '/quotes', { token, raw: { customerId: ctx.c1.id, title: 'QA dep', items: [{ productId: prodCreate2.json.id, quantity: 1, unitPrice: 100 }] } });
  global.__q2 = q2.json;
  require('./qa_run4.js');
})().catch(e => { console.error('FATAL3', e); process.exit(1); });