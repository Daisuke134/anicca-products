import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
const html=readFileSync(new URL('../public/let-go/index.html',import.meta.url),'utf8')
function visit(search) {
 const el={buy:{},order:{},download:{},message:{}}
 const location={search}
 runInNewContext(html.match(/<script id="sale">([\s\S]*?)<\/script>/)[1],{location,document:{getElementById:id=>el[id]},URLSearchParams,history:{replaceState(){}},fetch:async(path,options)=>{
 assert.equal(path,'/.netlify/functions/checkout')
 assert.equal(JSON.parse(options.body).product,'let_go_offline')
 return {ok:true,json:async()=>({url:'https://checkout.stripe.com/c/pay/test'})}
 }})
 return {el,location}
}
test('決済へ進む。キャンセル・不正なIDで取得リンクを作らない',async()=>{
 const {el,location}=visit('?cancel=1')
 assert.ok(!el.download.href)
 await el.buy.onclick()
 assert.equal(location.href,'https://checkout.stripe.com/c/pay/test')
 assert.ok(!visit('?success=1&session_id=other').el.download.href)
})
test('完了時は再購入を防ぎ、注文を検証する関数にだけ渡す',()=>{
 const {el}=visit('?success=1&session_id=cs_live_ABC123')
 assert.equal(el.download.href,'/.netlify/functions/let-go-download?session_id=cs_live_ABC123')
 assert.ok(el.buy.hidden)
})
