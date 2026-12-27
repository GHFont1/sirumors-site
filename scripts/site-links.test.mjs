import test from "node:test";
import assert from "node:assert/strict";
import { checkPageLinks } from "./site-links.mjs";

const about = "out/about/index.html";
const sports = '<a href="https://www.greatcallathletics.com/">Great Call Athletics</a>';
const pets = '<a href="https://greatcallpets.com/">Great Call Pets</a>';
const disclosure = '<p id="our-team">Our team also runs '+sports+' and '+pets+'.</p>';

test("only the About disclosure may link to the two store homepages", () => {
  checkPageLinks(about, disclosure);
  checkPageLinks("out/index.html", '<a href="/about/">About</a><a href="https://sirumors.com/news/">News</a>');
  assert.throws(()=>checkPageLinks("out/index.html", disclosure));
  assert.throws(()=>checkPageLinks(about,disclosure + pets));
  assert.throws(()=>checkPageLinks(about,disclosure.replace(pets,sports)));
  assert.throws(()=>checkPageLinks(about,disclosure.replace(pets,"")));
  assert.throws(()=>checkPageLinks(about,disclosure.replace("pets.com/","pets.com/products/")));
});
test("other outbound links remain blocked including lookalike names and protocol-relative URLs", () => {
  for(const href of ["https://sirumors.com.example.com", "//example.org", "https://greatcallpets.com/"]) {
    assert.throws(()=>checkPageLinks("out/n/post/index.html", "<a href='"+href+"'>Link</a>"));
  }
});
