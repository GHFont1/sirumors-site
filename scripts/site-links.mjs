// Only the two store names in the About page's disclosure can link off-site.
// Keep news, benchmarks, comments and global navigation on SI Rumors.
const stores = ["https://www.greatcallathletics.com/", "https://greatcallpets.com/"];

function outsideLinks(html) {
  const links = [];
  for (const tag of html.matchAll(/<a\s[^>]*?\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi)) {
    const href = (tag[1] ?? tag[2] ?? tag[3]).trim();
    if (!/^(?:https?:|\/\/)/i.test(href)) continue;
    const url = new URL(href, "https://sirumors.com/");
    if (!["sirumors.com","www.sirumors.com"].includes(url.host)) links.push(href);
  }
  return links;
}

export function checkPageLinks(path, html) {
  if (path === "out/about/index.html") {
    const disclosure = html.match(/<p id="our-team">([\s\S]*?)<\/p>/);
    const links = outsideLinks(disclosure?.[1] ?? "");
    if (links.length !== stores.length || stores.some(url => !links.includes(url))) {
      throw new Error("About must link each store homepage exactly once in the team disclosure");
    }
    html = html.replace(disclosure[0], "");
  }
  const others = outsideLinks(html);
  if (others.length) throw new Error("Unexpected external link on "+path+": "+others[0]);
}
