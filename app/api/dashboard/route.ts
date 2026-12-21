import { dashboard, isDate, isService } from "../../../lib/dashboard";

export function GET(request: Request) {
  const query = new URL(request.url).searchParams;
  const filters = query.getAll("service");
  const service = filters[0];
  const from = query.get("from");
  const to = query.get("to");
  if ([...query.keys()].some(key => !["service", "from", "to"].includes(key) || query.getAll(key).length > 1) ||
      (service !== undefined && !isService(service)) || (from !== null && !isDate(from)) ||
      (to !== null && !isDate(to)) || (from && to && from > to)) {
    return Response.json({ error: "Use a known service and inclusive YYYY-MM-DD dates in ascending order." }, { status: 400 });
  }
  return Response.json(dashboard(service !== undefined && isService(service) ? service : undefined, from ?? undefined, to ?? undefined));
}
