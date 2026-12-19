import { strict as assert } from 'node:assert';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { AccountInvitation } from '../src/components/AccountInvitation';
import { classifySearches, activityAfter } from '../src/app/analytics/search-visits';
import { QuietSearchList, SearchList } from '../src/app/analytics/fresh';
import type { StudyData } from '../src/app/analytics/data';

const concept = { mode:'ask', q:'What does “Central Authority” mean in Center Study?', mine:false, auto:false, t:300, sid:'one' };
const keyword = { ...concept, mode:'keyword', q:'aspiration', sid:'two' };
const visit = { id:'two', sid:'two', kind:'live' as const, human:true, mine:false, crawler:false, start:100, end:200000, events:[] };

test('only searches with an input signal from the appropriate visit appear in the reader list', () => {
  const results = classifySearches([
    concept, keyword, {...keyword, mine:true}, {...keyword, auto:true}, {...keyword,t:50},
    {...keyword, sid:'three'}, {...keyword, sid:'four'}, {...concept, input:true}, {...keyword, sid:undefined},
  ],[visit, {...visit,sid:'three',crawler:true},{...visit,sid:'four',mine:true}]);
  assert.deepEqual(results.map(x=>x.reader),[false,true,false,false,false,false,false,true,false]);
  assert.equal(results[7].term,'Central Authority');
  assert.equal(results[1].term,undefined);
  assert.equal(activityAfter(10),'');
  assert.equal(activityAfter(5100),'5s later');
});

test('unconfirmed visits remain in the full log and concept explanations have their own label', () => {
  const rows=[concept,keyword,{...concept,sid:'fresh',input:true,q:'What does “The Sign” mean in Center Study?'}];
  const data={ allSessions:[visit] } as unknown as StudyData;
  const summary=renderToStaticMarkup(createElement(QuietSearchList,{rows,data}));
  assert.doesNotMatch(summary,/Central Authority|>left</);
  assert.match(summary,/aspiration/);
  assert.match(summary,/The Sign/);
  assert.match(summary,/concept explanation/);
  const full=renderToStaticMarkup(createElement(SearchList,{rows,data}));
  assert.match(full,/Central Authority/);
  assert.match(full,/unconfirmed/);
  assert.match(full,/Concept/);
});

test('the account invitation is guest-only, keeps Google explicit and returns to passage import', () => {
  const next='/my-study?tab=passages';
  const user={id:'a',username:null,email:'',name:'',picture:null};
  for (const home of [true,false]) {
    const view=(configured:boolean, signedIn:boolean)=>renderToStaticMarkup(createElement(AccountInvitation,{
      next, home, account:{configured, user:signedIn?user:null},
    }));
    assert.equal(view(true,true),'');
    assert.equal(view(false,false),'');
    const guest=view(true,false);
    assert.ok(guest.includes('Continue with Google'));
    assert.ok(guest.includes('/api/auth/google?next='+encodeURIComponent(next)));
    assert.ok(guest.includes('sync saved passages'));
    assert.equal(guest.includes('Dismiss account invitation'),home);
  }
});
