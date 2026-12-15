import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getOwnerId } from "@/lib/session";
import { publicRequest } from "@/lib/requests";

export const dynamic = "force-dynamic";

// GET /api/requests/[id] — request detail; contacts and runner details only for the owner
export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const request = await prisma.clientRequest.findUnique({
    where: { id: params.id },
    include: { tasks: { orderBy: { createdAt: "desc" } } },
  });
  if (!request) return NextResponse.json({ error: "not found" }, { status: 404 });
  return NextResponse.json((await getOwnerId()) ? { request, owner: true } : { request: publicRequest(request), owner: false });
}

// DELETE /api/requests/[id] — owner only: remove a request and its tasks
export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  if (!(await getOwnerId())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const existing = await prisma.clientRequest.findUnique({ where: { id: params.id } });
  if (!existing) return NextResponse.json({ error: "not found" }, { status: 404 });
  await prisma.runnerTask.deleteMany({ where: { clientRequestId: params.id } });
  await prisma.clientRequest.delete({ where: { id: params.id } });
  return NextResponse.json({ ok: true });
}
