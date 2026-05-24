import { redirect } from "next/navigation";

import { createPresignedGetUrl } from "@/lib/r2";
import { validateDownloadToken } from "@/modules/downloads/grant.service";

type RouteProps = {
  params: Promise<{ token: string }>;
};

export async function GET(_request: Request, { params }: RouteProps) {
  const { token } = await params;

  try {
    const { file } = await validateDownloadToken(token);
    const url = await createPresignedGetUrl(file.r2Key);
    redirect(url);
  } catch {
    return new Response("Download unavailable", { status: 403 });
  }
}
