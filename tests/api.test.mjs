import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createServer} from 'node:net';
import {get as httpGet} from 'node:http';
const jar=fileURLToPath(new URL('../backend/target/career-tracker.jar',import.meta.url));
test('Java API and persistent database workflow', {timeout:120000},async t=>{
  const dir=await mkdtemp(join(tmpdir(),'rota-api-'));
  const socket=createServer();await new Promise(r=>socket.listen(0,'127.0.0.1',r));const port=socket.address().port;await new Promise(r=>socket.close(r));
  const base=`http://127.0.0.1:${port}`;let child,logs='';
  async function stop(){if(child&&child.exitCode===null){const ended=new Promise(r=>child.once('exit',r));child.kill();await ended;}}
  async function start(){
    logs='';child=spawn('java',['-jar',jar,`--server.port=${port}`,'--spring.datasource.url=jdbc:h2:file:./data/rota;DB_CLOSE_ON_EXIT=FALSE;WRITE_DELAY=0'],{cwd:dir,stdio:['ignore','pipe','pipe']});
    child.stdout.on('data',d=>logs+=d);child.stderr.on('data',d=>logs+=d);
    for(let i=0;i<100;i++){try{const r=await fetch(base+'/api/health');if(r.ok)return;}catch{}if(child.exitCode!==null)throw new Error(logs);await new Promise(r=>setTimeout(r,400));}
    throw new Error('API startup timeout: '+logs);
  }
  const call=async(path,method='GET',body,extra={})=>{
    const response=await fetch(base+'/api'+path,{method,headers:{'Content-Type':'application/json','X-Rota-Client':'web',...extra},body:body===undefined?undefined:JSON.stringify(body)});
    return {status:response.status,body:await response.json().catch(()=>null)};
  };
  const date=new Date();date.setDate(date.getDate()-1);
  const valid={company:'Test Firma',position:'Java Stajyeri',jobType:'INTERNSHIP',workMode:'HYBRID',location:'İzmir',status:'APPLIED',appliedOn:date.toISOString().slice(0,10),interviewAt:null,link:'https://example.com/job',notes:'Deneme',version:null};let app;
  try{
    await start();
    await t.test('starts empty and validates required fields and safe URLs',async()=>{
      assert.deepEqual((await call('/applications')).body,[]);
      assert.equal((await call('/applications','POST',{...valid,company:'  '})).status,400);
      assert.equal((await call('/applications','POST',{...valid,link:'javascript:alert(1)'})).status,400);
      assert.equal((await call('/applications','POST',{...valid,status:'INVALID'})).status,400);
      assert.equal((await call('/applications','POST',{...valid,appliedOn:'2099-01-01'})).status,400);
    });
    await t.test('rejects cross-site writes, missing write headers and untrusted hosts',async()=>{
      assert.equal((await call('/applications','POST',valid,{Origin:'https://evil.example'})).status,403);
      assert.equal((await call('/applications','POST',valid,{'X-Rota-Client':''})).status,403);
      const hostStatus=await new Promise((resolve,reject)=>{const req=httpGet(base+'/api/health',{headers:{Host:'evil.example'}},res=>{res.resume();resolve(res.statusCode);});req.on('error',reject);});
      assert.equal(hostStatus,403);
    });
    await t.test('creates and updates a real record with conflict protection',async()=>{
      const create=await call('/applications','POST',valid);assert.equal(create.status,201);app=create.body;assert.equal(app.demo,false);
      const update=await call(`/applications/${app.id}`,'PUT',{...valid,company:'Güncel Firma',version:app.version});assert.equal(update.status,200);assert.ok(update.body.version>app.version);
      assert.equal((await call(`/applications/${app.id}`,'PUT',{...valid,version:app.version})).status,409);app=update.body;
      const patch=await call(`/applications/${app.id}/status`,'PATCH',{status:'INTERVIEW',version:app.version});assert.equal(patch.status,200);app=patch.body;
      assert.equal((await call('/examples','POST')).status,409);
    });
    await t.test('records survive a server restart',async()=>{await stop();await start();const rows=(await call('/applications')).body;assert.equal(rows.length,1);assert.equal(rows[0].company,'Güncel Firma');assert.equal(rows[0].status,'INTERVIEW');});
    await t.test('delete enforces version and returns not-found for missing records',async()=>{
      assert.equal((await call(`/applications/${app.id}?version=0`,'DELETE')).status,409);
      assert.equal((await call(`/applications/${app.id}?version=${app.version}`,'DELETE')).status,204);
      assert.equal((await call(`/applications/${app.id}?version=${app.version}`,'DELETE')).status,404);
    });
    await t.test('demo reset removes only example records',async()=>{
      const demo=await call('/examples','POST');assert.equal(demo.status,200);assert.equal(demo.body.length,6);assert.ok(demo.body.every(a=>a.demo));
      assert.equal((await call('/applications','POST',valid)).status,201);
      assert.equal((await call('/examples','DELETE')).status,204);
      const rows=(await call('/applications')).body;assert.equal(rows.length,1);assert.equal(rows[0].demo,false);
    });
  }finally{await stop();await rm(dir,{recursive:true,force:true});}
});
