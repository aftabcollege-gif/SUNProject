import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { systemConfigurations } from "@/db/schema";

export class SystemRepository {
  async listConfigs(tenantId: string | null) {
    if (!tenantId) {
      return db.select().from(systemConfigurations).where(isNull(systemConfigurations.tenantId));
    }
    return db.select().from(systemConfigurations).where(eq(systemConfigurations.tenantId, tenantId));
  }

  async findConfig(tenantId: string | null, key: string) {
    const rows = await db
      .select()
      .from(systemConfigurations)
      .where(
        tenantId
          ? and(eq(systemConfigurations.tenantId, tenantId), eq(systemConfigurations.key, key))
          : and(isNull(systemConfigurations.tenantId), eq(systemConfigurations.key, key))
      )
      .limit(1);
    return rows[0] ?? null;
  }

  async upsertConfig(input: {
    tenantId: string | null;
    key: string;
    value: Record<string, unknown>;
    isSecretRef: boolean;
  }) {
    const existing = await this.findConfig(input.tenantId, input.key);

    if (existing) {
      const rows = await db
        .update(systemConfigurations)
        .set({ value: input.value, isSecretRef: input.isSecretRef, updatedAt: new Date() })
        .where(eq(systemConfigurations.id, existing.id))
        .returning();
      return rows[0];
    }

    const rows = await db
      .insert(systemConfigurations)
      .values({
        tenantId: input.tenantId,
        key: input.key,
        value: input.value,
        isSecretRef: input.isSecretRef,
      })
      .returning();
    return rows[0];
  }

  async deleteConfig(tenantId: string | null, key: string) {
    const existing = await this.findConfig(tenantId, key);
    if (!existing) return null;
    const rows = await db.delete(systemConfigurations).where(eq(systemConfigurations.id, existing.id)).returning();
    return rows[0] ?? null;
  }
}
