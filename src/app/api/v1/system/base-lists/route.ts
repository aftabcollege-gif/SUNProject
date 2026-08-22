import { baseInfoService } from "@/Application/baseInfoService";
import { baseListCreateSchema } from "@/API/schemas";
import { requireAuth, requirePermission } from "@/Shared/auth";
import { handleError, ok, parseJson } from "@/Shared/http";

/** All base lists + items. Readable by any authenticated user (to populate dropdowns). */
export async function GET(req: Request) {
  try {
    const auth = await requireAuth(req);
    const data = await baseInfoService.listAll(auth.tenantId);
    return ok(data);
  } catch (error) {
    return handleError(error);
  }
}

/** Create a new base list (admin only). */
export async function POST(req: Request) {
  try {
    const auth = await requireAuth(req);
    requirePermission(auth.permissions, "user:manage");

    const body = await parseJson(req, baseListCreateSchema);
    const data = await baseInfoService.createList({
      tenantId: auth.tenantId,
      actorUserId: auth.sub,
      code: body.code,
      label: body.label,
      items: body.items,
    });
    return ok(data, 201);
  } catch (error) {
    return handleError(error);
  }
}
