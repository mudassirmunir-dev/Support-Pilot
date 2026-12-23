// Exact excerpts from data/samples/{north,south}/policy.pdf.
export function sampleFor(name) {
  return /\bsouth\b/i.test(name) ? "South" : "North";
}

const examples = [
  [/\b(track|tracking)\b/i, 2, "We email a tracking link when the parcel ships."],
  [/\b(address|addresses)\b/i, 2, "Contact support before dispatch to change your address."],
  [/\b(receipt|packaging|bring)\b/i, 1, "Bring the original receipt and packaging."],
  [/\b(refund|refunds)\b/i, 1, "We refund the original payment method after inspection."],
  [/\b(return|returns|returning)\b/i, 1, "Return unused items within 14 days of delivery.", "Return unused items within 30 days of delivery."],
  [/\b(ship|ships|shipping|dispatch|delivery)\b/i, 2, "We ship orders within 3 business days of payment.", "We ship orders within 5 business days of payment."],
];

export function mockReply(question, sample = "North") {
  const match = examples.find(([pattern]) => pattern.test(question));
  if (!match) return { mode: "escalate", text: "The sample policy does not cover that. Try a question about returns or shipping.", sources: [] };
  const [, page, north, south = north] = match;
  const excerpt = sample === "South" ? south : north;
  const file = sample === "South" ? "south/policy.pdf" : "north/policy.pdf";
  return { mode: "excerpt", text: excerpt, sources: [{ file, page, excerpt }] };
}
