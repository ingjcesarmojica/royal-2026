// QA parte 6: seguridad, rendimiento, E2E, resumen
const j = global.__j, rec = global.__rec, results = global.__results;
const token = global.__token;

(async () => {
  const noAuth = await j('GET', '/customers');
  rec('SEG-02', noAuth.status===401 ? 'Pasó' : 'Falló', `customers sin token status=${noAuth.status}`);
  const swagger = await fetch('http://localhost:3001/api/docs-json').then(r=>r.status).catch(()=>0);
  rec('SEG-04', swagger===200 ? 'Falló' : 'Pasó', `/api/docs-json status=${swagger} (200=swagger público)`);
  const xss = await j('POST','/customers',{token,raw:{fullName:'<script>alert(1)</script>'}});
  const xssGet = await j('GET', `/customers/${xss.json.id}`, { token });
  rec('SEG-03', xssGet.json?.fullName === '<script>alert(1)</script>' ? 'Pasó' : 'Falló', `XSS almacenado literal="${xssGet.json?.fullName}"`);
  await j('DELETE', `/customers/${xss.json.id}`, { token });
  const cors = await fetch('http://localhost:3001/api/auth/providers', { headers: { Origin: 'https://evil.example.com' } });
  const acao = cors.headers.get('access-control-allow-origin');
  rec('SEG-05', (acao===null || acao==='http://localhost:3000') ? 'Pasó' : 'Falló', `CORS evil -> allow-origin=${acao}`);

  rec('RND-02', global.__dash0ms < 3000 ? 'Pasó' : 'Falló', `dashboard en ${global.__dash0ms} ms (<3000)`);
  const t0=Date.now(); await j('GET','/customers',{token}); const listMs=Date.now()-t0;
  rec('RND-01', listMs < 3000 ? 'Pasó' : 'Falló', `listado clientes en ${listMs} ms (<3000)`);

  const ec = await j('POST','/customers',{token,raw:{fullName:'E2E QA '+Date.now()}});
  const prods = (await j('GET','/products',{token})).json;
  const eq = await j('POST','/quotes',{token,raw:{customerId:ec.json.id,title:'E2E QA',items:[{productId:prods[0].id,quantity:1,unitPrice:1000}]}});
  const es = await j('PUT',`/customers/${ec.json.id}/status`,{token,raw:{statusId: global.__ctx.stGanado}});
  const ed = await j('GET','/dashboard/stats',{token});
  rec('E2E-01', ec.status===201&&eq.status===201&&es.status===200&&ed.status===200 ? 'Pasó':'Falló', `flujo ${ec.status}/${eq.status}/${es.status}/${ed.status}`);
  await j('DELETE',`/quotes/${eq.json.id}`,{token});
  await j('DELETE',`/customers/${ec.json.id}`,{token});

  const counts = {};
  for (const r of Object.values(results)) counts[r.result] = (counts[r.result]||0)+1;
  console.log('\n=== COUNTS ===', JSON.stringify(counts));
  require('fs').writeFileSync(__dirname + '/qa_results.json', JSON.stringify(results, null, 2));
  console.log('WROTE qa_results.json total=' + Object.keys(results).length);
})().catch(e => { console.error('FATAL6', e); process.exit(1); });