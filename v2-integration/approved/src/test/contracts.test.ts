import { describe, expect, it } from "vitest";
import { ports } from "@/v2/runtime";
import { validatePublicEnvironment } from "@/contracts/runtime";

describe("V2 production composition", () => {
  it("never reports success while no capability is certified", async () => {
    const r = await ports.invoke("auth.signIn", { email: "a@b.cl", password: "12345678" }, { scopeRevision: "s" });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.code).toBe("BACKEND_NOT_READY");
  });
  it("reports SESSION_CHANGED for aborted requests", async () => {
    const c = new AbortController();
    c.abort();
    const r = await ports.invoke("opin.list", { mode: "all", cursor: null, limit: 1 }, { scopeRevision: "s", signal: c.signal });
    expect(!r.ok && r.code).toBe("SESSION_CHANGED");
  });
  it("rejects a placeholder anon key", () => {
    expect(validatePublicEnvironment("https://uvggszuvxdrdbaaedqyr.supabase.co", "REPLACE_ME").ok).toBe(false);
  });
});
