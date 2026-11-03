const fs=require('fs'); 
let buf=''; 
process.stdin.setEncoding('utf8'); 
process.stdin.on('data',chunk=>{ 
buf+=chunk; 
const i=buf.indexOf('__E__'); 
if(i!==-1){ 
fs.writeFileSync(process.argv[2],buf.slice(0,i)); 
console.log('WROTE '+process.argv[2]+' bytes='+i); 
process.exit(0); 
} 
}); 
