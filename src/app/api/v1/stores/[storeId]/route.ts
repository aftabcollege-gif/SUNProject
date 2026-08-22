import { vendorService } from "@/Application/vendorService";
import { updateStoreSchema } from "@/API/schemas";
import { requireAuth, requirePermission } from "@/Shared/auth";
import { handleError, ok, parseJson } from "@/Shared/http";

type Params = { params: Promise<{ storeId: string }> };

export async function GET(req: Request, { params }: Params) {
  try {
    const auth = await requireAuth(req);
    requirePermission(auth.permissions, "store:manage");
    if (!auth.tenantId) {
      return Response.json({ success: false, error: { code: "TENANT_REQUIRED", message: "شناسه Tenant لازم است" } }, { status: 422 });
    }
    const { storeId } = await params;
    const data = await vendorService.getStore(auth.tenantId, storeId);
    return ok(data);
  } catch (error) {
    return handleError(error);
  }
}

/** Update a store. Vendors update their own stores; admins update any. */
export async function PUT(req: Request, { params }: Params) {
  try {
    const auth = await requireAuth(req);
    requirePermission(auth.permissions, "store:manage");
    if (!auth.tenantId) {
      return Response.json({ success: false, error: { code: "TENANT_REQUIRED", message: "شناسه Tenant لازم است" } }, { status: 422 });
    }
    const { storeId } = await params;
    const body = await parseJson(req, updateStoreSchema);
    const allowAll = auth.permissions.includes("vendor:manage");

    const data = await vendorService.updateStore({
      tenantId: auth.tenantId,
      actorUserId: auth.sub,
      storeId,
      patch: body,
      allowAll,
    });
    return ok(data);
  } catch (error) {
    return handleError(error);
  }
}

/** Soft-archive a store (sets status = inactive). */
export async function DELETE(req: Request, { params }: Params) {
  try {
    const auth = await requireAuth(req);
    requirePermission(auth.permissions, "store:manage");
    if (!auth.tenantId) {
      return Response.json({ success: false, error: { code: "TENANT_REQUIRED", message: "شناسه Tenant لازم است" } }, { status: 422 });
    }
    const { storeId } = await params;
    const allowAll = auth.permissions.includes("vendor:manage");

    const data = await vendorService.archiveStore({
      tenantId: auth.tenantId,
      actorUserId: auth.sub,
      storeId,
      allowAll,
    });
    return ok(data);
  } catch (error) {
    return handleError(error);
  }
}
