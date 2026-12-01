const fs = require('fs');
const final = JSON.parse(fs.readFileSync(__dirname+'/final_results.json','utf8'));
const src = process.argv[2];
let xml = fs.readFileSync(src,'utf8');
const RESP = 'QA (API + revisión)';
const FECHA = '2026-11-27';
// defect id por caso Falló
const defMap = {
 'LOG-03':'DEF-01','LOG-10':'DEF-02','CLI-01':'DEF-03','PIP-02':'DEF-03','IMP-09':'DEF-03',
 'CLI-03':'DEF-04','CLI-04':'DEF-05','CLI-09':'DEF-06','PRO-08':'DEF-07','USR-03':'DEF-08',
 'USR-07':'DEF-09','USR-09':'DEF-10','IMP-04':'DEF-11','CFG-03':'DEF-12'
};
function esc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');}
function setCell(xml, ref, value){
  const sMatch = new RegExp('<c r="'+ref+'"([^>]*?)(/>|>(.*?)</c>)').exec(xml);
  if(!sMatch) return xml;
  const attrs = sMatch[1];
  const sAttr = (/s="\d+"/.exec(attrs)||[''])[0];
  const cell = '<c r="'+ref+'" '+sAttr+' t="inlineStr"><is><t xml:space="preserve">'+esc(value)+'</t></is></c>';
  return xml.replace(sMatch[0], cell);
}
for(let r=2;r<=150;r++){
  const idMatch = new RegExp('<c r="A'+r+'"[^>]*><is><t[^>]*>([^<]+)</t>').exec(xml);
  if(!idMatch) continue;
  const id = idMatch[1];
  const rec = final[id];
  if(!rec) continue;
  let j = 'OK';
  if(rec.result==='Falló') j = (defMap[id]||'DEF') + ' | ' + rec.obs;
  else if(rec.result==='N/A') j = 'N/A (no aplica en dev)';
  xml = setCell(xml,'G'+r, rec.result);
  xml = setCell(xml,'H'+r, RESP);
  xml = setCell(xml,'I'+r, FECHA);
  xml = setCell(xml,'J'+r, j);
  xml = setCell(xml,'K'+r, rec.obs);
}
fs.writeFileSync(__dirname+'/sheet2_new.xml', xml, 'utf8');
console.log('sheet2_new.xml escrito, bytes=', xml.length);