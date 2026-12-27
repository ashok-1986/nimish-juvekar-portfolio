import { createVendo, guard, nextVendoHandler } from "@vendoai/vendo/server";

const vendo = createVendo({
  // Who the wire's callers act as. This must resolve the SAME subject your
  // agent loop uses (the docs' chat routes set this demo principal), or apps
  // and approvals created in chat are invisible to the embeds, which call
  // this route directly. Replace both sides with your real session lookup.
  principal: async () => ({ kind: "user" as const, subject: "demo-user" }),
  guard: guard({ policy: {} }), // .vendo/policy.json: destructive asks, reads run
});

export const { GET, POST, PUT, PATCH, DELETE } = nextVendoHandler(vendo);
