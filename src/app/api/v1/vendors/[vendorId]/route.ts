import { vendorService } from "@/Application/vendorService";
import { updateVendorSchema } from "@/API/schemas";
import { requireAuth, requirePermission } from "@/Shared/auth";
import { handleError, ok, parseJson } from "@/Shared/http";

type Params = { params: Promise<{ vendorId: string }> };

/** Edit a vendor. Admins can edit any vendor; vendors edit their own profile. */
export async function PUT(req: Request, { params }: Params) {
  try {
    const auth = await requireAuth(req);
    requirePermission(auth.permissions, "store:manage");

    const { vendorId } = await params;
    const body = await parseJson(req, updateVendorSchema);
    const allowAll = auth.permissions.includes("vendor:manage");

    const data = await vendorService.updateVendor({
      tenantId: auth.tenantId ?? "",
      actorUserId: auth.sub,
      vendorId,
      patch: body,
      allowAll,
    });
    return ok(data);
  } catch (error) {
    return handleError(error);
  }
}
