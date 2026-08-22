import { customerService } from "@/Application/customerService";
import { vendorService } from "@/Application/vendorService";
import { AppError } from "@/Shared/errors";
import { requireAuth, requirePermission } from "@/Shared/auth";
import { handleError, ok } from "@/Shared/http";

/**
 * Customer directory.
 * - default (admin): all customers in the tenant, requires crm:manage
 * - ?scope=vendor: customers of the acting vendor's stores, requires crm:read
 */
export async function GET(req: Request) {
  try {
    const auth = await requireAuth(req);
    if (!auth.tenantId) {
      throw new AppError("tenant الزامی است", 422, "TENANT_REQUIRED");
    }

    const url = new URL(req.url);
    const scope = url.searchParams.get("scope");

    if (scope === "vendor") {
      requirePermission(auth.permissions, "crm:read");
      const vendor = await vendorService.getMyVendor(auth.tenantId, auth.sub);
      const data = await customerService.listCustomers(auth.tenantId, vendor.id);
      return ok(data);
    }

    requirePermission(auth.permissions, "crm:manage");
    const data = await customerService.listCustomers(auth.tenantId);
    return ok(data);
  } catch (error) {
    return handleError(error);
  }
}
