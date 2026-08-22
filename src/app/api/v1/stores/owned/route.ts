import { vendorService } from "@/Application/vendorService";
import { AppError } from "@/Shared/errors";
import { requireAuth, requirePermission } from "@/Shared/auth";
import { handleError, ok } from "@/Shared/http";

/** Stores owned by the currently authenticated vendor. */
export async function GET(req: Request) {
  try {
    const auth = await requireAuth(req);
    requirePermission(auth.permissions, "store:manage");
    if (!auth.tenantId) {
      throw new AppError("tenant الزامی است", 422, "TENANT_REQUIRED");
    }
    const data = await vendorService.listStoresByOwnerUser(auth.tenantId, auth.sub);
    return ok(data);
  } catch (error) {
    return handleError(error);
  }
}
