export type Terms = {
  id: string; input: number; output: number; context: number; maxOutput?: number;
  inputs: string[]; tools?: boolean; effort?: string;
  speed?: { min: number; max: number; n: number; at: string };
};
export const tasks = [
  ["coding","Coding · WebDev","Ratings from head-to-head web development projects."],
  ["agent","Agents","Tool-using sessions, aggregated by Arena. Settings affect both cost and results."],
  ["hard","Reasoning · hard prompts","Preferences on challenging prompts. These ratings do not measure accuracy directly."],
  ["math","Math","Head-to-head answers to math prompts."],
  ["document","Document analysis","How well models work with uploaded documents."],
  ["search","Web research","Search-enabled responses. Check individual citations for accuracy."],
  ["writing","Creative writing","Reader preferences on creative writing prompts."],
  ["vision","Image understanding","Questions about visual inputs."],
  ["image","Image generation","Text-to-image comparisons. Text token prices do not cover image generation."],
  ["video","Video generation","Text-to-video preferences across different settings and resolutions."],
  ["overall","Chat","Overall text preferences on Arena."],
] as const;
export const dollars=(amount:number)=>new Intl.NumberFormat("en-US",{style:"currency",currency:"USD",minimumFractionDigits:2,maximumFractionDigits:6}).format(amount);
export const speedLabel=(speed:Terms["speed"])=>speed ? `${speed.min}${speed.min!==speed.max?"–"+speed.max:""} tok/s` : "No speed sample";
export const cost=(api:Terms,input=10000,output=1000)=>(input*api.input+output*api.output)/1e6;
export const fits=(api:Terms,input:number,output:number)=>input+output<=api.context && (api.maxOutput==null || output<=api.maxOutput);
export const stamp=(iso:string)=>iso ? iso.slice(0,16).replace("T"," ")+" UTC" : "Unavailable";
