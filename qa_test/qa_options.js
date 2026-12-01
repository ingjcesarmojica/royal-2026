const BASE=process.env.BASE||'http://localhost:3001/api';
async function j(m,p,{token,raw}={}){const h={};if(token)h.Authorization='Bearer '+token;if(raw!==undefined)h['Content-Type']='application/json';const r=await fetch(BASE+p,{method:m,headers:h,body:raw!==undefined?JSON.stringify(raw):undefined});let t=await r.text();let x;try{x=JSON.parse(t)}catch{x=t}return{status:r.status,json:x};}
const out=[];
function P(mod,n,ok,ev){out.push({mod,n,ok});console.log(`[${ok?'OK':'!!'}] ${mod} · ${n}: ${ev}`);}
(async()=>{
  const at=(await j('POST','/auth/login',{raw:{email:'admin@royalcrm.com',password:'admin123'}})).json.accessToken;
  const ts=Date.now();
  global.__c={j,at,ts,out,P};

  // DASHBOARD (carga)
  const d=await j('GET','/dashboard/stats',{token:at});
  P('Dashboard','carga métricas', d.status===200 && typeof d.json?.totalCustomers==='number', `status=${d.status} totalClientes=${d.json?.totalCustomers}`);

  // CLIENTES (crear/recargar/editar/recargar/eliminar)
  const c=await j('POST','/customers',{token:at,raw:{fullName:'Opción Cliente '+ts,email:`opcion.${ts}@correo.com`,phone:'3001234567'}});
  const cReload=(await j('GET','/customers?search='+ts,{token:at})).json||[];
  const cFind=cReload.find(x=>x.id===c.json.id);
  P('Clientes','graba y recarga', c.status===201 && !!cFind, `crear=${c.status}, tras recargar existe=${!!cFind}`);
  const cUpd=await j('PUT','/customers/'+c.json.id,{token:at,raw:{company:'Empresa Editada '+ts}});
  const cReload2=(await j('GET','/customers/'+c.json.id,{token:at})).json;
  P('Clientes','edita y persiste', cUpd.status===200 && cReload2?.company==='Empresa Editada '+ts, `company tras recargar="${cReload2?.company}"`);
  const cDel=await j('DELETE','/customers/'+c.json.id,{token:at});
  P('Clientes','elimina', cDel.status===200, `eliminar=${cDel.status}`);

  // PIPELINE (cambio de estado persiste)
  const st=(await j('GET','/statuses',{token:at})).json;
  const stNeg=st.find(s=>s.name==='En negociación');
  const cp=await j('POST','/customers',{token:at,raw:{fullName:'Pipeline '+ts}});
  const cpSt=await j('PUT','/customers/'+cp.json.id+'/status',{token:at,raw:{statusId:stNeg.id}});
  const cpReload=(await j('GET','/customers?statusId='+stNeg.id,{token:at})).json||[];
  P('Pipeline','arrastre/cambio persiste', cpSt.status===200 && cpReload.some(x=>x.id===cp.json.id), `en "En negociación" tras recargar=${cpReload.some(x=>x.id===cp.json.id)}`);
  await j('DELETE','/customers/'+cp.json.id,{token:at});

  // PRODUCTOS (crear/recargar/editar/eliminar)
  const pr=await j('POST','/products',{token:at,raw:{name:'Opción Prod '+ts,model:'OP'+ts,basePrice:5000000,positions:6,category:'ruleta'}});
  const prReload=(await j('GET','/products?search='+ts,{token:at})).json||[];
  P('Productos','graba y recarga', pr.status===201 && prReload.some(x=>x.id===pr.json.id), `crear=${pr.status}, tras recargar existe=${prReload.some(x=>x.id===pr.json.id)}`);
  const prUpd=await j('PUT','/products/'+pr.json.id,{token:at,raw:{basePrice:6000000}});
  const prReload2=(await j('GET','/products/'+pr.json.id,{token:at})).json;
  P('Productos','edita precio y persiste', prUpd.status===200 && Number(prReload2?.basePrice)===6000000, `precio tras recargar=${prReload2?.basePrice}`);
  await j('DELETE','/products/'+pr.json.id,{token:at});

  require('./qa_options2.js');
})();