const BASE=process.env.BASE||'http://localhost:3001/api';
async function j(m,p,{token,raw}={}){const h={};if(token)h.Authorization='Bearer '+token;if(raw!==undefined)h['Content-Type']='application/json';const r=await fetch(BASE+p,{method:m,headers:h,body:raw!==undefined?JSON.stringify(raw):undefined});let t=await r.text();let x;try{x=JSON.parse(t)}catch{x=t}return{status:r.status,json:x};}
(async()=>{
  const at=(await j('POST','/auth/login',{raw:{email:'admin@royalcrm.com',password:'admin123'}})).json.accessToken;
  const P=(n,ok,ev)=>console.log(`[${ok?'OK':'!!'}] ${n}: ${ev}`);
  // mayús/minus/acentos
  const c1=await j('POST','/customers',{token:at,raw:{fullName:'JUAN PÉREZ Ñoño 😀',email:'Test@Correo.COM',phone:'+57 (300) 123-4567'}});
  P('Cliente mayús/acentos/emoji', c1.status===201, `status=${c1.status} fullName="${c1.json?.fullName}" email="${c1.json?.email}" phone="${c1.json?.phone}"`);
  if(c1.json?.id) await j('DELETE','/customers/'+c1.json.id,{token:at});
  // teléfono con letras (backend)
  const c2=await j('POST','/customers',{token:at,raw:{fullName:'Tel Letras',phone:'abc123'}});
  P('Teléfono con letras rechazado', c2.status===400, `status=${c2.status}`);
  // email mayús duplicado (case-insensitive?)
  const e='CaseTest@X.com';
  const e1=await j('POST','/customers',{token:at,raw:{fullName:'Case A',email:e}});
  const e2=await j('POST','/customers',{token:at,raw:{fullName:'Case B',email:e.toLowerCase()}});
  P('Email duplicado (mayús vs minús)', e2.status===409, `primero=${e1.status} segundo(minús)=${e2.status}`);
  if(e1.json?.id) await j('DELETE','/customers/'+e1.json.id,{token:at});
  // producto: positions con letras / decimal / negativo
  const pLet=await j('POST','/products',{token:at,raw:{name:'P',model:'P',basePrice:100,positions:'abc'}});
  const pDec=await j('POST','/products',{token:at,raw:{name:'P',model:'P',basePrice:100,positions:2.5}});
  const pNeg=await j('POST','/products',{token:at,raw:{name:'P',model:'P',basePrice:100,positions:-3}});
  const pZero=await j('POST','/products',{token:at,raw:{name:'P',model:'P',basePrice:100,positions:0}});
  P('Producto positions inválidas', pLet.status===400&&pDec.status===400&&pNeg.status===400&&pZero.status===400, `letras=${pLet.status} decimal=${pDec.status} negativo=${pNeg.status} cero=${pZero.status}`);
  const pPriceLet=await j('POST','/products',{token:at,raw:{name:'P',model:'P',basePrice:'abc'}});
  P('Producto precio con letras', pPriceLet.status===400, `status=${pPriceLet.status}`);
  const pOk=await j('POST','/products',{token:at,raw:{name:'Prod Ok',model:'OK',basePrice:1234567,positions:8,diameterCm:200.5,category:'ruleta'}});
  P('Producto válido (positions/diametro decimal)', pOk.status===201, `status=${pOk.status} positions=${pOk.json?.positions} diametro=${pOk.json?.diameterCm}`);
  if(pOk.json?.id) await j('DELETE','/products/'+pOk.json.id,{token:at});
  // usuario contraseña corta / email inválido
  const uShort=await j('POST','/users',{token:at,raw:{fullName:'U',email:'u1@x.com',password:'123'}});
  const uBadEmail=await j('POST','/users',{token:at,raw:{fullName:'U',email:'abc',password:'123456'}});
  P('Usuario contraseña corta / email inválido', uShort.status===400&&uBadEmail.status===400, `pwd corta=${uShort.status} email malo=${uBadEmail.status}`);
})();