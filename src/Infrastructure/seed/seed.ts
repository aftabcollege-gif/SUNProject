import { db } from "@/db";
import {
  permissions,
  productVariants,
  products,
  rolePermissions,
  roles,
  stores,
  systemConfigurations,
  tenants,
  userRoles,
  users,
  vendors,
} from "@/db/schema";
import { and, eq } from "drizzle-orm";
import bcrypt from "bcryptjs";

const defaultPermissions = [
  "vendor:manage",
  "store:manage",
  "product:manage",
  "inventory:manage",
  "order:create",
  "order:read_self",
  "order:read",
  "order:update",
  "payment:manage",
  "crm:read",
  "crm:write",
  "crm:manage",
  "user:manage",
  "audit:read",
  "cart:manage",
  "review:create",
];

const rolePermissionMap: Record<string, string[]> = {
  super_admin: ["*"],
  admin: [
    "vendor:manage",
    "store:manage",
    "product:manage",
    "inventory:manage",
    "order:read",
    "order:update",
    "payment:manage",
    "crm:manage",
    "user:manage",
    "audit:read",
  ],
  vendor: ["store:manage", "product:manage", "inventory:manage", "order:read", "order:update", "crm:read"],
  staff: ["product:manage", "order:read", "order:update", "crm:write"],
  customer: ["cart:manage", "order:create", "order:read_self", "review:create"],
};

const roleCodes = ["super_admin", "admin", "vendor", "staff", "customer"];

export async function runSeed() {
  const tenantRows = await db
    .insert(tenants)
    .values({ name: "SUN Main Tenant", code: "sun-main", isActive: true })
    .onConflictDoNothing()
    .returning({ id: tenants.id });

  let tenantId = tenantRows[0]?.id;
  if (!tenantId) {
    const existing = await db.select({ id: tenants.id }).from(tenants).where(eq(tenants.code, "sun-main")).limit(1);
    tenantId = existing[0]?.id;
  }

  if (!tenantId) {
    throw new Error("Unable to create or find default tenant");
  }

  for (const code of roleCodes) {
    await db
      .insert(roles)
      .values({
        tenantId,
        code,
        name: code,
        description: `System role: ${code}`,
        isSystem: true,
      })
      .onConflictDoNothing();
  }

  for (const code of defaultPermissions) {
    await db
      .insert(permissions)
      .values({ code, description: `Permission for ${code}` })
      .onConflictDoNothing();
  }

  const roleRows = await db.select({ id: roles.id, code: roles.code }).from(roles).where(eq(roles.tenantId, tenantId));
  const permissionRows = await db.select({ id: permissions.id, code: permissions.code }).from(permissions);

  const permissionByCode = new Map(permissionRows.map((p) => [p.code, p.id]));

  for (const role of roleRows) {
    const grants = rolePermissionMap[role.code] ?? [];
    for (const grant of grants) {
      if (grant === "*") continue;
      const permissionId = permissionByCode.get(grant);
      if (!permissionId) continue;

      await db
        .insert(rolePermissions)
        .values({ roleId: role.id, permissionId })
        .onConflictDoNothing();
    }
  }

  await db
    .insert(systemConfigurations)
    .values({
      tenantId,
      key: "platform.default_currency",
      value: { currency: "IRR" },
      isSecretRef: false,
    })
    .onConflictDoNothing();

  await seedSuncandelCatalog(tenantId);

  return { tenantId };
}

/**
 * Seeds a real vendor + store for suncandel.ir with a starter product catalog.
 * Idempotent: safe to run multiple times. Login for the vendor owner:
 *   phone: 09120000001   password: Suncandel@1403
 */
async function seedSuncandelCatalog(tenantId: string) {
  const phone = "09120000001";

  // 1) Vendor owner user
  let vendorUserRows = await db.select().from(users).where(eq(users.phone, phone)).limit(1);
  if (!vendorUserRows[0]) {
    const passwordHash = await bcrypt.hash("Suncandel@1403", 10);
    vendorUserRows = await db
      .insert(users)
      .values({
        tenantId,
        fullName: "مدیر فروشگاه سان کندل",
        phone,
        email: "owner@suncandel.ir",
        passwordHash,
        status: "active",
      })
      .returning();

    const vendorRoleRows = await db
      .select({ id: roles.id })
      .from(roles)
      .where(and(eq(roles.tenantId, tenantId), eq(roles.code, "vendor")))
      .limit(1);
    if (vendorRoleRows[0]) {
      await db
        .insert(userRoles)
        .values({ userId: vendorUserRows[0].id, roleId: vendorRoleRows[0].id })
        .onConflictDoNothing();
    }
  }
  const ownerId = vendorUserRows[0].id;

  // 2) Vendor
  let vendorRows = await db
    .select()
    .from(vendors)
    .where(and(eq(vendors.ownerUserId, ownerId), eq(vendors.tenantId, tenantId)))
    .limit(1);
  if (!vendorRows[0]) {
    vendorRows = await db
      .insert(vendors)
      .values({
        tenantId,
        ownerUserId: ownerId,
        legalName: "سان کندل (SUN Candle)",
        nationalId: "14001234567",
        verificationStatus: "verified",
        businessInfo: { website: "https://suncandel.ir", brand: "SUN", type: "candle_party" },
        financialInfo: {},
      })
      .returning();
  }
  const vendorId = vendorRows[0].id;

  // 3) Store
  let storeRows = await db
    .select()
    .from(stores)
    .where(and(eq(stores.slug, "suncandel"), eq(stores.tenantId, tenantId)))
    .limit(1);
  if (!storeRows[0]) {
    storeRows = await db
      .insert(stores)
      .values({
        tenantId,
        vendorId,
        name: "سان کندل",
        slug: "suncandel",
        settings: { domain: "suncandel.ir", defaultTheme: "minimalism" },
        status: "active",
      })
      .returning();
  }
  const storeId = storeRows[0].id;

  // 4) Starter catalog (commission demoed as both percent and fixed)
  const catalog: Array<{
    title: string;
    description: string;
    price: string;
    discount: string;
    stock: number;
    sku: string;
    image: string;
    commissionType: "percent" | "fixed";
    commissionValue: string;
  }> = [
    {
      title: "شمع دست‌ساز معطر اسطوخودوس",
      description: "شمع لوکس دست‌ساز با موم طبیعی و رایحه‌ی آرامش‌بخش اسطوخودوس، مناسب دکور و هدیه.",
      price: "329000",
      discount: "12",
      stock: 18,
      sku: "SUN-CL-LAV-01",
      image: "https://placehold.co/600x600/F5F3EF/A48A57?text=Lavender+Candle",
      commissionType: "percent",
      commissionValue: "10",
    },
    {
      title: "پکیج کامل تولد مینیمال طلایی",
      description: "ست کامل تزئین جشن تولد با تم طلایی، شامل بادکنک، شمع عددی و بسته‌بندی کادویی.",
      price: "599000",
      discount: "0",
      stock: 6,
      sku: "SUN-PT-BDAY-12",
      image: "https://placehold.co/600x600/F5F3EF/CAA45E?text=Golden+Birthday",
      commissionType: "fixed",
      commissionValue: "25000",
    },
    {
      title: "شمع تزئینی سه‌بعدی گل رز",
      description: "شمع تزئینی هنری با فرم گل رز، ایده‌آل برای میز پذیرایی و هدیه‌ی خاص.",
      price: "449000",
      discount: "8",
      stock: 12,
      sku: "SUN-CL-ROSE-03",
      image: "https://placehold.co/600x600/151515/CAA45E?text=Rose+Candle",
      commissionType: "percent",
      commissionValue: "12",
    },
    {
      title: "ست لوازم قنادی حرفه‌ای",
      description: "ابزار کامل قنادی و کیک‌پزی برای قنادان خانگی و حرفه‌ای با کیفیت صنعتی.",
      price: "749000",
      discount: "0",
      stock: 9,
      sku: "SUN-CK-PRO-44",
      image: "https://placehold.co/600x600/FFFFFF/A48A57?text=Confectionery+Kit",
      commissionType: "percent",
      commissionValue: "7",
    },
    {
      title: "باکس هدیه‌ی پریمیوم شمع و قهوه",
      description: "جعبه‌ی هدیه‌ی لوکس شامل شمع معطر، قهوه‌ی تخصصی و کارت تبریک اختصاصی.",
      price: "689000",
      discount: "15",
      stock: 0,
      sku: "SUN-GF-PREM-07",
      image: "https://placehold.co/600x600/F5F3EF/151515?text=Gift+Box",
      commissionType: "fixed",
      commissionValue: "40000",
    },
    {
      title: "شمع عددی تولت (ست ۰ تا ۹)",
      description: "شمعدان‌های عددی رنگی برای کیک تولد، رنگ‌بندی متنوع و قابل سفارش.",
      price: "189000",
      discount: "0",
      stock: 30,
      sku: "SUN-PT-NUM-09",
      image: "https://placehold.co/600x600/151515/FFFFFF?text=Number+Candles",
      commissionType: "percent",
      commissionValue: "9",
    },
  ];

  for (const item of catalog) {
    const existing = await db
      .select()
      .from(products)
      .where(and(eq(products.storeId, storeId), eq(products.title, item.title)))
      .limit(1);

    const productRow =
      existing[0] ??
      (
        await db
          .insert(products)
          .values({
            tenantId,
            storeId,
            title: item.title,
            description: item.description,
            basePrice: item.price,
            discountPercent: item.discount,
            imageUrl: item.image,
            commissionType: item.commissionType,
            commissionValue: item.commissionValue,
            status: "published",
            attributes: {},
          })
          .returning()
      )[0];

    const variantExisting = await db
      .select()
      .from(productVariants)
      .where(eq(productVariants.productId, productRow.id))
      .limit(1);
    if (!variantExisting[0]) {
      await db.insert(productVariants).values({
        productId: productRow.id,
        sku: item.sku,
        title: item.title,
        price: item.price,
        stockQty: item.stock,
        isDefault: true,
        attributes: {},
      });
    }
  }
}
