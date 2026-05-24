"use client";

import { useCallback, useEffect, useState } from "react";

import { Button } from "@/components/ui/button";

type FileRecord = {
  id: string;
  filename: string;
  sizeBytes: number;
  scanStatus: string;
};

type ListingUploadProps = {
  listingId: string;
  initialFiles: FileRecord[];
};

const STATUS_LABELS: Record<string, string> = {
  pending: "Pending",
  scanning: "Scanning…",
  clean: "Ready",
  failed: "Failed",
  infected: "Blocked",
};

function statusHint(status: string): string | null {
  if (status === "pending") {
    return "Upload did not finish scanning. Re-upload the file or click Retry scan.";
  }
  if (status === "failed") {
    return "Scan failed — usually the file never uploaded. Re-upload the .toe file.";
  }
  if (status === "infected") {
    return "This file was blocked by the virus scan.";
  }
  return null;
}

export function ListingUpload({ listingId, initialFiles }: ListingUploadProps) {
  const [files, setFiles] = useState<FileRecord[]>(initialFiles);
  const [status, setStatus] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [retryingId, setRetryingId] = useState<string | null>(null);

  const refreshFiles = useCallback(async () => {
    const res = await fetch(`/api/uploads/status?listingId=${listingId}`);
    if (res.ok) {
      const data = (await res.json()) as { files: FileRecord[] };
      setFiles(data.files);
      return data.files;
    }
    return null;
  }, [listingId]);

  const hasInProgress = files.some(
    (f) => f.scanStatus === "pending" || f.scanStatus === "scanning",
  );

  useEffect(() => {
    if (!hasInProgress) return;
    const timer = setInterval(() => {
      void refreshFiles();
    }, 2500);
    return () => clearInterval(timer);
  }, [hasInProgress, refreshFiles]);

  async function retryScan(fileId: string) {
    setRetryingId(fileId);
    setStatus("Retrying scan…");
    try {
      const res = await fetch("/api/uploads/reprocess", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fileId }),
      });
      if (!res.ok) {
        const err = (await res.json()) as { error?: string };
        throw new Error(err.error ?? "Retry failed");
      }
      await refreshFiles();
      setStatus(null);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Retry failed");
    } finally {
      setRetryingId(null);
    }
  }

  async function handleUpload(selected: File) {
    setUploading(true);
    setStatus("Requesting upload URL…");

    try {
      const initRes = await fetch("/api/uploads/init", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          listingId,
          filename: selected.name,
          sizeBytes: selected.size,
          contentType: selected.type || "application/octet-stream",
        }),
      });

      if (!initRes.ok) {
        const err = await initRes.json();
        throw new Error(err.error ?? "Init failed");
      }

      const init = (await initRes.json()) as {
        fileId: string;
        method: "put" | "multipart" | "dev";
        url?: string;
      };

      if ((init.method === "put" || init.method === "dev") && init.url) {
        setStatus("Uploading…");
        const putRes = await fetch(init.url, {
          method: "PUT",
          body: selected,
          headers: { "Content-Type": selected.type || "application/octet-stream" },
        });
        if (!putRes.ok) throw new Error("Upload to storage failed");
      } else {
        throw new Error("Large multipart uploads: use dashboard on desktop (coming soon)");
      }

      setStatus("Scanning file…");
      const completeRes = await fetch("/api/uploads/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fileId: init.fileId }),
      });
      if (!completeRes.ok) throw new Error("Failed to finalize upload");

      const complete = (await completeRes.json()) as { scanStatus?: string };
      if (complete.scanStatus === "clean") {
        setStatus("File ready to publish.");
      } else if (complete.scanStatus === "failed") {
        setStatus("Upload saved but scan failed. Start MinIO and click Retry scan.");
      } else {
        setStatus("Upload queued for scan.");
      }
      await refreshFiles();
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="space-y-4 rounded-lg border border-zinc-800 p-4">
      <div>
        <h2 className="text-lg font-semibold">Project file</h2>
        <p className="text-sm text-zinc-400">Upload .tox, .toe, or a .zip bundle with README (downloadable project).</p>
      </div>
      <input
        type="file"
        accept=".tox,.toe,.zip"
        disabled={uploading}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void handleUpload(file);
        }}
        className="block w-full text-sm text-zinc-300 file:mr-4 file:rounded-md file:border-0 file:bg-zinc-100 file:px-4 file:py-2 file:text-zinc-900"
      />
      {status ? <p className="text-sm text-zinc-400">{status}</p> : null}
      {files.length > 0 ? (
        <ul className="space-y-2 text-sm">
          {files.map((f) => {
            const hint = statusHint(f.scanStatus);
            return (
              <li key={f.id} className="space-y-2 rounded-md bg-zinc-900 px-3 py-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span>{f.filename}</span>
                  <span
                    className={
                      f.scanStatus === "clean"
                        ? "text-green-400"
                        : f.scanStatus === "failed" || f.scanStatus === "infected"
                          ? "text-red-400"
                          : "text-zinc-400"
                    }
                  >
                    {STATUS_LABELS[f.scanStatus] ?? f.scanStatus}
                  </span>
                </div>
                {hint ? <p className="text-xs text-zinc-500">{hint}</p> : null}
                {f.scanStatus === "pending" || f.scanStatus === "failed" ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={retryingId === f.id}
                    onClick={() => void retryScan(f.id)}
                  >
                    {retryingId === f.id ? "Retrying…" : "Retry scan"}
                  </Button>
                ) : null}
              </li>
            );
          })}
        </ul>
      ) : null}
      <Button type="button" variant="outline" size="sm" onClick={() => void refreshFiles()}>
        Refresh status
      </Button>
    </div>
  );
}
