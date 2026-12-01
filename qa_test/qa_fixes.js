const BASE=process.env.BASE||'http://localhost:3001/api';
async function j(m,p,{token,raw}={}){const h={};if(token)h.Authorization='Bearer '+token;if(raw!==undefined)h['Content-Type']='application/json';const r=await fetch(BASE+p,{method:m,headers:h,body:raw!==undefined?JSON.stringify(raw):undefined});let t=await r.text();let x;try{x=JSON.parse(t)}catch{x=t}return{status:r.status,json:x};}
const out=[];
function log(id,ok,ev){out.push({id,result:ok?'RESUELTO':'NO',ev});console.log(`[${ok?'RESUELTO':'NO'}] ${id}: ${ev}`);}
(async()=>{
  const admin=await j('POST','/auth/login',{raw:{email:'admin@royalcrm.com',password:'admin123'}});
  const at=admin.json.accessToken;
  const prods=(await j('GET','/products',{token:at})).json;
  global.__ctx={j,at,prods,adminId:admin.json.user.id,out,log};

  const bad=await j('POST','/auth/login',{raw:{email:'admin@royalcrm.com',password:'incorrecta1'}});
  const noex=await j('POST','/auth/login',{raw:{email:'noexiste99@x.com',password:'incorrecta1'}});
  log('LOG-03', bad.json.message===noex.json.message, `msg incorrecta="${bad.json.message}" vs inexistente="${noex.json.message}"`);

  const regNoAuth=await j('POST','/auth/register',{raw:{fullName:'Hack',email:'hack'+Date.now()+'@x.com',password:'123456',role:'admin'}});
  const regAdmin=await j('POST','/auth/register',{token:at,raw:{fullName:'Reg QA',email:'reg'+Date.now()+'@x.com',password:'123456',role:'admin'}});
  const log10 = regNoAuth.status===401 && regAdmin.status===201 && regAdmin.json.user.role==='vendedor';
  if(regAdmin.json?.user?.id) await j('DELETE','/users/'+regAdmin.json.user.id,{token:at});
  log('LOG-10', log10, `register sin token=${regNoAuth.status} (401); con admin pidió admin -> role=${regAdmin.json?.user?.role}`);

  const c=await j('POST','/customers',{token:at,raw:{fullName:'Fix CLI QA '+Date.now()}});
  const st=(await j('GET','/statuses',{token:at})).json;
  const pc=st.find(s=>s.name==='Por contactar');
  const inPipe=(await j('GET','/customers?statusId='+pc.id,{token:at})).json||[];
  log('CLI-01', !!c.json.statusId, `nuevo cliente statusId=${c.json.statusId}`);
  log('PIP-02', inPipe.some(x=>x.id===c.json.id), `aparece en "Por contactar"`);
  if(c.json?.id) await j('DELETE','/customers/'+c.json.id,{token:at});

  const cEmpty=await j('POST','/customers',{token:at,raw:{fullName:'',email:'a@b.com'}});
  const cPhone=await j('POST','/customers',{token:at,raw:{fullName:'Valido QA',phone:'abc123'}});
  log('CLI-03', cEmpty.status===400 && cPhone.status===400, `nombre vacío=${cEmpty.status}; teléfono letras=${cPhone.status}`);

  const dupEmail='dupfix'+Date.now()+'@x.com';
  const d1=await j('POST','/customers',{token:at,raw:{fullName:'Dup A',email:dupEmail}});
  const d2=await j('POST','/customers',{token:at,raw:{fullName:'Dup B',email:dupEmail}});
  log('CLI-04', d1.status===201 && d2.status===409, `primero=${d1.status}, duplicado=${d2.status} (409)`);
  if(d1.json?.id) await j('DELETE','/customers/'+d1.json.id,{token:at});

  const cc=await j('POST','/customers',{token:at,raw:{fullName:'ConCot QA '+Date.now()}});
  const qc=await j('POST','/quotes',{token:at,raw:{customerId:cc.json.id,title:'fix',items:[{productId:prods[0].id,quantity:1,unitPrice:100}]}});
  const delC=await j('DELETE','/customers/'+cc.json.id,{token:at});
  log('CLI-09', delC.status===409, `eliminar cliente con cotización=${delC.status} msg="${delC.json?.message}"`);
  await j('DELETE','/quotes/'+qc.json.id,{token:at});
  await j('DELETE','/customers/'+cc.json.id,{token:at});

  require('./qa_fixes2.js');
})();