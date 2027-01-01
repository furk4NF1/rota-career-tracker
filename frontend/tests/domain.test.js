import test from 'node:test';
import assert from 'node:assert/strict';
import {filterApplications,upcomingInterviews,toCsv,localDate,followUps,followUpBucket,eventTitle} from '../src/domain.js';
const base={company:'İzmir Yazılım',position:'React Stajyeri',location:'İzmir',notes:'SQL pratiği',status:'INTERVIEW',jobType:'INTERNSHIP',workMode:'HYBRID',appliedOn:'2026-12-20',interviewAt:'2026-12-28T14:30',link:''};
test('search handles Turkish characters and combines filters',()=>{
  assert.equal(filterApplications([base],'izmir','INTERVIEW','INTERNSHIP').length,1);
  assert.equal(filterApplications([base],'sql','','').length,1);
  assert.equal(filterApplications([base],'izmir','OFFER','').length,0);
});
test('upcoming interviews exclude past dates and other stages, sorted soonest first',()=>{
  const rows=[base,{...base,company:'Earlier',interviewAt:'2026-12-27T14:00'},{...base,status:'REJECTED'},{...base,interviewAt:'2026-12-24T12:00'},{...base,interviewAt:null}];
  assert.deepEqual(upcomingInterviews(rows,new Date('2026-12-26T12:00')).map(a=>a.company),['Earlier','İzmir Yazılım']);
});
test('CSV escapes quotes, preserves multiline fields and neutralizes formulas',()=>{
  const csv=toCsv([{...base,company:'=1+1',notes:'"Görüşme";\nyeni satır'}]);
  assert.ok(csv.startsWith('\uFEFF'));assert.ok(csv.includes('"\'=1+1"'));assert.ok(csv.includes('""Görüşme"";\nyeni satır'));
});
test('date values use local calendar components',()=>assert.equal(localDate(new Date(2026,0,2,0,15)),'2026-01-02'));

test('follow-ups use calendar dates, completed items stay completed and unscheduled items are excluded',()=>{
  const rows=[{...base,id:1,followUpOn:'2027-01-01'}, {...base,id:2,followUpOn:'2026-12-31'}, {...base,id:3,followUpOn:'2026-12-30'}, {...base,id:4,followUpOn:'2026-01-01',followUpDone:true}, {...base,id:5,followUpOn:null}];
  const groups=followUps(rows,'2026-12-31');
  assert.deepEqual(Object.fromEntries(Object.entries(groups).map(([key,list])=>[key,list.map(a=>a.id)])),{overdue:[3],today:[2],upcoming:[1],done:[4]});
  assert.equal(followUpBucket(rows[1],'2027-01-01'),'overdue');
  assert.equal(followUpBucket(rows[3],'2027-01-01'),'done');
});
test('follow-ups include explicitly scheduled final-stage applications and sort deterministically without mutating input',()=>{
  const rows=[{...base,id:2,status:'OFFER',company:'Zeta',followUpOn:'2026-12-31'}, {...base,id:1,status:'REJECTED',company:'Atlas',followUpOn:'2026-12-31'}, {...base,id:3,followUpOn:'2026-12-30'}];
  assert.deepEqual(followUps(rows,'2026-12-29').upcoming.map(a=>a.id),[3,1,2]);
  assert.deepEqual(rows.map(a=>a.id),[2,1,3]);
});
test('CSV exports follow-up details with formula protection and no status for an unscheduled record',()=>{
  const csv=toCsv([{...base,followUpOn:'2026-12-31',followUpNote:'=HYPERLINK("x")',followUpDone:true}]);
  assert.ok(csv.includes('"Takip tarihi";"Sonraki adım";"Takip durumu"'));
  assert.ok(csv.includes('"2026-12-31";"\'=HYPERLINK(""x"")";"Tamamlandı"'));
  assert.ok(toCsv([base]).endsWith(';"";"";""'));
});

// Imported records must never be presented as newly applied or as reconstructed history.
test('timeline distinguishes imported snapshots, new records, status changes and notes',()=>{
  assert.equal(eventTitle({kind:'SNAPSHOT',toStatus:'INTERVIEW'}),'Geçmiş takibi başladı · Görüşme');
  assert.equal(eventTitle({kind:'CREATED',toStatus:'SAVED'}),'Rota’ya eklendi · Kaydedildi');
  assert.equal(eventTitle({kind:'STATUS_CHANGED',fromStatus:'OFFER',toStatus:'APPLIED'}),'Teklif → Başvuruldu');
  assert.equal(eventTitle({kind:'NOTE',body:'<script>'}),'Gelişme notu');
});
