const {j,at,ts,out,P}=global.__c;
(async()=>{
  const prods=(await j('GET','/products?active=true',{token:at})).json;
  const prodId=prods[0].id;

  // COTIZACIONES (crear/recargar/editar estado/eliminar)
  const cq=await j('POST','/customers',{token:at,raw:{fullName:'Cotiza Opción '+ts}});
  const q=await j('POST','/quotes',{token:at,raw:{customerId:cq.json.id,title:'Cotización Opción '+ts,items:[{productId:prodId,quantity:2,unitPrice:1000000}],discountPercent:10}});
  const qReload=(await j('GET','/quotes?customerId='+cq.json.id,{token:at})).json||[];
  const qFind=qReload.find(x=>x.id===q.json.id);
  P('Cotizaciones','graba y recarga (totales)', q.status===201 && !!qFind && Number(qFind.total)===1800000, `total tras recargar=${qFind?.total} (esperado 1.800.000)`);
  const qUpd=await j('PUT','/quotes/'+q.json.id,{token:at,raw:{status:'aprobada'}});
  const qReload2=(await j('GET','/quotes/'+q.json.id,{token:at})).json;
  P('Cotizaciones','cambia estado y persiste', qUpd.status===200 && qReload2?.status==='aprobada', `estado tras recargar=${qReload2?.status}`);
  await j('DELETE','/quotes/'+q.json.id,{token:at});
  await j('DELETE','/customers/'+cq.json.id,{token:at});

  // MENSAJES (enviar/recargar historial)
  const cm=await j('POST','/customers',{token:at,raw:{fullName:'Msg Opción '+ts,email:`msgopcion.${ts}@correo.com`}});
  const m=await j('POST','/messages',{token:at,raw:{customerId:cm.json.id,channel:'email',direction:'out',payload:{content:'Hola {{nombre}} QA '+ts,subject:'QA '+ts}}});
  const mReload=(await j('GET','/messages/customer/'+cm.json.id,{token:at})).json||[];
  P('Mensajes','envía y recarga historial', m.status===201 && m.json?.status==='enviado' && mReload.length>=1, `enviado=${m.json?.status}, historial=${mReload.length}`);
  await j('DELETE','/customers/'+cm.json.id,{token:at});

  // USUARIOS (crear/recargar/editar/eliminar)
  const u=await j('POST','/users',{token:at,raw:{fullName:'User Opción '+ts,email:`useropcion.${ts}@x.com`,password:'clave123',role:'vendedor'}});
  const uReload=(await j('GET','/users',{token:at})).json||[];
  P('Usuarios','graba y recarga', u.status===201 && uReload.some(x=>x.id===u.json.id), `crear=${u.status}, tras recargar existe=${uReload.some(x=>x.id===u.json.id)}`);
  const uUpd=await j('PUT','/users/'+u.json.id,{token:at,raw:{fullName:'User Opción Editado '+ts}});
  const uReload2=(await j('GET','/users/'+u.json.id,{token:at})).json;
  P('Usuarios','edita y persiste', uUpd.status===200 && uReload2?.fullName==='User Opción Editado '+ts, `nombre tras recargar="${uReload2?.fullName}"`);
  await j('DELETE','/users/'+u.json.id,{token:at});

  // IMPORTAR CSV (importar/recargar clientes y job)
  const imp=await j('POST','/import/csv',{token:at,raw:{fileName:'opcion.csv',data:[{n:'Imp Opción '+ts,c:`impopcion.${ts}@correo.com`,t:'3001234567'}],columnMapping:{fullName:'n',email:'c',phone:'t'}}});
  const impReload=(await j('GET','/customers?search=Imp Opción '+ts,{token:at})).json||[];
  const jobs=(await j('GET','/import/jobs',{token:at})).json||[];
  P('Importar CSV','importa y recarga', (imp.status===201) && impReload.length>=1 && jobs.length>=1, `success=${imp.json?.successRows}, clientes tras recargar=${impReload.length}, jobs=${jobs.length}`);
  for(const c of impReload) await j('DELETE','/customers/'+c.id,{token:at});

  // CONFIGURACION (guardar/recargar)
  const cfg=await j('PUT','/config/settings',{token:at,raw:{companyName:'Config Opción '+ts,timezone:'America/Bogota'}});
  const cfgReload=(await j('GET','/config/settings',{token:at})).json;
  P('Configuración','guarda y recarga', cfg.status===200 && cfgReload?.companyName==='Config Opción '+ts, `companyName tras recargar="${cfgReload?.companyName}"`);

  const fails=out.filter(o=>!o.ok);
  console.log(`\n=== OPCIÓN POR OPCIÓN: ${out.length-fails.length}/${out.length} OK ===`);
  require('fs').writeFileSync(__dirname+'/options_results.json',JSON.stringify(out,null,2));
})();