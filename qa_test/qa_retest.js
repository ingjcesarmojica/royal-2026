// Re-test IMP (mapeo correcto) + COT numérico + USR-07 confirmación
const BASE='http://localhost:3001/api';
async function j(m,p,{token,raw}={}){const h={};if(token)h.Authorization='Bearer '+token;if(raw!==undefined)h['Content-Type']='application/json';const r=await fetch(BASE+p,{method:m,headers:h,body:raw!==undefined?JSON.stringify(raw):undefined});let t=await r.text();let x;try{x=JSON.parse(t)}catch{x=t}return{status:r.status,json:x};}
(async()=>{
  const login=await j('POST','/auth/login',{raw:{email:'admin@royalcrm.com',password:'admin123'}});
  const token=login.json.accessToken;
  // IMP correcto: mapping {targetField: sourceColumn}
  const imp=await j('POST','/import/csv',{token,raw:{fileName:'qa2.csv',data:[{nombre:'Import QA A',correo:'impa@correo.com',telefono:'3001234567'},{nombre:'Import QA B',correo:'impb@correo.com',telefono:'3009876543'}],columnMapping:{fullName:'nombre',email:'correo',phone:'telefono'}}});
  console.log('IMP correcto:',JSON.stringify({status:imp.status,successRows:imp.json.successRows,errorRows:imp.json.errorRows}));
  // limpiar clientes importados
  const custs=(await j('GET','/customers',{token})).json||[];
  for(const c of custs){ if((c.email==='impa@correo.com'||c.email==='impb@correo.com')) await j('DELETE','/customers/'+c.id,{token}); }
  // COT numérico
  const prods=(await j('GET','/products',{token})).json;
  const cust=await j('POST','/customers',{token,raw:{fullName:'COT num QA'}});
  const q=await j('POST','/quotes',{token,raw:{customerId:cust.json.id,title:'num',items:[{productId:prods[0].id,quantity:2,unitPrice:1000000},{productId:prods[0].id,quantity:3,unitPrice:500000}],discountPercent:10}});
  console.log('COT num:',JSON.stringify({subtotal:Number(q.json.subtotal),total:Number(q.json.total),espSub:3500000,espTotal:3150000}));
  await j('DELETE','/quotes/'+q.json.id,{token});
  await j('DELETE','/customers/'+cust.json.id,{token});
  // USR-07 confirmar: crear vendedor, desactivar, intentar login
  const u=await j('POST','/users',{token,raw:{fullName:'Conf QA',email:'conf'+Date.now()+'@c.com',password:'clave123',role:'vendedor'}});
  await j('DELETE','/users/'+u.json.id,{token}); // desactivar
  const relogin=await j('POST','/auth/login',{raw:{email:u.json.email,password:'clave123'}});
  console.log('USR-07 confirmación login usuario desactivado:',relogin.status,'(esperado 401)');
})();