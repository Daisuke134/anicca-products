import { readFileSync } from "node:fs";
import { test } from "node:test";


const expect = (ok, why) => { if (!ok) throw Error(why) };
const position = (s, q) => {const p=s.indexOf(q); expect(p>=0, "Missing "+q); return p};
const section = (html, start, end) => html.slice(position(html,start), position(html,end));
function assertStructure(html) {
  const masthead=section(html, '<header id="open-overview"', '</header>');
  for (const id of ['team-progress','open-evidence','open-participate']) {
    position(masthead, 'href="#'+id+'"');
    expect([...html.matchAll(new RegExp('\\bid="'+id+'"','g'))].length===1, 'One real target '+id);
  }
  const research = position(html, 'id="open-evidence"');
  const participation = position(html, 'id="open-participate"');
  expect(position(html, 'id="team-progress"') < research && research < participation &&
    participation < position(html,'id="world"') &&
    position(html,'id="world"') < position(html,'id="founder-actions"'), 'Visitors reach progress, evidence and participation before technical/operational controls');
  const contribute=section(html,'id="open-participate"','id="world"');
  position(contribute,'https://github.com/Daisuke134/anicca-products/issues');
  position(contribute,'https://github.com/Daisuke134/anicca/blob/main/CONTRIBUTING.md');
  expect(!contribute.includes('anicca-ops'), 'No internal coordination link');
}


test("public dashboard guides readers from progress to evidence and participation", () => {
  const html = readFileSync(new URL("../public/open/index.html", import.meta.url), "utf8");
  assertStructure(html);
  for (const id of ["founder-actions", "world", "transparency-band", "ontology-band", "card-team"]) {
    position(html, 'id="' + id + '"');
  }
});
