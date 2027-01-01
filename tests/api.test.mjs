import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn,execFileSync} from 'node:child_process';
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
      const create=await call('/applications','POST',valid);assert.equal(create.status,201,JSON.stringify(create.body));app=create.body;assert.equal(app.demo,false);
      const update=await call(`/applications/${app.id}`,'PUT',{...valid,company:'Güncel Firma',version:app.version});assert.equal(update.status,200);assert.ok(update.body.version>app.version);
      assert.equal((await call(`/applications/${app.id}`,'PUT',{...valid,version:app.version})).status,409);app=update.body;
      const patch=await call(`/applications/${app.id}/status`,'PATCH',{status:'INTERVIEW',version:app.version});assert.equal(patch.status,200);app=patch.body;
      assert.equal((await call('/examples','POST')).status,409);
    });
    await t.test('creates an honest timeline and tracks both status update paths without duplicates',async()=>{
      let detail=(await call(`/applications/${app.id}`)).body;
      assert.deepEqual(detail.events.map(e=>e.kind),['STATUS_CHANGED','CREATED']);
      assert.equal(detail.events[0].fromStatus,'APPLIED');assert.equal(detail.events[0].toStatus,'INTERVIEW');
      assert.equal(detail.events[1].toStatus,'APPLIED');
      const same=await call(`/applications/${app.id}/status`,'PATCH',{status:app.status,version:app.version});
      assert.equal(same.status,200);assert.equal(same.body.version,app.version);
      assert.equal((await call(`/applications/${app.id}`)).body.events.length,2);
      const before=app.version;
      const changed=await call(`/applications/${app.id}`,'PUT',{...app,status:'OFFER'});assert.equal(changed.status,200);app=changed.body;
      assert.equal((await call(`/applications/${app.id}/status`,'PATCH',{status:'REJECTED',version:before})).status,409);
      detail=(await call(`/applications/${app.id}`)).body;assert.equal(detail.events.length,3);assert.equal(detail.events[0].toStatus,'OFFER');
      app=(await call(`/applications/${app.id}/status`,'PATCH',{status:'INTERVIEW',version:app.version})).body;
      assert.equal((await call('/applications/999999')).status,404);
    });
    await t.test('upgrades the previous table layout without changing existing applications',async()=>{
      await stop();
      // Reproduce the previous schema only in this test's disposable database.
      const h2=execFileSync('jar',['tf',jar],{encoding:'utf8'}).split(/\r?\n/).find(line=>/^BOOT-INF\/lib\/h2-[\w.\-]+\.jar$/.test(line));
      assert.ok(h2,'packaged H2 dependency');
      execFileSync('jar',['xf',jar,h2],{cwd:dir});
      const output=execFileSync('java',['-cp',join(dir,h2),'org.h2.tools.Shell','-url','jdbc:h2:file:./data/rota','-user','sa','-password','','-sql','DROP TABLE preparation_questions; DROP TABLE preparation_tasks; DROP TABLE interview_preparations; DROP TABLE application_events; ALTER TABLE applications DROP COLUMN follow_up_on; ALTER TABLE applications DROP COLUMN follow_up_note; ALTER TABLE applications DROP COLUMN follow_up_done;'],{cwd:dir,encoding:'utf8'});
      assert.ok(!output.includes('Error:'),output);
      await start();
      const rows=(await call('/applications')).body;
      assert.equal(rows.length,1);assert.equal(rows[0].id,app.id);assert.equal(rows[0].company,'Güncel Firma');assert.equal(rows[0].notes,'Deneme');assert.equal(rows[0].version,app.version);
      assert.equal(rows[0].followUpOn,null);assert.equal(rows[0].followUpNote,'');assert.equal(rows[0].followUpDone,false);
      const history=(await call(`/applications/${app.id}`)).body.events;
      assert.equal(history.length,1);assert.equal(history[0].kind,'SNAPSHOT');assert.equal(history[0].toStatus,'INTERVIEW');assert.equal(history[0].fromStatus,null);
    });
    await t.test('follow-up validates scheduling, completes and reopens with version checks',async()=>{
      const endpoint=`/applications/${app.id}/follow-up`;
      assert.equal((await call(endpoint,'PATCH',{completed:true,version:app.version})).status,400);
      assert.equal((await call('/applications','POST',{...valid,followUpNote:'Send portfolio'})).status,400);
      assert.equal((await call('/applications','POST',{...valid,followUpDone:true})).status,400);
      assert.equal((await call('/applications','POST',{...valid,followUpOn:'2026-12-31',followUpNote:'x'.repeat(241)})).status,400);
      const scheduled=await call(`/applications/${app.id}`,'PUT',{...app,followUpOn:'2026-12-31',followUpNote:'  Send portfolio  ',followUpDone:false});
      assert.equal(scheduled.status,200);app=scheduled.body;assert.equal(app.followUpNote,'Send portfolio');
      const oldVersion=app.version;
      assert.equal((await call(endpoint,'PATCH',{completed:true,version:app.version},{Origin:'https://evil.example'})).status,403);
      assert.equal((await call(endpoint,'PATCH',{completed:true})).status,400);
      const done=await call(endpoint,'PATCH',{completed:true,version:app.version});assert.equal(done.status,200);app=done.body;assert.equal(app.followUpDone,true);assert.equal(app.status,'INTERVIEW');
      assert.equal((await call(endpoint,'PATCH',{completed:false,version:oldVersion})).status,409);
      const reopened=await call(endpoint,'PATCH',{completed:false,version:app.version});assert.equal(reopened.status,200);app=reopened.body;assert.equal(app.followUpDone,false);
    });
    let savedNoteId;
    await t.test('dated notes validate input, protect versions and keep automatic history immutable',async()=>{
      const endpoint=`/applications/${app.id}/notes`;
      const before=(await call(`/applications/${app.id}`)).body.events.length;
      for(const body of ['', '   ', 'x'.repeat(2001)])assert.equal((await call(endpoint,'POST',{body,version:app.version})).status,400);
      assert.equal((await call(endpoint,'POST',{body:'note'})).status,400);
      assert.equal((await call(endpoint,'POST',{body:'note',version:app.version},{Origin:'https://evil.example'})).status,403);
      const stale=app.version;
      const added=await call(endpoint,'POST',{body:'  İK ile görüşüldü.\n<script>alert(1)</script>  ',version:app.version});
      assert.equal(added.status,201);app=added.body.application;
      assert.equal(added.body.events.length,before+1);savedNoteId=added.body.events[0].id;
      assert.equal(added.body.events[0].body,'İK ile görüşüldü.\n<script>alert(1)</script>');assert.ok(added.body.events[0].createdAt);
      assert.equal((await call(endpoint,'POST',{body:'stale',version:stale})).status,409);
      assert.equal((await call(`${endpoint}/${savedNoteId}?version=${stale}`,'DELETE')).status,409);
      const automatic=added.body.events.find(e=>e.kind==='SNAPSHOT');
      assert.equal((await call(`${endpoint}/${automatic.id}?version=${app.version}`,'DELETE')).status,400);
      const other=(await call('/applications','POST',valid)).body;
      assert.equal((await call(`/applications/${other.id}/notes/${savedNoteId}?version=${other.version}`,'DELETE')).status,404);
      assert.equal((await call(`/applications/${other.id}?version=${other.version}`,'DELETE')).status,204);
      // Competing updates using one version must yield one note and one conflict.
      const responses=await Promise.all([call(endpoint,'POST',{body:'parallel A',version:app.version}),call(endpoint,'POST',{body:'parallel B',version:app.version})]);
      assert.deepEqual(responses.map(r=>r.status).sort(),[201,409]);
      const detail=(await call(`/applications/${app.id}`)).body;app=detail.application;assert.equal(detail.events.length,before+2);
      const deleted=await call(`${endpoint}/${detail.events[0].id}?version=${app.version}`,'DELETE');assert.equal(deleted.status,200);app=deleted.body.application;
      assert.equal(deleted.body.events.length,before+1);assert.ok(deleted.body.events.some(e=>e.id===savedNoteId));
    });
    let savedPreparation;
    await t.test('preparation starts empty, validates nested input and remains isolated per application',async()=>{
      const endpoint=`/applications/${app.id}/preparation`;
      const initial=await call(endpoint);assert.equal(initial.status,200);assert.equal(initial.body.application.version,app.version);
      const empty=initial.body.preparation;
      assert.deepEqual(empty.completedTasks,[]);assert.deepEqual(empty.questions,[]);assert.equal(empty.toImprove,'');
      const draft={...empty,completedTasks:['COMPANY','ROLE'],questions:[{question:'  Bir projeni anlat  ',answer:'  React ve Java ile geliştirdim.\n<script>literal</script>  '}],askedQuestions:'API tasarımı',wentWell:'Projeyi anlattım',toImprove:'SQL pratiği'};
      for(const invalid of [
        {...draft,version:null}, {...draft,completedTasks:['INVALID']}, {...draft,completedTasks:[null]},
        {...draft,questions:[null]}, {...draft,questions:[{question:'   ',answer:''}]},
        {...draft,questions:[{question:'x'.repeat(301),answer:''}]}, {...draft,questions:[{question:'q',answer:'x'.repeat(2001)}]},
        {...draft,questions:Array.from({length:13},()=>({question:'q',answer:''}))}, {...draft,toImprove:'x'.repeat(3001)}
      ])assert.equal((await call(endpoint,'PUT',invalid)).status,400);
      assert.equal((await call(endpoint,'PUT',draft,{'X-Rota-Client':''})).status,403);
      assert.equal((await call(endpoint,'PUT',draft,{Origin:'https://evil.example'})).status,403);
      assert.equal((await call('/applications/999999/preparation')).status,404);
      assert.equal((await call('/applications/999999/preparation','PUT',draft)).status,404);
      const saved=await call(endpoint,'PUT',draft);assert.equal(saved.status,200,JSON.stringify(saved.body));app=saved.body.application;
      savedPreparation=saved.body.preparation;
      assert.equal(savedPreparation.questions[0].question,'Bir projeni anlat');assert.equal(savedPreparation.questions[0].answer,'React ve Java ile geliştirdim.\n<script>literal</script>');
      assert.equal(app.status,'INTERVIEW');assert.equal(app.notes,'Deneme');assert.ok(app.version>empty.version);
      assert.equal((await call(endpoint,'PUT',draft)).status,409);
      const other=(await call('/applications','POST',valid)).body;
      assert.deepEqual((await call(`/applications/${other.id}/preparation`)).body.preparation.questions,[]);
      assert.equal((await call(`/applications/${other.id}?version=${other.version}`,'DELETE')).status,204);
    });
    await t.test('preparation edits replace questions and simultaneous saves cannot overwrite each other',async()=>{
      const endpoint=`/applications/${app.id}/preparation`;
      const two={...savedPreparation,questions:[{question:'First',answer:'one'},{question:'Second',answer:'two'}]};
      let result=await call(endpoint,'PUT',two);assert.equal(result.status,200);app=result.body.application;savedPreparation=result.body.preparation;
      result=await call(endpoint,'PUT',{...savedPreparation,completedTasks:['PORTFOLIO'],questions:[{question:'Second updated',answer:'updated'}]});
      assert.equal(result.status,200);app=result.body.application;savedPreparation=result.body.preparation;
      assert.deepEqual(savedPreparation.completedTasks,['PORTFOLIO']);assert.equal(savedPreparation.questions.length,1);assert.equal(savedPreparation.questions[0].answer,'updated');
      const responses=await Promise.all(['A','B'].map(value=>call(endpoint,'PUT',{...savedPreparation,wentWell:value})));
      assert.deepEqual(responses.map(r=>r.status).sort(),[200,409]);
      const winner=responses.find(r=>r.status===200).body;
      const current=(await call(endpoint)).body;
      assert.deepEqual(current.preparation,winner.preparation);app=current.application;savedPreparation=current.preparation;
    });
    await t.test('records and follow-ups survive a server restart',async()=>{await stop();await start();const rows=(await call('/applications')).body;assert.equal(rows.length,1);assert.equal(rows[0].company,'Güncel Firma');assert.equal(rows[0].status,'INTERVIEW');assert.equal(rows[0].followUpOn,'2026-12-31');assert.equal(rows[0].followUpNote,'Send portfolio');assert.equal(rows[0].followUpDone,false);const detail=(await call(`/applications/${app.id}`)).body;assert.equal(detail.events.filter(e=>e.kind==='SNAPSHOT').length,1);assert.ok(detail.events.some(e=>e.id===savedNoteId&&e.kind==='NOTE'));assert.deepEqual((await call(`/applications/${app.id}/preparation`)).body.preparation,savedPreparation);});
    await t.test('clearing a follow-up leaves application details intact',async()=>{
      const cleared=await call(`/applications/${app.id}`,'PUT',{...app,followUpOn:null,followUpNote:'',followUpDone:false});assert.equal(cleared.status,200);app=cleared.body;
      assert.equal(app.followUpOn,null);assert.equal(app.followUpNote,'');assert.equal(app.company,'Güncel Firma');assert.equal(app.notes,'Deneme');
    });
    await t.test('delete enforces version and returns not-found for missing records',async()=>{
      assert.equal((await call(`/applications/${app.id}?version=0`,'DELETE')).status,409);
      assert.equal((await call(`/applications/${app.id}?version=${app.version}`,'DELETE')).status,204);
      assert.equal((await call(`/applications/${app.id}?version=${app.version}`,'DELETE')).status,404);
      assert.equal((await call(`/applications/${app.id}`)).status,404);
    });
    await t.test('demo reset removes only example records',async()=>{
      const demo=await call('/examples','POST');assert.equal(demo.status,200);assert.equal(demo.body.length,6);assert.ok(demo.body.every(a=>a.demo));
      const demoApp=demo.body[0];const prep=(await call(`/applications/${demoApp.id}/preparation`)).body.preparation;
      assert.equal((await call(`/applications/${demoApp.id}/preparation`,'PUT',{...prep,questions:[{question:'demo',answer:'demo'}],completedTasks:['ROLE']})).status,200);
      assert.equal((await call('/applications','POST',valid)).status,201);
      assert.equal((await call('/examples','DELETE')).status,204);
      const rows=(await call('/applications')).body;assert.equal(rows.length,1);assert.equal(rows[0].demo,false);
    });
  }finally{await stop();await rm(dir,{recursive:true,force:true});}
});
