import type { NextRequest } from "next/server";

export async function GET(req: NextRequest) {
  return new Response("WebSocket endpoint", { status: 200 });
}
