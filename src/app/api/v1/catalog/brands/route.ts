import { catalogService } from "@/Application/catalogService";
import { createBrandSchema } from "@/API/schemas";
import { requireAuth, requirePermission } from "@/Shared/auth";
import { handleError, ok, parseJson } from "@/Shared/http";

export async function GET(req: Request) {
  try {
    const auth = await requireAuth(req);
    const data = await catalogService.listBrands(auth.tenantId ?? null);
    return ok(data);
  } catch (error) {
    return handleError(error);
  }
}

export async function POST(req: Request) {
  try {
    const auth = await requireAuth(req);
    requirePermission(auth.permissions, "product:manage");

    const body = await parseJson(req, createBrandSchema);
    const data = await catalogService.createBrand({
      tenantId: auth.tenantId ?? null,
      name: body.name,
      slug: body.slug,
    });
    return ok(data, 201);
  } catch (error) {
    return handleError(error);
  }
}
