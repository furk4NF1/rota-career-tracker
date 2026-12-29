import {cpSync,rmSync,mkdirSync,existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const source=fileURLToPath(new URL('../frontend/dist/',import.meta.url));
const target=fileURLToPath(new URL('../backend/target/classes/static/',import.meta.url));
if(!existsSync(source))throw new Error('Önce frontend klasöründe npm run build çalıştırın.');
// This directory contains generated frontend assets only.
rmSync(target,{recursive:true,force:true});mkdirSync(target,{recursive:true});cpSync(source,target,{recursive:true});
console.log('React derlemesi Java uygulamasına eklendi.');
