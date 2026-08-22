import { customerService } from "@/Application/customerService";
import { customerAddressUpdateSchema } from "@/API/schemas";
import { AppError } from "@/Shared/errors";
import { requireAuth } from "@/Shared/auth";
import { handleError, ok, parseJson } from "@/Shared/http";

type Params = { params: Promise<{ addressId: string }> };

export async function PUT(req: Request, { params }: Params) {
  try {
    const auth = await requireAuth(req);
    if (!auth.tenantId) {
      throw new AppError("tenant الزامی است", 422, "TENANT_REQUIRED");
    }
    const { addressId } = await params;
    const body = await parseJson(req, customerAddressUpdateSchema);
    const data = await customerService.updateAddress({
      userId: auth.sub,
      tenantId: auth.tenantId,
      addressId,
      patch: body,
    });
    return ok(data);
  } catch (error) {
    return handleError(error);
  }
}

export async function DELETE(req: Request, { params }: Params) {
  try {
    const auth = await requireAuth(req);
    if (!auth.tenantId) {
      throw new AppError("tenant الزامی است", 422, "TENANT_REQUIRED");
    }
    const { addressId } = await params;
    const data = await customerService.deleteAddress({
      userId: auth.sub,
      tenantId: auth.tenantId,
      addressId,
    });
    return ok(data);
  } catch (error) {
    return handleError(error);
  }
}
