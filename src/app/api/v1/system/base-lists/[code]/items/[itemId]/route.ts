import { baseInfoService } from "@/Application/baseInfoService";
import { baseListItemUpdateSchema } from "@/API/schemas";
import { requireAuth, requirePermission } from "@/Shared/auth";
import { handleError, ok, parseJson } from "@/Shared/http";

type Params = { params: Promise<{ code: string; itemId: string }> };

/** Edit an option (admin only). */
export async function PUT(req: Request, { params }: Params) {
  try {
    const auth = await requireAuth(req);
    requirePermission(auth.permissions, "user:manage");

    const { itemId } = await params;
    const body = await parseJson(req, baseListItemUpdateSchema);
    const data = await baseInfoService.updateItem({
      tenantId: auth.tenantId,
      actorUserId: auth.sub,
      itemId,
      patch: body,
    });
    return ok(data);
  } catch (error) {
    return handleError(error);
  }
}

/** Delete an option (admin only). */
export async function DELETE(req: Request, { params }: Params) {
  try {
    const auth = await requireAuth(req);
    requirePermission(auth.permissions, "user:manage");

    const { itemId } = await params;
    const data = await baseInfoService.deleteItem({
      tenantId: auth.tenantId,
      actorUserId: auth.sub,
      itemId,
    });
    return ok(data);
  } catch (error) {
    return handleError(error);
  }
}
