const BASE=process.env.BASE||'http://localhost:3001/api';
async function j(m,p,{token,raw}={}){const h={};if(token)h.Authorization='Bearer '+token;if(raw!==undefined)h['Content-Type']='application/json';const r=await fetch(BASE+p,{method:m,headers:h,body:raw!==undefined?JSON.stringify(raw):undefined});let t=await r.text();let x;try{x=JSON.parse(t)}catch{x=t}return{status:r.status,json:x};}
async function mailhog(){try{const r=await fetch('http://localhost:8025/api/v2/messages');return await r.json();}catch(e){return {error:String(e)};}}
const P=(n,ok,ev)=>console.log(`[${ok?'OK':'!!'}] ${n}: ${ev}`);
(async()=>{
  const at=(await j('POST','/auth/login',{raw:{email:'admin@royalcrm.com',password:'admin123'}})).json.accessToken;
  const ts=Date.now();
  // 1) Email a cliente (contenido)
  const cust=await j('POST','/customers',{token:at,raw:{fullName:'Email QA '+ts,email:`destino.${ts}@correo.com`}});
  const msg=await j('POST','/messages',{token:at,raw:{customerId:cust.json.id,channel:'email',direction:'out',payload:{content:'Hola {{nombre}}, prueba de correo QA '+ts,subject:'Asunto QA '+ts}}});
  P('Enviar email (contenido)', msg.status===201 && msg.json?.status==='enviado', `status=${msg.status} msgStatus=${msg.json?.status}`);
  await new Promise(r=>setTimeout(r,800));
  const mh=await mailhog();
  const got=(mh.items||[]).some(m=>{const to=(m.Content?.Headers?.To||[]).join(',');return to.includes(`destino.${ts}@correo.com`);});
  P('Email llegó a MailHog', got, `mensajes en MailHog=${mh.total}, encontrado para destino.${ts}=${got}`);

  // 2) Email con shape de cotizacion (html, sin content)
  const msg2=await j('POST','/messages',{token:at,raw:{customerId:cust.json.id,channel:'email',direction:'out',payload:{to:`destino.${ts}@correo.com`,subject:'Cotizacion QA',html:'<p>Hola, adjuntamos cotizacion</p>'}}});
  P('Email cotizacion (html, sin content)', msg2.status===201 && msg2.json?.status==='enviado', `status=${msg2.status} msgStatus=${msg2.json?.status} msg=${JSON.stringify(msg2.json?.message)}`);

  // 3) Reasignar vendedor (bulk)
  const v1=await j('POST','/users',{token:at,raw:{fullName:'Vend A '+ts,email:`va.${ts}@x.com`,password:'clave123',role:'vendedor'}});
  const v2=await j('POST','/users',{token:at,raw:{fullName:'Vend B '+ts,email:`vb.${ts}@x.com`,password:'clave123',role:'vendedor'}});
  const ca=await j('POST','/customers',{token:at,raw:{fullName:'Reasig A '+ts,ownerId:v1.json.id}});
  const cb=await j('POST','/customers',{token:at,raw:{fullName:'Reasig B '+ts,ownerId:v1.json.id}});
  const reassign=await j('PUT','/customers/bulk-assign',{token:at,raw:{fromOwnerId:v1.json.id,toOwnerId:v2.json.id}});
  const v2custs=(await j('GET','/customers?ownerId='+v2.json.id,{token:at})).json||[];
  const moved=v2custs.filter(c=>c.id===ca.json.id||c.id===cb.json.id).length;
  P('Reasignar vendedor A->B (bulk)', reassign.status===200 && reassign.json?.affected===2 && moved===2, `status=${reassign.status} affected=${reassign.json?.affected} ahora en B=${moved}`);
  // dashboard by-owner refleja
  const byOwner=(await j('GET','/customers/by-owner',{token:at})).json||[];
  console.log('   byOwner=',JSON.stringify(byOwner));
  const bEntry=byOwner.find(o=>o.userId===v2.json.id);
  P('Dashboard agrupa por vendedor', !!bEntry && Number(bEntry.count)>=2, `vendedor B count en dashboard=${bEntry?.count} (userId alineado)`);

  // 4) Import CSV con ';' y acentos (simulando parseo del front)
  const csv='nombre;correo;telefono\nJosé Ñandú;jose.'+ts+'@correo.com;3001112233\nMaría López;maria.'+ts+'@correo.com;3004445566';
  const firstLine=csv.split('\n')[0];
  const sep=(firstLine.match(/;/g)||[]).length>=(firstLine.match(/,/g)||[]).length?';':',';
  const rows=csv.split('\n').map(r=>r.split(sep));
  const headers=rows[0]; const data=rows.slice(1).map(row=>{const o={};headers.forEach((h,i)=>o[h.trim()]=row[i]?.trim()||'');return o;});
  const imp=await j('POST','/import/csv',{token:at,raw:{fileName:'clientes.csv',data,columnMapping:{fullName:'nombre',email:'correo',phone:'telefono'}}});
  P('Importar CSV con ; y acentos', imp.status===201 && imp.json?.successRows===2, `sep="${sep}" success=${imp.json?.successRows} errors=${imp.json?.errorRows}`);
  const imported=(await j('GET','/customers',{token:at})).json||[];
  const jose=imported.find(c=>c.email===`jose.${ts}@correo.com`);
  P('Importado con acento y estado', !!jose && jose.fullName==='José Ñandú' && !!jose.statusId, `nombre="${jose?.fullName}" statusId=${jose?.statusId}`);

  // limpiar
  for(const c of [ca.json.id,cb.json.id,jose?.id]) if(c) await j('DELETE','/customers/'+c,{token:at});
  for(const id of [cust.json.id]) await j('DELETE','/customers/'+id,{token:at});
  for(const u of [v1.json.id,v2.json.id]) await j('DELETE','/users/'+u,{token:at});
  for(const c of imported){ if(c.email&&c.email.endsWith('@correo.com')&&c.email.includes(ts)) await j('DELETE','/customers/'+c.id,{token:at}); }
})();