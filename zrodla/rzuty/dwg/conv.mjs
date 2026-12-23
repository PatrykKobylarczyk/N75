import {LibreDwg,Dwg_File_Type} from '@mlightcad/libredwg-web';import fs from 'fs';
const L=await LibreDwg.create();
for(const n of process.argv.slice(2)){
 const b=fs.readFileSync(n+'.dwg');const d=L.dwg_read_data(b.buffer.slice(b.byteOffset,b.byteOffset+b.length),Dwg_File_Type.DWG);
 const db=L.convert(d);L.dwg_free(d);
 fs.writeFileSync(n+'.json',JSON.stringify(db,(k,v)=>typeof v==='bigint'?Number(v):v));
 const c={};db.entities.forEach(e=>{const k=e.layer+'|'+e.type;c[k]=(c[k]||0)+1});
 console.log(n,db.entities.length,Object.keys(db.tables),db.tables.BLOCK_RECORD?.entries.length);
 console.log(Object.entries(c).sort((a,b)=>b[1]-a[1]).slice(0,90).map(x=>x.join(':')).join('; '));
}
