import { and, asc, eq, isNull, or } from "drizzle-orm";
import { db } from "@/db";
import { baseListItems, baseLists } from "@/db/schema";

export class BaseInfoRepository {
  /** Lists visible to a tenant: its own lists + platform-global (tenant_id NULL) lists. */
  async listLists(tenantId: string | null) {
    return db
      .select()
      .from(baseLists)
      .where(tenantId ? or(eq(baseLists.tenantId, tenantId), isNull(baseLists.tenantId)) : isNull(baseLists.tenantId))
      .orderBy(asc(baseLists.label));
  }

  async findListByCode(tenantId: string | null, code: string) {
    const rows = await db
      .select()
      .from(baseLists)
      .where(
        tenantId
          ? and(eq(baseLists.code, code), or(eq(baseLists.tenantId, tenantId), isNull(baseLists.tenantId)))
          : and(eq(baseLists.code, code), isNull(baseLists.tenantId))
      )
      .limit(1);
    return rows[0] ?? null;
  }

  async createList(input: { tenantId: string | null; code: string; label: string }) {
    const rows = await db
      .insert(baseLists)
      .values({ tenantId: input.tenantId, code: input.code, label: input.label })
      .returning();
    return rows[0];
  }

  async updateList(id: string, patch: { label?: string; isActive?: boolean }) {
    const rows = await db
      .update(baseLists)
      .set({ ...patch, updatedAt: new Date() })
      .where(eq(baseLists.id, id))
      .returning();
    return rows[0] ?? null;
  }

  async deleteList(id: string) {
    await db.delete(baseLists).where(eq(baseLists.id, id));
  }

  async listItems(listId: string) {
    return db.select().from(baseListItems).where(eq(baseListItems.baseListId, listId)).orderBy(asc(baseListItems.sortOrder), asc(baseListItems.label));
  }

  async createItem(input: { listId: string; value: string; label: string; sortOrder?: number }) {
    const rows = await db
      .insert(baseListItems)
      .values({ baseListId: input.listId, value: input.value, label: input.label, sortOrder: input.sortOrder ?? 0 })
      .returning();
    return rows[0];
  }

  async updateItem(itemId: string, patch: { value?: string; label?: string; sortOrder?: number; isActive?: boolean }) {
    const rows = await db
      .update(baseListItems)
      .set({ ...patch, updatedAt: new Date() })
      .where(eq(baseListItems.id, itemId))
      .returning();
    return rows[0] ?? null;
  }

  async deleteItem(itemId: string) {
    await db.delete(baseListItems).where(eq(baseListItems.id, itemId));
  }
}
