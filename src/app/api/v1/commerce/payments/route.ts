import { commerceService } from "@/Application/commerceService";
import { AppError } from "@/Shared/errors";
import { requireAuth, requirePermission } from "@/Shared/auth";
import { handleError, ok } from "@/Shared/http";

/** All payments in the tenant (admin). */
export async function GET(req: Request) {
  try {
    const auth = await requireAuth(req);
    requirePermission(auth.permissions, "payment:manage");
    if (!auth.tenantId) {
      throw new AppError("tenant الزامی است", 422, "TENANT_REQUIRED");
    }
    const data = await commerceService.listPaymentsAdmin(auth.tenantId);
    return ok(data);
  } catch (error) {
    return handleError(error);
  }
}
