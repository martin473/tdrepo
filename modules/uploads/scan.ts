import net from "node:net";

/** Scan buffer with ClamAV clamd INSTREAM. Returns clean in dev when ClamAV unavailable. */
export async function scanBufferWithClamAV(buffer: Buffer): Promise<"clean" | "infected"> {
  if (process.env.CLAMAV_SKIP === "true") {
    return "clean";
  }

  const host = process.env.CLAMAV_HOST ?? "127.0.0.1";
  const port = Number(process.env.CLAMAV_PORT ?? 3310);

  try {
    const result = await clamdInstream(host, port, buffer);
    return result;
  } catch {
    if (process.env.NODE_ENV === "production") {
      throw new Error("ClamAV unavailable");
    }
    return "clean";
  }
}

function clamdInstream(host: string, port: number, buffer: Buffer): Promise<"clean" | "infected"> {
  return new Promise((resolve, reject) => {
    const socket = net.createConnection({ host, port }, () => {
      socket.write("zINSTREAM\0");
      const len = Buffer.alloc(4);
      len.writeUInt32BE(buffer.length, 0);
      socket.write(len);
      socket.write(buffer);
      socket.write(Buffer.alloc(4));
    });

    let data = "";
    socket.on("data", (chunk) => {
      data += chunk.toString();
    });
    socket.on("error", reject);
    socket.on("end", () => {
      if (data.includes("FOUND")) resolve("infected");
      else if (data.includes("OK")) resolve("clean");
      else reject(new Error(`Unexpected ClamAV response: ${data}`));
    });
  });
}
