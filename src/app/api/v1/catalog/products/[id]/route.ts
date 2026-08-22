import { catalogService } from "@/Application/catalogService";
import { updateProductSchema } from "@/API/schemas";
import { AppError } from "@/Shared/errors";
import { requireAuth, requirePermission } from "@/Shared/auth";
import { handleError, ok, parseJson } from "@/Shared/http";

type Params = { params: Promise<{ id: string }> };

export async function GET(req: Request, { params }: Params) {
  try {
    const auth = await requireAuth(req);
    if (!auth.tenantId) {
      throw new AppError("tenant الزامی است", 422, "TENANT_REQUIRED");
    }
    const { id } = await params;
    const data = await catalogService.getProductDetail(auth.tenantId, id);
    return ok(data);
  } catch (error) {
    return handleError(error);
  }
}

export async function PUT(req: Request, { params }: Params) {
  try {
    const auth = await requireAuth(req);
    requirePermission(auth.permissions, "product:manage");
    if (!auth.tenantId) {
      throw new AppError("tenant الزامی است", 422, "TENANT_REQUIRED");
    }
    const { id } = await params;
    const body = await parseJson(req, updateProductSchema);

    const data = await catalogService.updateProduct({
      tenantId: auth.tenantId,
      actorUserId: auth.sub,
      productId: id,
      patch: {
        title: body.title,
        description: body.description,
        basePrice: body.basePrice?.toFixed(2),
        discountPercent: body.discountPercent?.toFixed(2),
        status: body.status,
        categoryId: body.categoryId ?? undefined,
        imageUrl: body.imageUrl ?? undefined,
        commissionType: body.commissionType,
        commissionValue: body.commissionValue?.toFixed(2),
      },
    });

    return ok(data);
  } catch (error) {
    return handleError(error);
  }
}

export async function DELETE(req: Request, { params }: Params) {
  try {
    const auth = await requireAuth(req);
    requirePermission(auth.permissions, "product:manage");
    if (!auth.tenantId) {
      throw new AppError("tenant الزامی است", 422, "TENANT_REQUIRED");
    }
    const { id } = await params;
    const data = await catalogService.deleteProduct({
      tenantId: auth.tenantId,
      actorUserId: auth.sub,
      productId: id,
    });
    return ok(data);
  } catch (error) {
    return handleError(error);
  }
}
