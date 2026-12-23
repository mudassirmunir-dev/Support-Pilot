import test from "node:test";
import assert from "node:assert/strict";
import { mockReply, sampleFor } from "../src/api/mock.js";
import { validateUpload } from "../src/api/validateUpload.js";

test("reject missing, wrong type, empty and oversized files", () => {
  assert.match(validateUpload(), /Choose/);
  assert.match(validateUpload({name: "policy.doc", size: 300}), /Only PDF/);
  assert.match(validateUpload({name: "empty.pdf", size: 0}), /empty/);
  assert.match(validateUpload({name: "big.pdf", size: 5242881}), /5 MB/);
  assert.equal(validateUpload({name: "policy.PDF", size: 5242880}), "");
});

for (const [store, days, shipping] of [["North", 14, 3], ["South", 30, 5]]) {
  test(store + " sample cites the correct return and shipping pages", () => {
    const sample = sampleFor(store + " Store");
    const answer = mockReply("Can I return an item after delivery?", sample);
    const ship = mockReply("When will my order ship?", sample);
    const file = store.toLowerCase() + "/policy.pdf";
    assert.ok(answer.text.includes(days + " days"));
    assert.ok(ship.text.includes(shipping + " business days"));
    assert.deepEqual(answer.sources, [{file, page: 1, excerpt: answer.text}]);
    assert.deepEqual(ship.sources, [{file, page: 2, excerpt: ship.text}]);
  });
}

test("unsupported questions have no fabricated citation", () => {
  const reply = mockReply("Do you sell gift cards?");
  assert.equal(reply.mode, "escalate");
  assert.deepEqual(reply.sources, []);
});
