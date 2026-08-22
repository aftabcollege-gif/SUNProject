import { db } from "@/db";
import {
  baseListItems,
  baseLists,
  brands,
  categories,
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

  await seedSystemConfigs(tenantId);
  await seedBaseInfo(tenantId);
  await seedDemoUsers(tenantId);
  await seedSuncandelCatalog(tenantId);

  return { tenantId };
}

/**
 * Platform defaults used by the admin "اطلاعات پایه" section.
 */
async function seedSystemConfigs(tenantId: string) {
  const configs: Array<{ key: string; value: Record<string, unknown>; label: string }> = [
    {
      key: "platform.default_currency",
      value: { currency: "IRR", unit: "تومان" },
      label: "واحد پول",
    },
    {
      key: "platform.commission_default",
      value: { type: "percent", value: "10", label: "کمیسیون پیش‌فرض پلتفرم" },
      label: "کمیسیون پیش‌فرض",
    },
    {
      key: "store.default_theme",
      value: { theme: "minimalism" },
      label: "تم پیش‌فرض فروشگاه",
    },
    {
      key: "campaign.contact_whatsapp",
      value: { enabled: true, number: "+989120000000" },
      label: "شماره تماس پشتیبانی",
    },
  ];

  for (const c of configs) {
    await db
      .insert(systemConfigurations)
      .values({ tenantId, key: c.key, value: c.value, isSecretRef: false })
      .onConflictDoNothing();
  }
}

/**
 * Base lists: every dropdown / combo box / menu used across the platform.
 * Portal menus power the admin / vendor / customer sidebars.
 */
async function seedBaseInfo(tenantId: string) {
  const lists: Array<{
    code: string;
    label: string;
    items: Array<{ value: string; label: string; sortOrder?: number }>;
  }> = [
    {
      code: "product_unit",
      label: "واحد محصول",
      items: [
        { value: "pcs", label: "عدد", sortOrder: 1 },
        { value: "set", label: "ست", sortOrder: 2 },
        { value: "pack", label: "پکیج", sortOrder: 3 },
        { value: "box", label: "باکس", sortOrder: 4 },
      ],
    },
    {
      code: "product_material",
      label: "جنس محصول",
      items: [
        { value: "soy", label: "موم سویا", sortOrder: 1 },
        { value: "beeswax", label: "موم طبیعی زنبور", sortOrder: 2 },
        { value: "glass", label: "شیشه", sortOrder: 3 },
        { value: "silicone", label: "سیلیکون", sortOrder: 4 },
      ],
    },
    {
      code: "product_scent",
      label: "رایحه شمع",
      items: [
        { value: "lavender", label: "اسطوخودوس", sortOrder: 1 },
        { value: "rose", label: "گل رز", sortOrder: 2 },
        { value: "vanilla", label: "وانیل", sortOrder: 3 },
        { value: "coffee", label: "قهوه", sortOrder: 4 },
        { value: "unscented", label: "بدون رایحه", sortOrder: 5 },
      ],
    },
    {
      code: "store_category",
      label: "دسته‌بندی فروشگاه",
      items: [
        { value: "candle", label: "شمع و رایحه", sortOrder: 1 },
        { value: "party", label: "پکیج تولد و جشن", sortOrder: 2 },
        { value: "gift", label: "هدیه لوکس", sortOrder: 3 },
        { value: "confectionery", label: "قنادی", sortOrder: 4 },
      ],
    },
    {
      code: "contact_channel",
      label: "کانال ارتباطی",
      items: [
        { value: "whatsapp", label: "واتساپ", sortOrder: 1 },
        { value: "instagram", label: "اینستاگرام", sortOrder: 2 },
        { value: "phone", label: "تلفن", sortOrder: 3 },
        { value: "email", label: "ایمیل", sortOrder: 4 },
      ],
    },
    {
      code: "crm_channel",
      label: "کانال تعامل CRM",
      items: [
        { value: "whatsapp", label: "واتساپ", sortOrder: 1 },
        { value: "instagram", label: "اینستاگرام", sortOrder: 2 },
        { value: "phone", label: "تلفن", sortOrder: 3 },
        { value: "email", label: "ایمیل", sortOrder: 4 },
        { value: "in_person", label: "حضوری", sortOrder: 5 },
      ],
    },
    {
      code: "customer_segment",
      label: "بخش‌بندی مشتری",
      items: [
        { value: "new", label: "جدید", sortOrder: 1 },
        { value: "active", label: "فعال", sortOrder: 2 },
        { value: "vip", label: "VIP", sortOrder: 3 },
        { value: "dormant", label: "خفته", sortOrder: 4 },
      ],
    },
    {
      code: "order_status",
      label: "وضعیت سفارش",
      items: [
        { value: "created", label: "ایجادشده", sortOrder: 1 },
        { value: "confirmed", label: "تاییدشده", sortOrder: 2 },
        { value: "processing", label: "در حال پردازش", sortOrder: 3 },
        { value: "shipping", label: "ارسال‌شده", sortOrder: 4 },
        { value: "completed", label: "تکمیل‌شده", sortOrder: 5 },
        { value: "cancelled", label: "لغوشده", sortOrder: 6 },
      ],
    },
    {
      code: "commission_type",
      label: "نوع کمیسیون",
      items: [
        { value: "percent", label: "درصدی", sortOrder: 1 },
        { value: "fixed", label: "مبلغ ثابت", sortOrder: 2 },
      ],
    },
    {
      code: "portal_menu_admin",
      label: "منوی پورتال ادمین",
      items: [
        { value: "/admin/dashboard", label: "داشبورد ادمین", sortOrder: 1 },
        { value: "/admin/vendors", label: "مدیریت فروشندگان", sortOrder: 2 },
        { value: "/admin/stores", label: "مدیریت فروشگاه‌ها", sortOrder: 3 },
        { value: "/admin/products", label: "مدیریت محصولات", sortOrder: 4 },
        { value: "/admin/orders", label: "مدیریت سفارشات", sortOrder: 5 },
        { value: "/admin/customers", label: "مدیریت مشتریان", sortOrder: 6 },
        { value: "/admin/crm", label: "CRM", sortOrder: 7 },
        { value: "/admin/commission", label: "کمیسیون", sortOrder: 8 },
        { value: "/admin/analytics", label: "تحلیل", sortOrder: 9 },
        { value: "/admin/payment", label: "پرداخت", sortOrder: 10 },
        { value: "/admin/base-info", label: "اطلاعات پایه", sortOrder: 11 },
        { value: "/admin/themes", label: "مدیریت تم", sortOrder: 12 },
        { value: "/admin/ai-control", label: "AI Control", sortOrder: 13 },
        { value: "/admin/audit", label: "گزارش ممیزی", sortOrder: 14 },
        { value: "/admin/settings", label: "تنظیمات سامانه", sortOrder: 15 },
      ],
    },
    {
      code: "portal_menu_vendor",
      label: "منوی پورتال فروشنده",
      items: [
        { value: "/vendor/dashboard", label: "داشبورد فروشنده", sortOrder: 1 },
        { value: "/vendor/products", label: "مدیریت محصولات", sortOrder: 2 },
        { value: "/vendor/orders", label: "مدیریت سفارشات", sortOrder: 3 },
        { value: "/vendor/customers", label: "مشتریان", sortOrder: 4 },
        { value: "/vendor/store", label: "فروشگاه و پروفایل", sortOrder: 5 },
        { value: "/vendor/analytics", label: "تحلیل فروش", sortOrder: 6 },
        { value: "/vendor/store-design", label: "طراحی فروشگاه", sortOrder: 7 },
        { value: "/vendor/ai-assistant", label: "دستیار AI", sortOrder: 8 },
      ],
    },
    {
      code: "portal_menu_customer",
      label: "منوی پورتال مشتری",
      items: [
        { value: "/profile", label: "پروفایل", sortOrder: 1 },
        { value: "/profile#orders", label: "سفارش‌های من", sortOrder: 2 },
        { value: "/profile#addresses", label: "آدرس‌های من", sortOrder: 3 },
        { value: "/cart", label: "سبد خرید", sortOrder: 4 },
      ],
    },
  ];

  for (const list of lists) {
    const listId = await db.transaction(async (tx) => {
      // Use the stable (code, tenant) identity to stay idempotent across runs.
      const existing = await tx
        .select({ id: baseLists.id })
        .from(baseLists)
        .where(and(eq(baseLists.code, list.code), eq(baseLists.tenantId, tenantId)))
        .limit(1);

      let id = existing[0]?.id;
      if (!id) {
        const created = await tx
          .insert(baseLists)
          .values({ tenantId, code: list.code, label: list.label, isActive: true })
          .onConflictDoNothing()
          .returning({ id: baseLists.id });
        id = created[0]?.id;
      }
      if (!id) {
        const again = await tx
          .select({ id: baseLists.id })
          .from(baseLists)
          .where(and(eq(baseLists.code, list.code), eq(baseLists.tenantId, tenantId)))
          .limit(1);
        id = again[0]?.id;
      }
      return id;
    });

    if (!listId) continue;

    for (const [idx, item] of list.items.entries()) {
      await db
        .insert(baseListItems)
        .values({
          baseListId: listId,
          value: item.value,
          label: item.label,
          sortOrder: item.sortOrder ?? idx,
          isActive: true,
        })
        .onConflictDoNothing();
    }
  }
}

/**
 * Demo accounts so the whole portal can be exercised:
 *  - admin:  09120000000 / Admin@1403
 *  - vendor: 09120000001 / Suncandel@1403
 *  - customer: 09120000002 / Customer@1403
 */
async function seedDemoUsers(tenantId: string) {
  const accounts: Array<{
    phone: string;
    password: string;
    fullName: string;
    email: string;
    roleCode: string;
  }> = [
    {
      phone: "09120000000",
      password: "Admin@1403",
      fullName: "مدیر سامانه SUN",
      email: "admin@suncandel.ir",
      roleCode: "admin",
    },
    {
      phone: "09120000002",
      password: "Customer@1403",
      fullName: "مشتری نمونه SUN",
      email: "customer@suncandel.ir",
      roleCode: "customer",
    },
  ];

  for (const account of accounts) {
    let userRows = await db.select().from(users).where(eq(users.phone, account.phone)).limit(1);
    if (!userRows[0]) {
      const passwordHash = await bcrypt.hash(account.password, 10);
      userRows = await db
        .insert(users)
        .values({
          tenantId,
          fullName: account.fullName,
          phone: account.phone,
          email: account.email,
          passwordHash,
          status: "active",
        })
        .returning();
    }
    const roleRows = await db
      .select({ id: roles.id })
      .from(roles)
      .where(and(eq(roles.tenantId, tenantId), eq(roles.code, account.roleCode)))
      .limit(1);
    if (roleRows[0]) {
      await db
        .insert(userRoles)
        .values({ userId: userRows[0].id, roleId: roleRows[0].id })
        .onConflictDoNothing();
    }
  }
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

  // 4) Categories + brands (base-info dropdowns for products)
  const categoryDefs = [
    { slug: "candles", name: "شمع و رایحه" },
    { slug: "birthday", name: "پکیج تولد و جشن" },
    { slug: "gifts", name: "هدیه لوکس" },
    { slug: "confectionery", name: "قنادی و شیرینی" },
    { slug: "decor", name: "دکور خانه" },
  ];
  const categoryIdBySlug = new Map<string, string>();
  for (const cat of categoryDefs) {
    const existingCat = await db
      .select({ id: categories.id })
      .from(categories)
      .where(and(eq(categories.slug, cat.slug), eq(categories.tenantId, tenantId)))
      .limit(1);
    let catId = existingCat[0]?.id;
    if (!catId) {
      const created = await db
        .insert(categories)
        .values({ tenantId, name: cat.name, slug: cat.slug, isActive: true })
        .returning({ id: categories.id });
      catId = created[0]?.id;
    }
    if (catId) categoryIdBySlug.set(cat.slug, catId);
  }

  const brandDefs = [
    { slug: "sun", name: "SUN" },
    { slug: "candle-art", name: "Candle Art" },
    { slug: "party-art", name: "Party Art" },
  ];
  const brandIdBySlug = new Map<string, string>();
  for (const brand of brandDefs) {
    const existingBrand = await db
      .select({ id: brands.id })
      .from(brands)
      .where(and(eq(brands.slug, brand.slug), eq(brands.tenantId, tenantId)))
      .limit(1);
    let brandId = existingBrand[0]?.id;
    if (!brandId) {
      const created = await db
        .insert(brands)
        .values({ tenantId, name: brand.name, slug: brand.slug })
        .returning({ id: brands.id });
      brandId = created[0]?.id;
    }
    if (brandId) brandIdBySlug.set(brand.slug, brandId);
  }

  // 5) Starter catalog (commission demoed as both percent and fixed)
  const catalog: Array<{
    title: string;
    description: string;
    price: string;
    discount: string;
    stock: number;
    sku: string;
    image: string;
    categorySlug?: string;
    brandSlug?: string;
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
      categorySlug: "candles",
      brandSlug: "candle-art",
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
      categorySlug: "birthday",
      brandSlug: "party-art",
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
      categorySlug: "candles",
      brandSlug: "candle-art",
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
      categorySlug: "confectionery",
      brandSlug: "sun",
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
      categorySlug: "gifts",
      brandSlug: "sun",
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
      categorySlug: "birthday",
      brandSlug: "party-art",
      commissionType: "percent",
      commissionValue: "9",
    },
    {
      title: "فانوس شمعی دکوراتیو طلایی",
      description: "فانوس فلزی با شیشه‌ی مات، برای نورپردازی آرامش‌بخش میز پذیرایی و دکور خانه.",
      price: "559000",
      discount: "5",
      stock: 11,
      sku: "SUN-DC-LAN-05",
      image: "https://placehold.co/600x600/151515/CAA45E?text=Lantern",
      categorySlug: "decor",
      brandSlug: "sun",
      commissionType: "percent",
      commissionValue: "10",
    },
    {
      title: "هولدر شمع و جاشمعی مینیمال",
      description: "جاشمعی سرامیکی دست‌ساز با طراحی مینیمال؛ سازگار با شمع‌های قرصی و چای.",
      price: "249000",
      discount: "0",
      stock: 22,
      sku: "SUN-DC-HLD-02",
      image: "https://placehold.co/600x600/F5F3EF/151515?text=Candle+Holder",
      categorySlug: "decor",
      brandSlug: "candle-art",
      commissionType: "percent",
      commissionValue: "8",
    },
    {
      title: "ست سه‌گانه شمع معطر وانیل",
      description: "سه شمع با موم سویا و رایحه‌ی وانیل در بسته‌بندی کادویی مخصوص هدیه.",
      price: "419000",
      discount: "10",
      stock: 14,
      sku: "SUN-CL-VAN-03",
      image: "https://placehold.co/600x600/F5F3EF/A48A57?text=Vanilla+Set",
      categorySlug: "candles",
      brandSlug: "candle-art",
      commissionType: "percent",
      commissionValue: "11",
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
            categoryId: item.categorySlug ? (categoryIdBySlug.get(item.categorySlug) ?? null) : null,
            brandId: item.brandSlug ? (brandIdBySlug.get(item.brandSlug) ?? null) : null,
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
