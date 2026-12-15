// What a visitor may see of a client request. This is an allow-list: a new
// column stays private until it is added here.
import type { ClientRequest, RunnerTask } from "@/generated/prisma";

export function publicRequest(r: ClientRequest & { tasks: Pick<RunnerTask, "id" | "status">[] }) {
  return {
    id: r.id,
    title: r.title,
    brand: r.brand,
    model: r.model,
    identifier: r.identifier,
    maxPriceUsd: r.maxPriceUsd,
    quantity: r.quantity,
    region: r.region,
    zip: r.zip,
    deadlineAt: r.deadlineAt,
    notes: r.notes,
    status: r.status,
    createdAt: r.createdAt,
    tasks: r.tasks.map((t) => ({ id: t.id, status: t.status })),
  };
}
