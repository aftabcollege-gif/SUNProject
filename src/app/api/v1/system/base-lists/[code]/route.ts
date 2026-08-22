import { baseInfoService } from "@/Application/baseInfoService";
import { requireAuth } from "@/Shared/auth";
import { handleError, ok } from "@/Shared/http";

type Params = { params: Promise<{ code: string }> };

/** A single base list with its items (used to populate a dropdown/combo by code). */
export async function GET(req: Request, { params }: Params) {
  try {
    const auth = await requireAuth(req);
    const { code } = await params;
    const data = await baseInfoService.getList(auth.tenantId, code);
    return ok(data);
  } catch (error) {
    return handleError(error);
  }
}
