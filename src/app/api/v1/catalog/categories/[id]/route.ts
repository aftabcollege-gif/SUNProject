import { catalogService } from "@/Application/catalogService";
import { updateCategorySchema } from "@/API/schemas";
import { requireAuth, requirePermission } from "@/Shared/auth";
import { handleError, ok, parseJson } from "@/Shared/http";

type Params = { params: Promise<{ id: string }> };

export async function PUT(req: Request, { params }: Params) {
  try {
    const auth = await requireAuth(req);
    requirePermission(auth.permissions, "product:manage");

    const { id } = await params;
    const body = await parseJson(req, updateCategorySchema);
    const data = await catalogService.updateCategory(
      { tenantId: auth.tenantId ?? null, categoryId: id, actorUserId: auth.sub },
      body
    );
    return ok(data);
  } catch (error) {
    return handleError(error);
  }
}

export async function DELETE(req: Request, { params }: Params) {
  try {
    const auth = await requireAuth(req);
    requirePermission(auth.permissions, "product:manage");

    const { id } = await params;
    const data = await catalogService.deleteCategory({
      tenantId: auth.tenantId ?? null,
      categoryId: id,
      actorUserId: auth.sub,
    });
    return ok(data);
  } catch (error) {
    return handleError(error);
  }
}
