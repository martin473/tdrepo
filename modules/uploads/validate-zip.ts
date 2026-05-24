import yauzl from "yauzl";

export const DISALLOWED_EXTENSIONS = [
  ".exe",
  ".bat",
  ".cmd",
  ".sh",
  ".dmg",
  ".app",
  ".msi",
  ".dll",
  ".scr",
  ".vbs",
  ".ps1",
  ".com",
  ".jar",
];

export const PRIMARY_EXTENSIONS = [".tox", ".toe"];
export const README_NAMES = ["readme.txt", "readme.md"];

export type ZipValidationResult =
  | { ok: true }
  | { ok: false; reason: string };

type ZipEntry = {
  path: string;
  fileName: string;
};

async function readZipEntries(buffer: Buffer): Promise<ZipEntry[]> {
  return new Promise((resolve, reject) => {
    yauzl.fromBuffer(buffer, { lazyEntries: true }, (err, zipfile) => {
      if (err || !zipfile) {
        reject(err ?? new Error("Failed to open zip"));
        return;
      }

      const entries: ZipEntry[] = [];

      zipfile.on("entry", (entry) => {
        if (/\/$/.test(entry.fileName)) {
          zipfile.readEntry();
          return;
        }
        entries.push({
          path: entry.fileName,
          fileName: entry.fileName.split("/").pop() ?? entry.fileName,
        });
        zipfile.readEntry();
      });

      zipfile.on("end", () => resolve(entries));
      zipfile.on("error", reject);
      zipfile.readEntry();
    });
  });
}

export async function validateZipBuffer(buffer: Buffer): Promise<ZipValidationResult> {
  let entries: ZipEntry[];
  try {
    entries = await readZipEntries(buffer);
  } catch {
    return { ok: false, reason: "Zip file is corrupted or unreadable" };
  }

  if (entries.length === 0) {
    return { ok: false, reason: "Zip archive is empty" };
  }

  const hasReadme = entries.some((e) => README_NAMES.includes(e.fileName.toLowerCase()));
  if (!hasReadme) {
    return { ok: false, reason: "Zip must include README.txt or README.md" };
  }

  const primaryFiles = entries.filter((e) =>
    PRIMARY_EXTENSIONS.some((ext) => e.fileName.toLowerCase().endsWith(ext)),
  );
  if (primaryFiles.length === 0) {
    return { ok: false, reason: "Zip must contain a .tox or .toe file" };
  }
  if (primaryFiles.length > 1) {
    return { ok: false, reason: "Zip must contain exactly one .tox or .toe file" };
  }

  for (const entry of entries) {
    const lower = entry.fileName.toLowerCase();
    if (DISALLOWED_EXTENSIONS.some((ext) => lower.endsWith(ext))) {
      return { ok: false, reason: `Disallowed file type in zip: ${entry.fileName}` };
    }
  }

  return { ok: true };
}

export function isZipFilename(filename: string): boolean {
  return filename.toLowerCase().endsWith(".zip");
}

export function isPrimaryFilename(filename: string): boolean {
  const lower = filename.toLowerCase();
  return PRIMARY_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

export function validateFilename(filename: string): ZipValidationResult {
  const lower = filename.toLowerCase();
  if (DISALLOWED_EXTENSIONS.some((ext) => lower.endsWith(ext))) {
    return { ok: false, reason: "File type not allowed" };
  }
  if (!isZipFilename(filename) && !isPrimaryFilename(filename)) {
    return { ok: false, reason: "Only .tox, .toe, or .zip files are allowed" };
  }
  return { ok: true };
}
