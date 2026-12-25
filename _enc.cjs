const fs=require('fs'); 
const s=fs.readFileSync(process.argv[2],'utf8'); 
const lines=s.split('\n'); 
const line=lines[Number(process.argv[3])-1]; 
const codes=[]; 
for(const ch of line){codes.push(ch.codePointAt(0));} 
console.log(codes.join(',')); 
