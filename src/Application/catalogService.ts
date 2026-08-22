import { AppError } from "@/Shared/errors";
import { CatalogRepository } from "@/Infrastructure/repositories/catalogRepository";
import { writeAuditLog } from "@/Shared/audit";

const catalogRepo = new CatalogRepository();

export class CatalogService {
  async createCategory(input: { tenantId?: string | null; name: string; slug: string; parentId?: string | null }) {
    return catalogRepo.createCategory(input);
  }

  async listCategories(tenantId?: string | null) {
    return catalogRepo.listCategories(tenantId);
  }

  async updateCategory(
    input: { tenantId: string | null; categoryId: string; actorUserId: string },
    patch: { name?: string; slug?: string; parentId?: string | null; isActive?: boolean }
  ) {
    const updated = await catalogRepo.updateCategory(input.categoryId, input.tenantId, patch);
    if (!updated) {
      throw new AppError("دسته‌بندی یافت نشد", 404, "CATEGORY_NOT_FOUND");
    }
    await writeAuditLog({
      tenantId: input.tenantId,
      actorUserId: input.actorUserId,
      action: "category.update",
      resource: "category",
      resourceId: input.categoryId,
      messageFa: `دسته‌بندی ${updated.name} ویرایش شد`,
    });
    return updated;
  }

  async deleteCategory(input: { tenantId: string | null; categoryId: string; actorUserId: string }) {
    const removed = await catalogRepo.deleteCategory(input.categoryId, input.tenantId);
    if (!removed) {
      throw new AppError("دسته‌بندی یافت نشد", 404, "CATEGORY_NOT_FOUND");
    }
    await writeAuditLog({
      tenantId: input.tenantId,
      actorUserId: input.actorUserId,
      action: "category.delete",
      resource: "category",
      resourceId: input.categoryId,
      messageFa: `دسته‌بندی ${removed.name} حذف شد`,
    });
    return removed;
  }

  async createBrand(input: { tenantId?: string | null; name: string; slug: string }) {
    return catalogRepo.createBrand(input);
  }

  async listBrands(tenantId?: string | null) {
    return catalogRepo.listBrands(tenantId);
  }

  async updateBrand(
    input: { tenantId: string | null; brandId: string; actorUserId: string },
    patch: { name?: string; slug?: string }
  ) {
    const updated = await catalogRepo.updateBrand(input.brandId, input.tenantId, patch);
    if (!updated) {
      throw new AppError("برند یافت نشد", 404, "BRAND_NOT_FOUND");
    }
    await writeAuditLog({
      tenantId: input.tenantId,
      actorUserId: input.actorUserId,
      action: "brand.update",
      resource: "brand",
      resourceId: input.brandId,
      messageFa: `برند ${updated.name} ویرایش شد`,
    });
    return updated;
  }

  async deleteBrand(input: { tenantId: string | null; brandId: string; actorUserId: string }) {
    const removed = await catalogRepo.deleteBrand(input.brandId, input.tenantId);
    if (!removed) {
      throw new AppError("برند یافت نشد", 404, "BRAND_NOT_FOUND");
    }
    await writeAuditLog({
      tenantId: input.tenantId,
      actorUserId: input.actorUserId,
      action: "brand.delete",
      resource: "brand",
      resourceId: input.brandId,
      messageFa: `برند ${removed.name} حذف شد`,
    });
    return removed;
  }

  async createProduct(input: {
    tenantId: string;
    actorUserId: string;
    storeId: string;
    categoryId?: string | null;
    title: string;
    description: string;
    basePrice: string;
    discountPercent?: string;
    minStockLevel?: number;
    reorderPoint?: number;
    imageUrl?: string | null;
    commissionType?: "percent" | "fixed";
    commissionValue?: string;
    attributes?: Record<string, unknown>;
    variants: Array<{
      sku: string;
      title: string;
      price: string;
      stockQty: number;
      isDefault?: boolean;
      attributes?: Record<string, unknown>;
    }>;
  }) {
    if (input.variants.length === 0) {
      throw new AppError("حداقل یک واریانت برای محصول لازم است", 422, "VARIANT_REQUIRED");
    }

    const product = await catalogRepo.createProduct({
      tenantId: input.tenantId,
      storeId: input.storeId,
      categoryId: input.categoryId,
      title: input.title,
      description: input.description,
      basePrice: input.basePrice,
      discountPercent: input.discountPercent,
      minStockLevel: input.minStockLevel,
      reorderPoint: input.reorderPoint,
      imageUrl: input.imageUrl,
      commissionType: input.commissionType,
      commissionValue: input.commissionValue,
      attributes: input.attributes,
    });

    const variants = [];
    for (const variant of input.variants) {
      const created = await catalogRepo.createVariant({ productId: product.id, ...variant });
      variants.push(created);

      await catalogRepo.createInventoryMovement({
        productVariantId: created.id,
        movementType: "in",
        quantity: variant.stockQty,
        reason: "ثبت اولیه موجودی محصول",
        referenceType: "product",
        referenceId: product.id,
        createdBy: input.actorUserId,
      });
    }

    await writeAuditLog({
      tenantId: input.tenantId,
      actorUserId: input.actorUserId,
      action: "product.create",
      resource: "product",
      resourceId: product.id,
      messageFa: `محصول ${product.title} ایجاد شد`,
    });

    return { product, variants };
  }

  async listProducts(storeId: string, tenantId: string) {
    return catalogRepo.listProductsByStore(storeId, tenantId);
  }

  async listProductsByTenant(tenantId: string) {
    return catalogRepo.listProductsByTenant(tenantId);
  }

  async getProductDetail(tenantId: string, productId: string) {
    const product = await catalogRepo.findProductInTenant(tenantId, productId);
    if (!product) {
      throw new AppError("محصول یافت نشد", 404, "PRODUCT_NOT_FOUND");
    }
    const variants = await catalogRepo.listVariantsByProduct(productId);
    return { product, variants };
  }

  async updateProduct(input: {
    tenantId: string;
    actorUserId: string;
    productId: string;
    patch: {
      title?: string;
      description?: string;
      basePrice?: string;
      discountPercent?: string;
      status?: "draft" | "published" | "archived";
      categoryId?: string | null;
      imageUrl?: string | null;
      commissionType?: "percent" | "fixed";
      commissionValue?: string;
    };
  }) {
    const existing = await catalogRepo.findProductInTenant(input.tenantId, input.productId);
    if (!existing) {
      throw new AppError("محصول یافت نشد", 404, "PRODUCT_NOT_FOUND");
    }

    const updated = await catalogRepo.updateProduct(input.tenantId, input.productId, input.patch);
    await writeAuditLog({
      tenantId: input.tenantId,
      actorUserId: input.actorUserId,
      action: "product.update",
      resource: "product",
      resourceId: input.productId,
      messageFa: `محصول ${updated?.title ?? input.productId} ویرایش شد`,
    });
    return updated;
  }

  async deleteProduct(input: { tenantId: string; actorUserId: string; productId: string }) {
    const existing = await catalogRepo.findProductInTenant(input.tenantId, input.productId);
    if (!existing) {
      throw new AppError("محصول یافت نشد", 404, "PRODUCT_NOT_FOUND");
    }

    const removed = await catalogRepo.softDeleteProduct(input.tenantId, input.productId);
    await writeAuditLog({
      tenantId: input.tenantId,
      actorUserId: input.actorUserId,
      action: "product.delete",
      resource: "product",
      resourceId: input.productId,
      messageFa: `محصول ${existing.title} حذف شد`,
    });
    return removed;
  }

  async adjustInventory(input: {
    tenantId: string;
    actorUserId: string;
    variantId: string;
    movementType: "in" | "out" | "adjustment";
    quantity: number;
    reason: string;
    referenceType?: string;
    referenceId?: string;
  }) {
    const variant = await catalogRepo.findVariantInTenant(input.tenantId, input.variantId);
    if (!variant) {
      throw new AppError("واریانت یافت نشد", 404, "VARIANT_NOT_FOUND");
    }

    const sign = input.movementType === "out" ? -1 : 1;
    const newStock = variant.stockQty + sign * input.quantity;
    if (newStock < 0) {
      throw new AppError("موجودی منفی مجاز نیست", 422, "NEGATIVE_STOCK");
    }

    const updated = await catalogRepo.updateVariantStock(variant.id, newStock);
    await catalogRepo.createInventoryMovement({
      productVariantId: variant.id,
      movementType: input.movementType,
      quantity: input.quantity,
      reason: input.reason,
      referenceType: input.referenceType,
      referenceId: input.referenceId,
      createdBy: input.actorUserId,
    });

    return updated;
  }

  async inventoryHistory(tenantId: string, variantId: string) {
    const variant = await catalogRepo.findVariantInTenant(tenantId, variantId);
    if (!variant) {
      throw new AppError("واریانت یافت نشد", 404, "VARIANT_NOT_FOUND");
    }

    return catalogRepo.listInventoryMovementsByTenant(tenantId, variantId);
  }
}

export const catalogService = new CatalogService();
