import { vendorService } from "@/Application/vendorService";
import { createStoreSchema } from "@/API/schemas";
import { requireAuth, requirePermission } from "@/Shared/auth";
import { handleError, ok, parseJson } from "@/Shared/http";

/** Create a store under the acting user's own vendor. */
export async function POST(req: Request) {
  try {
    const auth = await requireAuth(req);
    requirePermission(auth.permissions, "store:manage");

    if (!auth.tenantId) {
      return Response.json({ success: false, error: { code: "TENANT_REQUIRED", message: "شناسه Tenant لازم است" } }, { status: 422 });
    }

    const body = await parseJson(req, createStoreSchema);
    const data = await vendorService.createStoreForOwner({
      tenantId: auth.tenantId,
      actorUserId: auth.sub,
      name: body.name,
      slug: body.slug,
      settings: body.settings,
    });

    return ok(data, 201);
  } catch (error) {
    return handleError(error);
  }
}
