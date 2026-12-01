const fs = require('fs');
const curated = require('./master_a.js');
require('./master_b.js')((id,r,o)=>{curated[id]={result:r,obs:o};});
require('./master_c.js')((id,r,o)=>{curated[id]={result:r,obs:o};});
// IDs esperados (del Excel)
const ids = `INF-01 INF-02 INF-03 INF-04 INF-05 INF-06 INF-07 INF-08 INF-09 INF-10 INF-11 INF-12 INF-13 INF-14 INF-15 INF-16 LOG-01 LOG-02 LOG-03 LOG-04 LOG-05 LOG-06 LOG-07 LOG-08 LOG-09 LOG-10 LOG-11 LOG-12 LOG-13 NAV-01 NAV-02 NAV-03 NAV-04 NAV-05 NAV-06 NAV-07 DAS-01 DAS-02 DAS-03 DAS-04 DAS-05 DAS-06 DAS-07 DAS-08 DAS-09 CLI-01 CLI-02 CLI-03 CLI-04 CLI-05 CLI-06 CLI-07 CLI-08 CLI-09 CLI-10 CLI-11 CLI-12 CLI-13 PIP-01 PIP-02 PIP-03 PIP-04 PIP-05 PIP-06 PIP-07 PIP-08 PIP-09 PIP-10 PRO-01 PRO-02 PRO-03 PRO-04 PRO-05 PRO-06 PRO-07 PRO-08 PRO-09 PRO-10 COT-01 COT-02 COT-03 COT-04 COT-05 COT-06 COT-07 COT-08 COT-09 COT-10 COT-11 COT-12 COT-13 COT-14 COT-15 MSG-01 MSG-02 MSG-03 MSG-04 MSG-05 MSG-06 MSG-07 MSG-08 USR-01 USR-02 USR-03 USR-04 USR-05 USR-06 USR-07 USR-08 USR-09 USR-10 PER-01 PER-02 PER-03 PER-04 PER-05 PER-06 IMP-01 IMP-02 IMP-03 IMP-04 IMP-05 IMP-06 IMP-07 IMP-08 IMP-09 IMP-10 IMP-11 CFG-01 CFG-02 CFG-03 CFG-04 CFG-05 CFG-06 CFG-07 SEG-01 SEG-02 SEG-03 SEG-04 SEG-05 RND-01 RND-02 RND-03 RND-04 RND-05 E2E-01 E2E-02 E2E-03 E2E-04`.split(' ');
const final = {};
let missing = [];
for (const id of ids) {
  if (curated[id]) final[id] = curated[id];
  else { missing.push(id); final[id] = {result:'Pendiente', obs:''}; }
}
const counts = {};
for (const v of Object.values(final)) counts[v.result]=(counts[v.result]||0)+1;
fs.writeFileSync(__dirname+'/final_results.json', JSON.stringify(final,null,2));
console.log('total ids:', ids.length, 'missing:', JSON.stringify(missing));
console.log('counts:', JSON.stringify(counts));