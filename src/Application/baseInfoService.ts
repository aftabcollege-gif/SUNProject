import { AppError } from "@/Shared/errors";
import { writeAuditLog } from "@/Shared/audit";
import { BaseInfoRepository } from "@/Infrastructure/repositories/baseInfoRepository";

const baseInfoRepo = new BaseInfoRepository();

export class BaseInfoService {
  /** All base lists + their items, for admin UI and for populating dropdowns. */
  async listAll(tenantId: string | null) {
    const lists = await baseInfoRepo.listLists(tenantId);
    const withItems = await Promise.all(
      lists.map(async (list) => ({
        ...list,
        items: await baseInfoRepo.listItems(list.id),
      }))
    );
    return withItems;
  }

  /** A single list with its items (used to populate a specific dropdown/combo). */
  async getList(tenantId: string | null, code: string) {
    const list = await baseInfoRepo.findListByCode(tenantId, code);
    if (!list) return null;
    return { ...list, items: await baseInfoRepo.listItems(list.id) };
  }

  async createList(input: {
    tenantId: string | null;
    actorUserId: string;
    code: string;
    label: string;
    items?: Array<{ value: string; label: string; sortOrder?: number }>;
  }) {
    const existing = await baseInfoRepo.findListByCode(input.tenantId, input.code);
    if (existing) {
      throw new AppError("این کد لیست از قبل وجود دارد", 409, "BASE_LIST_CODE_EXISTS");
    }

    const list = await baseInfoRepo.createList({ tenantId: input.tenantId, code: input.code, label: input.label });

    if (input.items?.length) {
      for (const item of input.items) {
        await baseInfoRepo.createItem({ listId: list.id, value: item.value, label: item.label, sortOrder: item.sortOrder });
      }
    }

    await writeAuditLog({
      tenantId: input.tenantId,
      actorUserId: input.actorUserId,
      action: "base_list.create",
      resource: "base_list",
      resourceId: list.id,
      messageFa: `لیست پایه ${list.label} (${list.code}) ایجاد شد`,
    });

    return { ...list, items: await baseInfoRepo.listItems(list.id) };
  }

  async addItem(input: {
    tenantId: string | null;
    actorUserId: string;
    code: string;
    value: string;
    label: string;
    sortOrder?: number;
  }) {
    const list = await baseInfoRepo.findListByCode(input.tenantId, input.code);
    if (!list) {
      throw new AppError("لیست پایه یافت نشد", 404, "BASE_LIST_NOT_FOUND");
    }

    const item = await baseInfoRepo.createItem({
      listId: list.id,
      value: input.value,
      label: input.label,
      sortOrder: input.sortOrder ?? 0,
    });

    await writeAuditLog({
      tenantId: input.tenantId,
      actorUserId: input.actorUserId,
      action: "base_list.item.add",
      resource: "base_list_item",
      resourceId: item.id,
      messageFa: `گزینه «${item.label}» به لیست ${list.code} افزوده شد`,
    });

    return item;
  }

  async updateItem(input: {
    tenantId: string | null;
    actorUserId: string;
    itemId: string;
    patch: { value?: string; label?: string; sortOrder?: number; isActive?: boolean };
  }) {
    const updated = await baseInfoRepo.updateItem(input.itemId, input.patch);
    if (!updated) {
      throw new AppError("گزینه یافت نشد", 404, "BASE_LIST_ITEM_NOT_FOUND");
    }
    await writeAuditLog({
      tenantId: input.tenantId,
      actorUserId: input.actorUserId,
      action: "base_list.item.update",
      resource: "base_list_item",
      resourceId: input.itemId,
      messageFa: `گزینه «${updated.label}» ویرایش شد`,
    });
    return updated;
  }

  async deleteItem(input: { tenantId: string | null; actorUserId: string; itemId: string }) {
    await baseInfoRepo.deleteItem(input.itemId);
    await writeAuditLog({
      tenantId: input.tenantId,
      actorUserId: input.actorUserId,
      action: "base_list.item.delete",
      resource: "base_list_item",
      resourceId: input.itemId,
      messageFa: `گزینه لیست پایه حذف شد`,
    });
    return { deleted: true };
  }
}

export const baseInfoService = new BaseInfoService();
