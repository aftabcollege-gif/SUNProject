import { customerService } from "@/Application/customerService";
import { activitySchema } from "@/API/schemas";
import { AppError } from "@/Shared/errors";
import { requireAuth, requirePermission } from "@/Shared/auth";
import { handleError, ok, parseJson } from "@/Shared/http";

export async function GET(req: Request) {
  try {
    const auth = await requireAuth(req);
    const hasManage = auth.permissions.includes("crm:manage");
    const hasRead = auth.permissions.includes("crm:read") || hasManage;
    if (!hasRead) {
      throw new AppError("دسترسی کافی ندارید", 403, "FORBIDDEN_PERMISSION");
    }

    if (!auth.tenantId) {
      return Response.json(
        { success: false, error: { code: "TENANT_REQUIRED", message: "شناسه Tenant لازم است" } },
        { status: 422 }
      );
    }

    const url = new URL(req.url);
    const customerId = url.searchParams.get("customerId") ?? undefined;
    if (!hasManage && !customerId) {
      throw new AppError("برای مشتریان فروشنده، customerId لازم است", 422, "INVALID_INPUT");
    }

    const data = await customerService.listActivities(auth.tenantId, customerId);
    return ok(data);
  } catch (error) {
    return handleError(error);
  }
}

export async function POST(req: Request) {
  try {
    const auth = await requireAuth(req);

    const body = await parseJson(req, activitySchema);
    const data = await customerService.trackActivity({
      userId: auth.sub,
      tenantId: auth.tenantId ?? undefined,
      type: body.type,
      meta: body.meta,
    });

    return ok(data, 201);
  } catch (error) {
    return handleError(error);
  }
}
