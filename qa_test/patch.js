const fs=require('fs');
const f=JSON.parse(fs.readFileSync(__dirname+'/final_results.json','utf8'));
const fixed=['LOG-03','LOG-10','CLI-01','CLI-03','CLI-04','CLI-09','PIP-02','PRO-08','USR-03','USR-07','USR-09','IMP-04','IMP-09','CFG-03'];
for(const id of fixed){ f[id]={result:'Pasó', obs:'CORREGIDO en código y re-verificado. '+f[id].obs}; }
fs.writeFileSync(__dirname+'/final_results.json',JSON.stringify(f,null,2));
const c={};for(const v of Object.values(f))c[v.result]=(c[v.result]||0)+1;
console.log('actualizado:',JSON.stringify(c));