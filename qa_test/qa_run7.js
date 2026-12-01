const BASE='http://localhost:3001/api';
async function j(m,p,{token,raw}={}){const h={};if(token)h.Authorization='Bearer '+token;if(raw!==undefined)h['Content-Type']='application/json';const r=await fetch(BASE+p,{method:m,headers:h,body:raw!==undefined?JSON.stringify(raw):undefined});let t=await r.text();let x;try{x=JSON.parse(t)}catch{x=t}return{status:r.status,json:x};}
(async()=>{
  const admin=await j('POST','/auth/login',{raw:{email:'admin@royalcrm.com',password:'admin123'}});
  const at=admin.json.accessToken;
  // crear vendedor
  const v=await j('POST','/users',{token:at,raw:{fullName:'PER QA',email:'per'+Date.now()+'@c.com',password:'clave123',role:'vendedor'}});
  const vtok=(await j('POST','/auth/login',{raw:{email:v.json.email,password:'clave123'}})).json.accessToken;
  // PER-03 vendedor GET /users -> 403
  const per3=await j('GET','/users',{token:vtok});
  console.log('PER-03 vendedor GET /users:',per3.status,'(esperado 403)');
  // PER-05 vendedor intenta cambiar su rol a admin
  const per5=await j('PUT','/users/'+v.json.id,{token:vtok,raw:{role:'admin'}});
  console.log('PER-05 vendedor auto-escala rol:',per5.status,'(esperado 403)');
  // PER-06 vendedor lista clientes (solo propios)
  const per6=await j('GET','/customers',{token:vtok});
  console.log('PER-06 vendedor ve',  (per6.json||[]).length,'clientes (regla: solo propios)');
  // CLI-04 duplicar email de cliente
  const cA=await j('POST','/customers',{token:at,raw:{fullName:'DupEmail QA',email:'dupqa@correo.com'}});
  const cB=await j('POST','/customers',{token:at,raw:{fullName:'DupEmail QA2',email:'dupqa@correo.com'}});
  console.log('CLI-04 crear 2 clientes mismo email:',cA.status,'/',cB.status,'(definir bloqueo/aviso)');
  await j('DELETE','/customers/'+cA.json.id,{token:at}); await j('DELETE','/customers/'+cB.json.id,{token:at});
  // COT-06 editar cantidades recalcula
  const prods=(await j('GET','/products',{token:at})).json;
  const cust=await j('POST','/customers',{token:at,raw:{fullName:'COT6 QA'}});
  const q=await j('POST','/quotes',{token:at,raw:{customerId:cust.json.id,title:'c6',items:[{productId:prods[0].id,quantity:1,unitPrice:1000}]}});
  const q2=await j('PUT','/quotes/'+q.json.id,{token:at,raw:{items:[{productId:prods[0].id,quantity:5,unitPrice:1000}]}});
  console.log('COT-06 total tras editar a 5x1000:',Number(q2.json.total),'(esperado 5000)');
  await j('DELETE','/quotes/'+q.json.id,{token:at}); await j('DELETE','/customers/'+cust.json.id,{token:at});
  // MSG-07 whatsapp no configurado
  const cw=await j('POST','/customers',{token:at,raw:{fullName:'WA QA',phone:'+573001234567'}});
  const mw=await j('POST','/messages',{token:at,raw:{customerId:cw.json.id,channel:'whatsapp',direction:'out',payload:{content:'hola'}}});
  console.log('MSG-07 whatsapp sin config msgStatus:',mw.json.status,'(esperado fallido/bloqueado, no enviado)');
  await j('DELETE','/customers/'+cw.json.id,{token:at});
  // USR-09 intentar desactivar el único admin (auto)
  const adminId=admin.json.user.id;
  const self=await j('DELETE','/users/'+adminId,{token:at});
  console.log('USR-09 desactivar único admin:',self.status,'active=',self.json?.active,'(esperado bloqueo/aviso)');
  // revertir admin activo
  await j('PUT','/users/'+adminId,{token:at,raw:{active:true,role:'admin'}});
  // limpiar vendedor
  await j('DELETE','/users/'+v.json.id,{token:at});
})();