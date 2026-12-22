import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
test('river guide compares fictional reductions against waiting in both directions',()=>{
 const page=readFileSync(new URL('../public/let-go/index.html',import.meta.url),'utf8')
 assert.match(page,/架空/)
 assert.match(page,/https:\/\/anicca-let-go.successfulaloes64.chatgpt.site\//)
 const el={play:{value:'1'},wait:{value:'2'},gap:{},explain:{}}
 runInNewContext(page.split('<script id="example">')[1].split('</script>')[0],{document:{getElementById:id=>el[id]}})
 assert.equal(el.gap.textContent,'+1.0')
 el.play.value='2';el.play.oninput();assert.equal(el.gap.textContent,'0.0')
 el.wait.value='1';el.wait.oninput();assert.equal(el.gap.textContent,'-1.0')
})
test('the historical snapshot is distinct from the example and global estimates',()=>{
 const page=readFileSync(new URL('../public/let-go/index.html',import.meta.url),'utf8')
 assert.match(page,/id="observed"[\s\S]*?未計測[\s\S]*?算出不可[\s\S]*?id="compare"/)
 assert.match(page,/gallup.com\/analytics\/349280/)
})
test('the guide separates the optional pond reflection from adult evaluation',()=>{
 const page=readFileSync(new URL('../public/let-go/index.html',import.meta.url),'utf8')
 assert.match(page,/日本語・英語/)
 assert.match(page,/次の章へ · 月の池 →[\s\S]*?6面[\s\S]*?送信も保存もしません/)
 assert.match(page,/振り返り[\s\S]*?別の評価に参加する（英語）[\s\S]*?18歳以上/)
})
