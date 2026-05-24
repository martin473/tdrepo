import { describe, expect, it } from "vitest";
import JSZip from "jszip";

import {
  isPrimaryFilename,
  validateFilename,
  validateZipBuffer,
} from "@/modules/uploads/validate-zip";

async function buildZip(files: Record<string, string | Uint8Array>): Promise<Buffer> {
  const zip = new JSZip();
  for (const [name, content] of Object.entries(files)) {
    zip.file(name, content);
  }
  return Buffer.from(await zip.generateAsync({ type: "nodebuffer" }));
}

describe("validateFilename", () => {
  it("allows tox, toe, zip", () => {
    expect(validateFilename("patch.tox").ok).toBe(true);
    expect(validateFilename("project.toe").ok).toBe(true);
    expect(validateFilename("bundle.zip").ok).toBe(true);
  });

  it("rejects exe", () => {
    expect(validateFilename("bad.exe").ok).toBe(false);
  });
});

describe("isPrimaryFilename", () => {
  it("detects primary extensions", () => {
    expect(isPrimaryFilename("a.TOX")).toBe(true);
    expect(isPrimaryFilename("b.zip")).toBe(false);
  });
});

describe("validateZipBuffer", () => {
  it("passes valid bundle", async () => {
    const buf = await buildZip({
      "README.md": "# Setup",
      "asset.tox": "fake tox content",
    });
    expect(await validateZipBuffer(buf)).toEqual({ ok: true });
  });

  it("fails without readme", async () => {
    const buf = await buildZip({ "asset.tox": "x" });
    const result = await validateZipBuffer(buf);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toMatch(/README/i);
  });

  it("fails with multiple tox files", async () => {
    const buf = await buildZip({
      "README.txt": "hi",
      "a.tox": "1",
      "b.tox": "2",
    });
    const result = await validateZipBuffer(buf);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toMatch(/exactly one/i);
  });

  it("fails with disallowed exe inside zip", async () => {
    const buf = await buildZip({
      "README.md": "x",
      "asset.tox": "1",
      "evil.exe": "bad",
    });
    const result = await validateZipBuffer(buf);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toMatch(/Disallowed/i);
  });
});
