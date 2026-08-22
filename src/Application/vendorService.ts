import { AppError } from "@/Shared/errors";
import { VendorRepository } from "@/Infrastructure/repositories/vendorRepository";
import { IdentityRepository } from "@/Infrastructure/repositories/identityRepository";
import { hashPassword } from "@/Shared/security";
import { writeAuditLog } from "@/Shared/audit";

const vendorRepo = new VendorRepository();
const identityRepo = new IdentityRepository();

export class VendorService {
  async createVendor(input: {
    tenantId: string;
    ownerUserId: string;
    legalName: string;
    nationalId: string;
    businessInfo?: Record<string, unknown>;
    financialInfo?: Record<string, unknown>;
  }) {
    const vendor = await vendorRepo.createVendor(input);

    await writeAuditLog({
      tenantId: input.tenantId,
      actorUserId: input.ownerUserId,
      action: "vendor.create",
      resource: "vendor",
      resourceId: vendor.id,
      messageFa: `فروشنده ${vendor.legalName} ایجاد شد`,
    });

    return vendor;
  }

  /**
   * Admin creates a vendor together with (or linked to) its owner user.
   * When ownerPhone is given we find-or-create the user, ensure the vendor
   * role is assigned, and make that user the owner. Otherwise the acting
   * admin's own user becomes the owner (legacy behaviour).
   */
  async createVendorWithOwner(input: {
    tenantId: string;
    actorUserId: string;
    legalName: string;
    nationalId: string;
    ownerFullName?: string;
    ownerPhone?: string;
    ownerPassword?: string;
    ownerUserId?: string;
    businessInfo?: Record<string, unknown>;
    financialInfo?: Record<string, unknown>;
  }) {
    let ownerUserId = input.actorUserId;

    if (input.ownerPhone) {
      let owner = await identityRepo.findUserByPhone(input.ownerPhone);
      if (!owner) {
        const passwordHash = await hashPassword(input.ownerPassword ?? "Vendor@1403");
        owner = await identityRepo.createUser({
          tenantId: input.tenantId,
          fullName: input.ownerFullName ?? input.legalName,
          phone: input.ownerPhone,
          passwordHash,
        });
      }
      const role = await identityRepo.getRoleByCode("vendor");
      if (role) {
        await identityRepo.assignRole(owner.id, role.id);
      }
      ownerUserId = owner.id;
    } else if (input.ownerUserId) {
      ownerUserId = input.ownerUserId;
    }

    const vendor = await vendorRepo.createVendor({
      tenantId: input.tenantId,
      ownerUserId,
      legalName: input.legalName,
      nationalId: input.nationalId,
      businessInfo: input.businessInfo,
      financialInfo: input.financialInfo,
    });

    await writeAuditLog({
      tenantId: input.tenantId,
      actorUserId: input.actorUserId,
      action: "vendor.create",
      resource: "vendor",
      resourceId: vendor.id,
      messageFa: `فروشنده ${vendor.legalName} ایجاد شد`,
    });

    return vendor;
  }

  async listVendors(tenantId: string) {
    return vendorRepo.listVendorsByTenant(tenantId);
  }

  /** The vendor profile of the currently authenticated vendor owner. */
  async getMyVendor(tenantId: string, userId: string) {
    const vendor = await vendorRepo.findVendorByOwner(tenantId, userId);
    if (!vendor) {
      throw new AppError("فروشنده‌ای برای این حساب ثبت نشده است", 404, "VENDOR_NOT_FOUND");
    }
    return vendor;
  }

  async updateVendor(input: {
    tenantId: string;
    actorUserId: string;
    vendorId: string;
    patch: {
      legalName?: string;
      nationalId?: string;
      verificationStatus?: "pending" | "verified" | "suspended" | "rejected";
      businessInfo?: Record<string, unknown>;
      financialInfo?: Record<string, unknown>;
    };
    allowAll: boolean;
  }) {
    const vendor = await vendorRepo.findVendorById(input.vendorId, input.tenantId);
    if (!vendor) {
      throw new AppError("فروشنده یافت نشد", 404, "VENDOR_NOT_FOUND");
    }
    if (!input.allowAll) {
      // Vendors may edit their own profile, but never their verification status.
      if (vendor.ownerUserId !== input.actorUserId) {
        throw new AppError("دسترسی به این فروشنده ندارید", 403, "FORBIDDEN");
      }
      delete input.patch.verificationStatus;
    }

    const updated = await vendorRepo.updateVendor(input.vendorId, input.tenantId, input.patch);

    await writeAuditLog({
      tenantId: input.tenantId,
      actorUserId: input.actorUserId,
      action: "vendor.update",
      resource: "vendor",
      resourceId: input.vendorId,
      messageFa: `فروشنده ${updated?.legalName ?? vendor.legalName} ویرایش شد`,
    });

    return updated;
  }

  async createStore(input: {
    tenantId: string;
    vendorId: string;
    actorUserId: string;
    name: string;
    slug: string;
    settings?: Record<string, unknown>;
  }) {
    const vendor = await vendorRepo.findVendorById(input.vendorId, input.tenantId);
    if (!vendor) {
      throw new AppError("فروشنده یافت نشد", 404, "VENDOR_NOT_FOUND");
    }

    const store = await vendorRepo.createStore(input);

    await writeAuditLog({
      tenantId: input.tenantId,
      actorUserId: input.actorUserId,
      action: "store.create",
      resource: "store",
      resourceId: store.id,
      messageFa: `فروشگاه ${store.name} ایجاد شد`,
    });

    return store;
  }

  async listStores(tenantId: string, vendorId: string) {
    return vendorRepo.listStores(vendorId, tenantId);
  }

  /** Stores owned by the currently authenticated vendor user. */
  async listStoresByOwnerUser(tenantId: string, userId: string) {
    return vendorRepo.listStoresByOwnerUser(tenantId, userId);
  }

  /** All stores in a tenant (admin). */
  async listAllStoresInTenant(tenantId: string) {
    return vendorRepo.listAllStoresInTenant(tenantId);
  }

  /** Create a store under the acting user's own vendor. */
  async createStoreForOwner(input: {
    tenantId: string;
    actorUserId: string;
    name: string;
    slug: string;
    settings?: Record<string, unknown>;
  }) {
    const vendor = await vendorRepo.findVendorByOwner(input.tenantId, input.actorUserId);
    if (!vendor) {
      throw new AppError("فروشنده‌ای برای این حساب ثبت نشده است", 404, "VENDOR_NOT_FOUND");
    }
    return this.createStore({
      tenantId: input.tenantId,
      vendorId: vendor.id,
      actorUserId: input.actorUserId,
      name: input.name,
      slug: input.slug,
      settings: input.settings,
    });
  }

  async getStore(tenantId: string, storeId: string) {
    const store = await vendorRepo.findStoreById(storeId, tenantId);
    if (!store) {
      throw new AppError("فروشگاه یافت نشد", 404, "STORE_NOT_FOUND");
    }
    return store;
  }

  /** Vendors may only modify their own stores; admins may modify any store. */
  private async assertStoreAccess(tenantId: string, actorUserId: string, storeId: string, allowAll: boolean) {
    const store = await vendorRepo.findStoreById(storeId, tenantId);
    if (!store) {
      throw new AppError("فروشگاه یافت نشد", 404, "STORE_NOT_FOUND");
    }
    if (allowAll) return store;

    const vendor = await vendorRepo.findVendorById(store.vendorId, tenantId);
    if (!vendor || vendor.ownerUserId !== actorUserId) {
      throw new AppError("دسترسی به این فروشگاه ندارید", 403, "FORBIDDEN");
    }
    return store;
  }

  async updateStore(input: {
    tenantId: string;
    actorUserId: string;
    storeId: string;
    patch: {
      name?: string;
      slug?: string;
      status?: "draft" | "active" | "inactive";
      settings?: Record<string, unknown>;
    };
    allowAll: boolean;
  }) {
    const store = await this.assertStoreAccess(input.tenantId, input.actorUserId, input.storeId, input.allowAll);
    if (!input.allowAll) {
      // Vendors can deactivate but not re-activate a store without an admin.
      delete input.patch.status;
      if (input.patch.slug) {
        throw new AppError("تغییر شناسه (slug) فروشگاه فقط توسط ادمین مجاز است", 403, "FORBIDDEN");
      }
    }

    const updated = await vendorRepo.updateStore(input.storeId, input.tenantId, input.patch);

    await writeAuditLog({
      tenantId: input.tenantId,
      actorUserId: input.actorUserId,
      action: "store.update",
      resource: "store",
      resourceId: input.storeId,
      messageFa: `فروشگاه ${updated?.name ?? store.name} ویرایش شد`,
    });

    return updated;
  }

  async archiveStore(input: {
    tenantId: string;
    actorUserId: string;
    storeId: string;
    allowAll: boolean;
  }) {
    await this.assertStoreAccess(input.tenantId, input.actorUserId, input.storeId, input.allowAll);

    const updated = await vendorRepo.archiveStore(input.storeId, input.tenantId);

    await writeAuditLog({
      tenantId: input.tenantId,
      actorUserId: input.actorUserId,
      action: "store.archive",
      resource: "store",
      resourceId: input.storeId,
      messageFa: `فروشگاه غیرفعال شد`,
    });

    return updated;
  }

  async addStaff(input: {
    tenantId: string;
    actorUserId: string;
    storeId: string;
    userId: string;
    roleCode: string;
  }) {
    const store = await vendorRepo.findStoreById(input.storeId, input.tenantId);
    if (!store) {
      throw new AppError("فروشگاه یافت نشد", 404, "STORE_NOT_FOUND");
    }

    const staff = await vendorRepo.addStaff({
      storeId: input.storeId,
      userId: input.userId,
      roleCode: input.roleCode,
    });

    await writeAuditLog({
      tenantId: input.tenantId,
      actorUserId: input.actorUserId,
      action: "store.staff.upsert",
      resource: "store_staff",
      resourceId: staff.id,
      messageFa: `کاربر به‌عنوان ${staff.roleCode} به پرسنل فروشگاه افزوده شد`,
    });

    return staff;
  }

  async listStaff(tenantId: string, storeId: string) {
    const store = await vendorRepo.findStoreById(storeId, tenantId);
    if (!store) {
      throw new AppError("فروشگاه یافت نشد", 404, "STORE_NOT_FOUND");
    }

    return vendorRepo.listStaff(storeId);
  }
}

export const vendorService = new VendorService();
