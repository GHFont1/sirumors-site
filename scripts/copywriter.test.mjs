import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, existsSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { valid, checkpoint } from "./copywriter.mjs";

const source = { id: "s-9dbc0d55ff91", date: "2026-10-19", kind: "story", official: true,
  source: "Hugging Face", outlets: ["Hugging Face"], companies: ["amazon"] };
const article = { id: source.id, headline: "Hugging Face adds native Trainium support through TorchNeuron",
  summary: "Hugging Face libraries now support TorchNeuron through standard PyTorch workflows.",
  body: ["Hugging Face announced native Trainium support through TorchNeuron. The integration supports standard PyTorch workflows."] };

test("official company can be named despite missing topic tag", () => {
  assert.ok(valid(article, source));
});

test("news outlet credit remains rejected", () => {
  const src = { ...source, official: false, source: "Reuters", outlets: ["Reuters"] };
  assert.equal(valid({ ...article, body: ["Reuters reported that the software is available for developers to use."] }, src), null);
});

test("claiming official status cannot exempt an unconfigured publisher", () => {
  const src = { ...source, source: "Unknown Publisher", outlets: ["Unknown Publisher"] };
  assert.equal(valid({ ...article, body: ["Unknown Publisher announced a new tool for developers using cloud hardware."] }, src), null);
});

test("official source does not exempt other outlets in the same story", () => {
  assert.equal(valid({ ...article, body: ["Reuters reported that Hugging Face announced native Trainium support."] },
    { ...source, outlets: ["Hugging Face", "Reuters"] }), null);
});

test("rumors still require unconfirmed language", () => {
  assert.equal(valid(article, { ...source, kind: "rumor" }), null);
  assert.ok(valid({ ...article, summary: "Hugging Face is reportedly testing new cloud hardware support." }, { ...source, kind: "rumor" }));
});

test("accepted work survives a later interrupted batch", () => {
  const dir = mkdtempSync(join(tmpdir(), "copywriter-checkpoint-test-"));
  try {
    const file = join(dir, "copy.json");
    const store = { items: { [source.id]: valid(article, source) } };
    checkpoint(store, file);
    // A later batch can change memory or die without losing the accepted batch on disk.
    store.items.pending = { incomplete: true };
    assert.deepEqual(Object.keys(JSON.parse(readFileSync(file, "utf8")).items), [source.id]);
    assert.equal(existsSync(file + ".tmp"), false);
  } finally { rmSync(dir, { recursive: true }); }
});
