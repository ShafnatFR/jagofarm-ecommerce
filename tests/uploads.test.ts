import { test, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  resolveUploadPath,
  saveUpload,
  deleteUpload,

} from "@/lib/uploads";

let origUploadDir: string | undefined;
let testRoot: string;

beforeEach(async () => {
  origUploadDir = process.env.UPLOAD_DIR;
  testRoot = await mkdtemp(join(tmpdir(), "jf-upload-test-"));
  process.env.UPLOAD_DIR = testRoot;
});

afterEach(async () => {
  process.env.UPLOAD_DIR = origUploadDir ?? "";
  if (testRoot) {
    await rm(testRoot, { recursive: true, force: true }).catch(() => {});
  }
});

function fakeFile(buffer: Buffer, name: string, type: string): File {
  return {
    arrayBuffer: () => Promise.resolve(buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength)),
    type,
    name,
    size: buffer.length,
  } as unknown as File;
}

test("resolveUploadPath menolak traversal (..)", () => {
  assert.throws(() => resolveUploadPath(["..", "..", "etc", "passwd"]));
});

test("resolveUploadPath menolak segmen kosong dan backslash", () => {
  assert.throws(() => resolveUploadPath(["products", "", "x"]));
  assert.throws(() => resolveUploadPath(["products", "a\\b"]));
});

test("saveUpload menolak file > 5 MB", async () => {
  const big = Buffer.alloc(6 * 1024 * 1024);
  await assert.rejects(() => saveUpload(fakeFile(big, "big.png", "image/png"), "products"), (err: Error) => {
    assert.ok(err.message.includes("maksimal 5 MB"));
    return true;
  });
});

test("saveUpload menyimpan PNG kecil dan menghasilkan URL /api/uploads/products/...", async () => {
  const png = Buffer.from([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
    0x49, 0x48, 0x44, 0x52, 0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
    0x08, 0x02, 0x00, 0x00, 0x00, 0x9d, 0x5e, 0x6d, 0x00, 0x00, 0x00, 0x0c,
    0x49, 0x44, 0x41, 0x54, 0x08, 0xd7, 0x63, 0x64, 0x00, 0x00, 0x00, 0x02,
    0x00, 0x01, 0xe2, 0x21, 0xbc, 0x33, 0x00, 0x00, 0x00, 0x00, 0x49, 0x45,
    0x4e, 0x44, 0xae, 0x42, 0x60, 0x82,
  ]);
  const file = fakeFile(png, "icon.png", "image/png");
  const { url, path } = await saveUpload(file, "products");

  assert.ok(url.startsWith("/api/uploads/products/"));
  assert.ok(url.endsWith(".png"));
  assert.ok(path.startsWith(testRoot));
  assert.match(url, /^\/api\/uploads\/products\/\d+-[0-9a-f-]+\.png$/);

  const st = await stat(path);
  assert.ok(st.isFile());
});

test("deleteUpload dua kali tidak melempar (idempoten)", async () => {
  await assert.doesNotReject(() => deleteUpload("/api/uploads/products/ada.png"));
  await assert.doesNotReject(() => deleteUpload("/api/uploads/products/ada.png"));
});
