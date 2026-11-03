const fs=require('fs'); 
const raw=fs.readFileSync(process.argv[2],'utf8'); 
const crlf=raw.split('\r\n').length-1; 
const lf=raw.split('\n').length-1-crlf; 
console.log(process.argv[2]+' CRLF='+crlf+' bareLF='+lf); 
