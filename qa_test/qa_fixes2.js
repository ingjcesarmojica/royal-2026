const {j,at,prods,out,log}=global.__ctx;
(async()=>{
  const pc=await j('POST','/customers',{token:at,raw:{fullName:'ProdCot QA '+Date.now()}});
  const pr=await j('POST','/products',{token:at,raw:{name:'ProdFix QA',model:'PF'+Date.now(),basePrice:1000,category:'ruleta'}});
  const qp=await j('POST','/quotes',{token:at,raw:{customerId:pc.json.id,title:'qp',items:[{productId:pr.json.id,quantity:1,unitPrice:100}]}});
  const delP=await j('DELETE','/products/'+pr.json.id,{token:at});
  log('PRO-08', delP.status===409, `eliminar producto usado=${delP.status} msg="${delP.json?.message}"`);
  await j('DELETE','/quotes/'+qp.json.id,{token:at});
  await j('DELETE','/customers/'+pc.json.id,{token:at});

  const uEmail='usrfix'+Date.now()+'@x.com';
  const u1=await j('POST','/users',{token:at,raw:{fullName:'U A',email:uEmail,password:'clave123'}});
  const u2=await j('POST','/users',{token:at,raw:{fullName:'U B',email:uEmail,password:'clave123'}});
  log('USR-03', u1.status===201 && u2.status===409, `primero=${u1.status}, duplicado=${u2.status} (409)`);
  if(u1.json?.id) await j('DELETE','/users/'+u1.json.id,{token:at});

  const u7=await j('POST','/users',{token:at,raw:{fullName:'Desact QA',email:'des'+Date.now()+'@x.com',password:'clave123'}});
  await j('DELETE','/users/'+u7.json.id,{token:at});
  const login7=await j('POST','/auth/login',{raw:{email:u7.json.email,password:'clave123'}});
  log('USR-07', login7.status===401, `login usuario desactivado=${login7.status} (401)`);

  const selfDel=await j('DELETE','/users/'+global.__ctx.adminId,{token:at});
  log('USR-09', selfDel.status===400, `desactivar único admin=${selfDel.status} msg="${selfDel.json?.message}"`);

  const ts=Date.now();
  const imp=await j('POST','/import/csv',{token:at,raw:{fileName:'dup.csv',data:[{n:'Imp A',c:'impdup'+ts+'@x.com'},{n:'Imp A dup',c:'impdup'+ts+'@x.com'}],columnMapping:{fullName:'n',email:'c'}}});
  log('IMP-04', imp.json.errorRows>=1 && imp.json.successRows===1, `import duplicado: success=${imp.json.successRows} errors=${imp.json.errorRows}`);
  const imported=(await j('GET','/customers',{token:at})).json||[];
  const impCust=imported.find(x=>x.email==='impdup'+ts+'@x.com');
  log('IMP-09', !!impCust?.statusId, `importado statusId=${impCust?.statusId}`);
  for(const x of imported){ if(x.email && x.email.startsWith('impdup')) await j('DELETE','/customers/'+x.id,{token:at}); }

  console.log('\n=== RESUMEN FIXES ===');
  const res=out.filter(o=>o.result==='RESUELTO').length;
  console.log(`RESUELTOS ${res}/${out.length}`);
  require('fs').writeFileSync(__dirname+'/fixes_results.json',JSON.stringify(out,null,2));
})();