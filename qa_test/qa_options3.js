const BASE=process.env.BASE||'http://localhost:3001/api';
async function j(m,p,{token,raw}={}){const h={};if(token)h.Authorization='Bearer '+token;if(raw!==undefined)h['Content-Type']='application/json';const r=await fetch(BASE+p,{method:m,headers:h,body:raw!==undefined?JSON.stringify(raw):undefined});let t=await r.text();let x;try{x=JSON.parse(t)}catch{x=t}return{status:r.status,json:x};}
const out=[];function P(n,ok,ev){out.push({n,ok});console.log(`[${ok?'OK':'!!'}] ${n}: ${ev}`);}
(async()=>{
  const at=(await j('POST','/auth/login',{raw:{email:'admin@royalcrm.com',password:'admin123'}})).json.accessToken;
  const ts=Date.now();
  const st=(await j('GET','/statuses',{token:at})).json;
  const stNeg=st.find(s=>s.name==='En negociación');
  const stGan=st.find(s=>s.name==='Ganado');

  // Editar cliente con cambio de ESTADO (bug FK)
  const c=await j('POST','/customers',{token:at,raw:{fullName:'EditEstado '+ts}});
  const up=await j('PUT','/customers/'+c.json.id,{token:at,raw:{statusId:String(stNeg.id),notes:'x'}});
  const rel=(await j('GET','/customers/'+c.json.id,{token:at})).json;
  P('Editar cliente cambia estado y persiste', String(rel.statusId)===String(stNeg.id), `statusId tras recargar=${rel.statusId} (esperado ${stNeg.id})`);

  // Asignar INDIVIDUAL (dueño) y persiste
  const v=await j('POST','/users',{token:at,raw:{fullName:'Asig QA '+ts,email:`asig.${ts}@x.com`,password:'clave123',role:'vendedor'}});
  const asg=await j('PUT','/customers/'+c.json.id+'/assign',{token:at,raw:{ownerId:v.json.id}});
  const rel2=(await j('GET','/customers/'+c.json.id,{token:at})).json;
  P('Asignar vendedor individual y persiste', asg.status===200 && String(rel2.ownerId)===String(v.json.id), `ownerId tras recargar=${rel2.ownerId}`);

  // Borrar cliente CON mensaje (FK) -> debe funcionar
  const cm=await j('POST','/customers',{token:at,raw:{fullName:'ConMsg '+ts,email:`conmsg.${ts}@correo.com`}});
  await j('POST','/messages',{token:at,raw:{customerId:cm.json.id,channel:'email',direction:'out',payload:{content:'hola',subject:'s'}}});
  const delMsg=await j('DELETE','/customers/'+cm.json.id,{token:at});
  P('Borrar cliente con mensaje (sin 500)', delMsg.status===200, `eliminar=${delMsg.status} msg=${JSON.stringify(delMsg.json?.message)}`);

  // Crear INTERACCION y persiste; borrar cliente con interacción
  const ci=await j('POST','/customers',{token:at,raw:{fullName:'ConInt '+ts}});
  const inter=await j('POST','/interactions',{token:at,raw:{customerId:ci.json.id,type:'nota',content:'Nota QA '+ts}});
  const relInt=(await j('GET','/interactions/customer/'+ci.json.id,{token:at})).json||[];
  P('Crear interacción y recargar', inter.status===201 && relInt.length>=1, `interacciones=${relInt.length}`);
  const delInt=await j('DELETE','/customers/'+ci.json.id,{token:at});
  P('Borrar cliente con interacción (sin 500)', delInt.status===200, `eliminar=${delInt.status}`);

  // limpiar
  await j('DELETE','/customers/'+c.json.id,{token:at});
  await j('DELETE','/users/'+v.json.id,{token:at});

  const fails=out.filter(o=>!o.ok).length;
  console.log(`\n=== EXTRA: ${out.length-fails}/${out.length} OK ===`);
})();