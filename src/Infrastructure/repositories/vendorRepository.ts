import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { storeStaff, stores, vendors } from "@/db/schema";

export class VendorRepository {
  async createVendor(input: {
    tenantId: string;
    ownerUserId: string;
    legalName: string;
    nationalId: string;
    businessInfo?: Record<string, unknown>;
    financialInfo?: Record<string, unknown>;
  }) {
    const rows = await db
      .insert(vendors)
      .values({
        ...input,
        businessInfo: input.businessInfo ?? {},
        financialInfo: input.financialInfo ?? {},
      })
      .returning();
    return rows[0];
  }

  async listVendorsByTenant(tenantId: string) {
    return db.select().from(vendors).where(eq(vendors.tenantId, tenantId));
  }

  /** Stores owned by a given user (vendor owner) within a tenant. */
  async listStoresByOwnerUser(tenantId: string, userId: string) {
    return db
      .select({ store: stores, vendorId: vendors.id, legalName: vendors.legalName })
      .from(stores)
      .innerJoin(vendors, eq(vendors.id, stores.vendorId))
      .where(and(eq(vendors.ownerUserId, userId), eq(vendors.tenantId, tenantId)));
  }

  /** All stores in a tenant (admin). */
  async listAllStoresInTenant(tenantId: string) {
    return db
      .select({ store: stores, vendorId: vendors.id, legalName: vendors.legalName })
      .from(stores)
      .innerJoin(vendors, eq(vendors.id, stores.vendorId))
      .where(eq(stores.tenantId, tenantId));
  }

  async findVendorById(vendorId: string, tenantId: string) {
    const rows = await db
      .select()
      .from(vendors)
      .where(and(eq(vendors.id, vendorId), eq(vendors.tenantId, tenantId)))
      .limit(1);

    return rows[0] ?? null;
  }

  /** The vendor owned by the given user (vendor owner). */
  async findVendorByOwner(tenantId: string, ownerUserId: string) {
    const rows = await db
      .select()
      .from(vendors)
      .where(and(eq(vendors.ownerUserId, ownerUserId), eq(vendors.tenantId, tenantId)))
      .limit(1);

    return rows[0] ?? null;
  }

  async updateVendor(
    vendorId: string,
    tenantId: string,
    patch: {
      legalName?: string;
      nationalId?: string;
      verificationStatus?: "pending" | "verified" | "suspended" | "rejected";
      businessInfo?: Record<string, unknown>;
      financialInfo?: Record<string, unknown>;
    }
  ) {
    const rows = await db
      .update(vendors)
      .set({ ...patch, updatedAt: new Date() })
      .where(and(eq(vendors.id, vendorId), eq(vendors.tenantId, tenantId)))
      .returning();

    return rows[0] ?? null;
  }

  async createStore(input: {
    tenantId: string;
    vendorId: string;
    name: string;
    slug: string;
    settings?: Record<string, unknown>;
  }) {
    const rows = await db
      .insert(stores)
      .values({
        tenantId: input.tenantId,
        vendorId: input.vendorId,
        name: input.name,
        slug: input.slug,
        settings: input.settings ?? {},
        status: "active",
      })
      .returning();
    return rows[0];
  }

  async listStores(vendorId: string, tenantId: string) {
    return db
      .select()
      .from(stores)
      .where(and(eq(stores.vendorId, vendorId), eq(stores.tenantId, tenantId)));
  }

  async findStoreById(storeId: string, tenantId: string) {
    const rows = await db
      .select()
      .from(stores)
      .where(and(eq(stores.id, storeId), eq(stores.tenantId, tenantId)))
      .limit(1);
    return rows[0] ?? null;
  }

  async updateStore(
    storeId: string,
    tenantId: string,
    patch: {
      name?: string;
      slug?: string;
      status?: "draft" | "active" | "inactive";
      settings?: Record<string, unknown>;
    }
  ) {
    const rows = await db
      .update(stores)
      .set({ ...patch, updatedAt: new Date() })
      .where(and(eq(stores.id, storeId), eq(stores.tenantId, tenantId)))
      .returning();

    return rows[0] ?? null;
  }

  /** Soft archive: deactivate the store and keep all history. */
  async archiveStore(storeId: string, tenantId: string) {
    const rows = await db
      .update(stores)
      .set({ status: "inactive", updatedAt: new Date() })
      .where(and(eq(stores.id, storeId), eq(stores.tenantId, tenantId)))
      .returning();

    return rows[0] ?? null;
  }

  async addStaff(input: { storeId: string; userId: string; roleCode: string }) {
    const rows = await db
      .insert(storeStaff)
      .values({
        storeId: input.storeId,
        userId: input.userId,
        roleCode: input.roleCode,
        isActive: true,
      })
      .onConflictDoUpdate({
        target: [storeStaff.storeId, storeStaff.userId],
        set: { roleCode: input.roleCode, isActive: true },
      })
      .returning();

    return rows[0];
  }

  async listStaff(storeId: string) {
    return db.select().from(storeStaff).where(eq(storeStaff.storeId, storeId));
  }
}
