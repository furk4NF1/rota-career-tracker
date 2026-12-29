import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {existsSync} from 'node:fs';
const backend=fileURLToPath(new URL('../backend/',import.meta.url));
const jar=fileURLToPath(new URL('../backend/target/career-tracker.jar',import.meta.url));
const url='http://127.0.0.1:8087';
const open=()=>{if(process.platform==='win32')spawn('explorer.exe',[url],{stdio:'ignore'}).unref();else console.log('Tarayıcıda açın: '+url);};
async function healthy(){try{const r=await fetch(url+'/api/health',{signal:AbortSignal.timeout(1000)});return (await r.json()).service==='rota-career-tracker';}catch{return false;}}
if(await healthy()){open();console.log('Rota zaten çalışıyor: '+url);}
else{
  if(!existsSync(jar))throw new Error('Önce Derle.cmd dosyasını çalıştırın.');
  const child=spawn('java',['-jar',jar],{cwd:backend,stdio:'inherit'});
  let stopped=false;
  child.on('error',err=>{stopped=true;console.error('Java başlatılamadı: '+err.message);process.exitCode=1;});
  child.on('exit',code=>{stopped=true;process.exitCode=code||0;});
  process.on('SIGINT',()=>child.kill());
  let ready=false;
  for(let i=0;i<60&&!stopped;i++){if(await healthy()){ready=true;break;}await new Promise(r=>setTimeout(r,1000));}
  if(ready){console.log('\nRota hazır. Bu pencereyi açık tutun. '+url);open();}
  else if(!stopped){console.error('Sunucu zamanında başlamadı. Üstteki hata mesajını kontrol edin.');child.kill();process.exitCode=1;}
}
