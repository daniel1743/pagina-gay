import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { isLocalDemoHostname } from "@/review/local-demo-host";
import { LocalDemoEntry } from "@/review/LocalDemoEntry";

afterEach(() => {
  cleanup();
});

describe("V2_LOCAL_DEMO_ENTRY_BUTTON_R1", () => {
  it.each(["localhost", "127.0.0.1", "::1", "[::1]"])(
    "habilita el host loopback %s",
    (hostname) => {
      expect(isLocalDemoHostname(hostname)).toBe(true);
    },
  );

  it.each(["chactivo.app", "www.chactivo.app", "192.168.1.10", "0.0.0.0", "", "[::2]"])(
    "nunca habilita %s",
    (hostname) => {
      expect(isLocalDemoHostname(hostname)).toBe(false);
    },
  );

  it("en localhost enlaza al harness embebido en Ahora", () => {
    render(<LocalDemoEntry />);
    expect(
      screen.getByRole("link", { name: "Abrir demo local sin iniciar sesión" }),
    ).toHaveAttribute("href", "/__review?embed=1&audit=full&path=/ahora");
  });

  it("el puente de build sustituye la entrada por null", () => {
    const bridge = readFileSync(
      join(__dirname, "..", "..", "scripts/review-harness-plugin.ts"),
      "utf8",
    );
    expect(bridge).toContain("export const LocalDemoEntry = null;");
    expect(bridge).toContain("import('@/review/LocalDemoEntry')");
  });
});
