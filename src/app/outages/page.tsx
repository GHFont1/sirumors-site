import {providers, readStatus} from "@/lib/serviceHealth";
import {ServicePanel} from "./ServicePanel";
export const dynamic = "force-static";
export const metadata = {title:"AI outage tracker for ChatGPT, Claude and Vertex AI",description:"Check provider-reported AI service disruptions, active incidents and recent resolution times.",alternates:{canonical:"/outages/"}};
export default async function StatusPage(){
  const snapshots=await Promise.all(providers.map(p=>readStatus(p.host).catch(()=>null)));
  return <>
    <div className="kicker">Service status</div>
    <h1 className="mt-1 text-3xl font-extrabold tracking-tight sm:text-4xl">AI outage tracker</h1>
    <p className="mt-2 max-w-2xl text-muted">Reports from official status feeds. A problem may affect only certain regions, plans or features. Google Cloud coverage excludes the consumer Gemini app.</p>
    <ServicePanel initial={snapshots}/>
  </>;
}
