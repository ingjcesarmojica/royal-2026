const BASE=process.env.BASE||'http://localhost:3001/api';
async function j(m,p,{token,raw}={}){const h={};if(token)h.Authorization='Bearer '+token;if(raw!==undefined)h['Content-Type']='application/json';const r=await fetch(BASE+p,{method:m,headers:h,body:raw!==undefined?JSON.stringify(raw):undefined});let t=await r.text();let x;try{x=JSON.parse(t)}catch{x=t}return{status:r.status,json:x};}
const P=(n,ok,ev)=>console.log(`[${ok?'OK':'!!'}] ${n}: ${ev}`);
(async()=>{
  const at=(await j('POST','/auth/login',{raw:{email:'admin@royalcrm.com',password:'admin123'}})).json.accessToken;
  const ts=Date.now();
  const prods=(await j('GET','/products?active=true',{token:at})).json; const pid=prods[0].id;
  // vendors A y B
  const A=await j('POST','/users',{token:at,raw:{fullName:'Vend A '+ts,email:`va.${ts}@x.com`,password:'clave123',role:'vendedor'}});
  const B=await j('POST','/users',{token:at,raw:{fullName:'Vend B '+ts,email:`vb.${ts}@x.com`,password:'clave123',role:'vendedor'}});
  const atok=(await j('POST','/auth/login',{raw:{email:A.json.email,password:'clave123'}})).json.accessToken;
  const btok=(await j('POST','/auth/login',{raw:{email:B.json.email,password:'clave123'}})).json.accessToken;
  // A crea cliente, cotizacion, mensaje, interaccion
  const cA=await j('POST','/customers',{token:atok,raw:{fullName:'Cliente A '+ts,email:`ca.${ts}@correo.com`}});
  const qA=await j('POST','/quotes',{token:atok,raw:{customerId:cA.json.id,title:'Quote A',items:[{productId:pid,quantity:1,unitPrice:1000}]}});
  await j('POST','/messages',{token:atok,raw:{customerId:cA.json.id,channel:'email',direction:'out',payload:{content:'hola A',subject:'s'}}});
  await j('POST','/interactions',{token:atok,raw:{customerId:cA.json.id,type:'nota',content:'nota A'}});

  // B (vendedor) NO debe ver lo de A
  const bQuotes=(await j('GET','/quotes',{token:btok})).json||[];
  P('B no ve cotizaciones de A', !bQuotes.some(q=>q.id===qA.json.id), `cotizaciones visibles para B=${bQuotes.length}`);
  const bQuoteOne=await j('GET','/quotes/'+qA.json.id,{token:btok});
  P('B no abre cotización de A (403)', bQuoteOne.status===403, `GET quote A con B=${bQuoteOne.status}`);
  const bMsgs=await j('GET','/messages/customer/'+cA.json.id,{token:btok});
  P('B no lee mensajes de A (403)', bMsgs.status===403, `GET mensajes A con B=${bMsgs.status}`);
  const bSend=await j('POST','/messages',{token:btok,raw:{customerId:cA.json.id,channel:'email',direction:'out',payload:{content:'x'}}});
  P('B no envía a cliente de A (403)', bSend.status===403, `POST mensaje a cliente A con B=${bSend.status}`);
  const bInt=await j('GET','/interactions/customer/'+cA.json.id,{token:btok});
  P('B no lee interacciones de A (403)', bInt.status===403, `GET interacciones A con B=${bInt.status}`);
  const bCust=await j('GET','/customers/'+cA.json.id,{token:btok});
  P('B no abre cliente de A (403)', bCust.status===403, `GET cliente A con B=${bCust.status}`);

  // Admin SÍ ve todo
  const admQuotes=(await j('GET','/quotes',{token:at})).json||[];
  P('Admin ve todas las cotizaciones', admQuotes.some(q=>q.id===qA.json.id), `admin ve quote A=${admQuotes.some(q=>q.id===qA.json.id)}`);
  const admMsgs=await j('GET','/messages/customer/'+cA.json.id,{token:at});
  P('Admin lee mensajes de A', admMsgs.status===200, `admin GET mensajes A=${admMsgs.status}`);

  // limpiar
  await j('DELETE','/quotes/'+qA.json.id,{token:at});
  await j('DELETE','/customers/'+cA.json.id,{token:at});
  await j('DELETE','/users/'+A.json.id,{token:at});
  await j('DELETE','/users/'+B.json.id,{token:at});
})();