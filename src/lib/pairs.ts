// Curated durable URLs. An unavailable result should never swap in a different model.
const opus="Claude Opus 5.6", gpt="GPT-6.3 Astra", fable="Claude Fable 5.2", sonnet="Claude Sonnet 5.6", neon="Gemini 4 Neon";
const slug=(s:string)=>s.toLowerCase().replace(/[^a-z0-9]+/g,"-");
export const pairs = [
  [opus,gpt],[opus,sonnet],[opus,fable],[neon,gpt],[fable,gpt],
  [opus,"Claude Opus 5.5"],[gpt,"GPT-6.2 Astra"],[neon,"Gemini 4 Carbon"],[sonnet,"Claude Sonnet 5.5"],[opus,neon]
].map(names=>{
  const ids=names.map(slug);
  const pair=ids.join("-vs-");
  return {ids,names,pair,title:names.join(" vs "),href:"/versus/"+pair+"/"};
});
