import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const html=readFileSync(new URL('../public/open/index.html',import.meta.url),'utf8');
function display(a,preview){
  const host={};
  const body=html.match(/const renderAniccaProductAnalytics=[\s\S]*?\n\};/)[0];
  vm.runInNewContext(body+'\nrenderAniccaProductAnalytics(a,preview)',{
    a,preview,$:()=>host,esc:String,Date:class extends Date {static now(){return Date.parse('2026-12-17T03:00Z')}}
  });
  return host.innerHTML;
}
const a={status:'ok',app_environment:'production',data_to:'2026-11-16',observed_at:'2026-12-17T02:00Z'};
const p={source:'Mixpanel Segmentation + Activity Feed',data_from:'2026-12-09',data_to:'2026-12-15',observed_at:'2026-12-17T01:00:00Z',views:18};
test('old Export is historical even after a new deploy',()=>{
  assert.match(display(a),/Historical/);
  assert.doesNotMatch(display({...a,data_to:p.data_to}),/Historical/);
  assert.doesNotMatch(display({...a,app_environment:'simulator'}),/Historical/);
});
test('independent total only for a current, safe observation',()=>{
  assert.match(display(a,p),/18 screen views/);
  assert.match(display(a,{...p,views:null}),/withheld/);
  for(const invalid of [{views:3},{views:'<img>'},{source:'unknown'},{data_to:'2026-11-16'},{observed_at:'2027-01-01T00:00:00Z'}]){
    assert.doesNotMatch(display(a,{...p,...invalid}),/Activity Feed|<img>/);
  }
});

import {validateOpenData} from './check-open-data.mjs';
test('reject extra fields, small totals and inconsistent windows before staging',()=>{
  const validate=obs=>validateOpenData(JSON.stringify({summary:{platforms:[]},kpis:[],
    product_analytics:{screen_observation:obs}}),{requireProductAnalytics:false});
  validate(p);
  validate({...p,views:null});
  for(const invalid of [{views:3},{views:-1},{views:10.5},{free_text:'private'},{data_to:'2026-12-16'},
    {observed_at:'invalid'},{source:'Mixpanel Raw Event Export API'}]){
    assert.throws(()=>validate({...p,...invalid}));
  }
});
