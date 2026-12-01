// QA parte 4
const j = global.__j, rec = global.__rec, results = global.__results;
const token = global.__token;
const ctx = global.__ctx;

(async () => {
  const prod2 = global.__prod2, q2 = global.__q2;
  // PRO-08 borrar producto usado
  const delProdUsed = await j('DELETE', `/products/${prod2.id}`, { token });
  rec('PRO-08', (delProdUsed.status===200 || (delProdUsed.status>=400 && delProdUsed.status<500)) ? 'Pasó' : 'Falló', `eliminar producto usado status=${delProdUsed.status} msg=${JSON.stringify(delProdUsed.json?.message)} (500 genérico=Falla)`);
  // CLI-09 borrar cliente con cotización
  const delCustUsed = await j('DELETE', `/customers/${ctx.c1.id}`, { token });
  rec('CLI-09', (delCustUsed.status===200 || (delCustUsed.status>=400 && delCustUsed.status<500)) ? 'Pasó' : 'Falló', `eliminar cliente con cotización status=${delCustUsed.status} msg=${JSON.stringify(delCustUsed.json?.message)}`);
  // limpiar
  if (q2?.id) await j('DELETE', `/quotes/${q2.id}`, { token });
  if (delCustUsed.status !== 200) await j('DELETE', `/customers/${ctx.c1.id}`, { token });
  for (const id of ctx.created) { if (id !== ctx.c1.id) await j('DELETE', `/customers/${id}`, { token }).catch(()=>{}); }
  if (delProdUsed.status === 200) {} else await j('DELETE', `/products/${prod2.id}`, { token }).catch(()=>{});

  // ---------- MENSAJES ----------
  const mkC = async (over={}) => { const r = await j('POST','/customers',{token,raw:{fullName:'Msg QA '+Date.now(), ...over}}); return r.json; };
  const custMsg = await mkC({ email: 'destino.qa@correo.com' });
  const msg = await j('POST', '/messages', { token, raw: { customerId: custMsg.id, channel: 'email', direction: 'out', payload: { content: 'Hola {{nombre}}, prueba QA', subject: 'QA' } } });
  rec('MSG-01', msg.status===201 && msg.json?.status==='enviado' ? 'Pasó' : 'Falló', `enviar email status=${msg.status} msgStatus=${msg.json?.status}`);
  const msgHist = await j('GET', `/messages/customer/${custMsg.id}`, { token });
  rec('MSG-04', (msgHist.json||[]).length>=1 ? 'Pasó' : 'Falló', `historial=${(msgHist.json||[]).length}`);
  const custNoEmail = await mkC({});
  const msgNoEmail = await j('POST', '/messages', { token, raw: { customerId: custNoEmail.id, channel: 'email', direction: 'out', payload: { content: 'test' } } });
  rec('MSG-05', msgNoEmail.json?.status==='fallido' ? 'Pasó' : 'Falló', `cliente sin email msgStatus=${msgNoEmail.json?.status}`);
  await j('DELETE', `/customers/${custMsg.id}`, { token });
  await j('DELETE', `/customers/${custNoEmail.id}`, { token });

  require('./qa_run5.js');
})().catch(e => { console.error('FATAL4', e); process.exit(1); });