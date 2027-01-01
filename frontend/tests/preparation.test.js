import test from 'node:test';
import assert from 'node:assert/strict';
import {preparationTasks,preparationProgress,preparationSnapshot} from '../src/preparation.js';

test('preparation progress handles empty, partial, full and duplicate checklists',()=>{
  assert.deepEqual(preparationProgress(),{done:0,total:5,percent:0});
  assert.equal(preparationProgress(['COMPANY','ROLE']).percent,40);
  assert.equal(preparationProgress(['COMPANY','COMPANY','unexpected']).percent,20);
  assert.equal(preparationProgress(preparationTasks.map(([key])=>key)).percent,100);
});
test('dirty comparison ignores checklist ordering but preserves question edits and order',()=>{
  const first={version:3,completedTasks:['COMPANY','ROLE'],questions:[{question:'Q1',answer:'A1'},{question:'Q2',answer:''}],askedQuestions:'',wentWell:'',toImprove:''};
  assert.equal(preparationSnapshot(first),preparationSnapshot({...first,completedTasks:['ROLE','COMPANY']}));
  assert.notEqual(preparationSnapshot(first),preparationSnapshot({...first,questions:[...first.questions].reverse()}));
  assert.notEqual(preparationSnapshot(first),preparationSnapshot({...first,toImprove:'SQL'}));
  assert.deepEqual(first.completedTasks,['COMPANY','ROLE']);
});
