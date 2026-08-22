import { baseInfoService } from "@/Application/baseInfoService";
import { systemConfigUpsertSchema } from "@/API/schemas";
import { requireAuth, requirePermission } from "@/Shared/auth";
import { handleError, ok, parseJson } from "@/Shared/http";

/** All system configurations (admin base info). */
export async function GET(req: Request) {
  try {
    const auth = await requireAuth(req);
    requirePermission(auth.permissions, "user:manage");
    const data = await baseInfoService.listConfigs(auth.tenantId ?? null);
    return ok(data);
  } catch (error) {
    return handleError(error);
  }
}

/** Create or update a system configuration key. */
export async function POST(req: Request) {
  try {
    const auth = await requireAuth(req);
    requirePermission(auth.permissions, "user:manage");

    const body = await parseJson(req, systemConfigUpsertSchema);
    const data = await baseInfoService.upsertConfig({
      tenantId: auth.tenantId ?? null,
      actorUserId: auth.sub,
      key: body.key,
      value: body.value,
      isSecretRef: body.isSecretRef,
    });
    return ok(data, 201);
  } catch (error) {
    return handleError(error);
  }
}
