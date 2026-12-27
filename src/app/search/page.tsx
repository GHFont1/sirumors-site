import { Search } from "./Search";
export const metadata={title:"Search SI Rumors",robots:{index:false,follow:true},alternates:{canonical:"/search/"}};
export default function Page(){return <section className="mx-auto max-w-3xl"><h1 className="text-3xl font-extrabold">Search SI Rumors</h1><Search/><a href="/archive/" className="mt-8 block font-semibold">Browse the archive →</a></section>}
