import { baseInfoService } from "@/Application/baseInfoService";
import { baseListItemCreateSchema } from "@/API/schemas";
import { requireAuth, requirePermission } from "@/Shared/auth";
import { handleError, ok, parseJson } from "@/Shared/http";

type Params = { params: Promise<{ code: string }> };

/** Add a new option to a base list (admin only). */
export async function POST(req: Request, { params }: Params) {
  try {
    const auth = await requireAuth(req);
    requirePermission(auth.permissions, "user:manage");

    const { code } = await params;
    const body = await parseJson(req, baseListItemCreateSchema);
    const data = await baseInfoService.addItem({
      tenantId: auth.tenantId,
      actorUserId: auth.sub,
      code,
      value: body.value,
      label: body.label,
      sortOrder: body.sortOrder,
    });
    return ok(data, 201);
  } catch (error) {
    return handleError(error);
  }
}
