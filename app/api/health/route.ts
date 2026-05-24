import { NextResponse } from "next/server";

import { runHealthChecks } from "@/lib/health";

export async function GET() {
  const report = await runHealthChecks();
  const httpStatus = report.status === "error" ? 503 : 200;

  return NextResponse.json(report, { status: httpStatus });
}
