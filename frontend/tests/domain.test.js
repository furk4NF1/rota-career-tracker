import test from 'node:test';
import assert from 'node:assert/strict';
import {filterApplications,upcomingInterviews,toCsv,localDate} from '../src/domain.js';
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
