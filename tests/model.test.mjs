import test from 'node:test';
import assert from 'node:assert/strict';
import {addLink,addPerson,decode,emptyGenogram,movePerson,removePerson} from '../src/features/genogram/model.ts';

const fixture = () => ['Maya','Noor','Luca'].reduce((g,n,i)=>addPerson(g,String(i),n),emptyGenogram());
test('position, stable ID, and relationship survive serialization',()=>{
  const graph = addLink(movePerson(fixture(),'0',345,543),'0','1','parent');
  assert.deepEqual(decode(JSON.stringify(graph)),graph);
});
test('rejects self links, missing people, reverse partner duplicates, and ancestry cycles',()=>{
  const graph = addLink(addLink(fixture(),'0','1','parent'),'1','2','parent');
  assert.throws(()=>addLink(graph,'2','0','parent'),/ancestor/);
  assert.throws(()=>addLink(graph,'0','0','parent'),/different/);
  assert.throws(()=>addLink(graph,'0','9','parent'),/different/);
  assert.throws(()=>addLink(addLink(graph,'0','1','partner'),'1','0','partner'),/exists/);
  assert.throws(()=>decode('{"version": 9, "people": [], "links": []}'),/Invalid/);
});
test('removing a person removes only links touching that person',()=>{
  const graph=addLink(addLink(fixture(),'0','1','parent'),'1','2','parent');
  const next=removePerson(graph,'0');
  assert.deepEqual(next.people.map(p=>p.id),['1','2']);
  assert.deepEqual(next.links,[{from:'1',to:'2',kind:'parent'}]);
});
