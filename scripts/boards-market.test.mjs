import test from "node:test";
import assert from "node:assert/strict";
import { matchRoute, speedRange, marketSnapshot } from "./boards-market.mjs";
import { frontierResults } from "./frontier.mjs";

const model={org:"anthropic",boards:{coding:{raw:"Claude Opus 5.6 (High)"}}};
const route={id:"anthropic/claude-opus-5.6",pricing:{prompt:"0.000004",completion:"0.00002"},architecture:{input_modalities:["text"],output_modalities:["text"]},context_length:1000000};
test("match exact model and lab only, preserving product suffixes and separate effort",()=>{
  const batch={...route,id:route.id+":batch"};
  const r=matchRoute(model,[route,batch]);
  assert.equal(r.id,route.id);
  assert.deepEqual([r.input,r.output,r.context],[4,20,1000000]);
  assert.equal(matchRoute(model,[batch]),undefined);
  assert.equal(matchRoute(model,[route,route]),undefined);
  assert.equal(matchRoute(model,[{...route,id:route.id+"-preview"}]),undefined);
  assert.equal(matchRoute({...model,org:"openai"},[route]),undefined);
  assert.equal(matchRoute(model,[{...route,pricing:{prompt:null,completion:"1"}}]),undefined);
  assert.equal(matchRoute(model,[{...route,pricing:{prompt:"-1",completion:"1"}}]),undefined);
  assert.equal(matchRoute(model,[{...route,architecture:{...route.architecture,output_modalities:["image"]}}]),undefined);
});
test("provider ranges exclude private key only endpoints, missing samples and non-throughput tables",()=>{
  const row=(name,value)=>`<tr><th>${name}</th><td>${value}<span> tok/s</span></td></tr>`;
  const at="2026-12-23T12:00:00Z";
  const html=`<table>${row("Unrelated",1)}</table><table><tr><th>Provider</th><th>Throughput</th></tr>${row("BYOK only",2)}${row("Google",99)}${row("Provider two","101.5")}${row("Provider three","—")}</table>`;
  assert.deepEqual(speedRange(html,at),{min:99,max:101.5,n:2,at});
  assert.equal(speedRange("<html>missing</html>",at),undefined);
});
test("fresh terms are reused without a network request",async()=>{
  const data={at:new Date().toISOString(),models:{}};
  assert.equal(await marketSnapshot([],[],data),data);
});
test("specialist boards cannot affect the combined ranking",()=>{
  const row=(name,rating,category="overall")=>({model_name:name,rating,category,organization:"lab",vote_count:20});
  const base={agent:[row("A",30),row("B",15)],webdev:[row("A",1290),row("B",1190)]};
  const {ranked,partial}=frontierResults({...base,document:[row("B",1250)],text:[row("B",1240,"creative_writing")],text_to_image:[row("Artist",2000)]});
  assert.equal(ranked[0].model,"A");
  assert.equal(ranked[1].boards.document.pos,1);
  assert.equal(ranked[1].boards.writing.points,undefined);
  assert.equal(partial[0].boards.image.pos,1);
});
