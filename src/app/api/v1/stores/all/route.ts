import { vendorService } from "@/Application/vendorService";
import { AppError } from "@/Shared/errors";
import { requireAuth, requirePermission } from "@/Shared/auth";
import { handleError, ok } from "@/Shared/http";

/** All stores in the tenant (admin). */
export async function GET(req: Request) {
  try {
    const auth = await requireAuth(req);
    requirePermission(auth.permissions, "product:manage");
    if (!auth.tenantId) {
      throw new AppError("tenant الزامی است", 422, "TENANT_REQUIRED");
    }
    const data = await vendorService.listAllStoresInTenant(auth.tenantId);
    return ok(data);
  } catch (error) {
    return handleError(error);
  }
}
