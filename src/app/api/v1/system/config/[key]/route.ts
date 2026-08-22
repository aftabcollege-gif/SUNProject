import { baseInfoService } from "@/Application/baseInfoService";
import { requireAuth, requirePermission } from "@/Shared/auth";
import { handleError, ok } from "@/Shared/http";

type Params = { params: Promise<{ key: string }> };

/** Delete a system configuration key (admin only). */
export async function DELETE(req: Request, { params }: Params) {
  try {
    const auth = await requireAuth(req);
    requirePermission(auth.permissions, "user:manage");

    const { key } = await params;
    const data = await baseInfoService.deleteConfig({
      tenantId: auth.tenantId ?? null,
      actorUserId: auth.sub,
      key,
    });
    return ok(data);
  } catch (error) {
    return handleError(error);
  }
}
