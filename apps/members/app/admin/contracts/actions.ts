"use server";
import { revalidatePath } from "next/cache";
import { requireAuthenticated } from "../../../server/auth/current-actor";
import { createContract, sendContract, uploadContractTemplate } from "../../../server/contracts/service";
import type { ContractType } from "../../../server/contracts/core";
import { ContractError } from "../../../server/contracts/core";
export async function createAction(form: FormData) {
  try {
    const actor = await requireAuthenticated();
    const id = await createContract(actor, String(form.get("organizationId")), {
      creationKey: String(form.get("creationKey") ?? ""),
      type: String(form.get("type") ?? "participant") as ContractType,
      clientName: String(form.get("clientName") ?? ""),
      iin: String(form.get("iin") ?? ""),
      phone: String(form.get("phone") ?? ""),
      email: String(form.get("email") ?? ""),
      address: String(form.get("address") ?? ""),
      amount: String(form.get("amount") ?? ""),
      groupId: String(form.get("groupId") ?? ""),
    });
    revalidatePath("/admin/contracts");
    return { ok: true, id };
  } catch (error) {
    if (error instanceof ContractError) return { error: error.message };
    console.error("[contracts] createAction:", error instanceof Error ? error.message : "unknown error");
    return { error: "Не удалось создать договор. Проверьте поля и наличие шаблона для этого вида договора." };
  }
}
export async function uploadTemplateAction(form: FormData) {
  try {
    const actor = await requireAuthenticated();
    const file = form.get("template") as File | null;
    if (!file?.size) return { error: "Выберите PDF-шаблон." };
    const result = await uploadContractTemplate(
      actor,
      String(form.get("organizationId")),
      String(form.get("type") ?? "participant") as ContractType,
      file.name,
      Buffer.from(await file.arrayBuffer()),
    );
    revalidatePath("/admin/contracts");
    return { ok: true, version: result.version };
  } catch (error) {
    if (error instanceof ContractError) return { error: error.message };
    console.error("[contracts] uploadTemplateAction:", error instanceof Error ? error.message : "unknown error");
    return { error: "Не удалось загрузить шаблон. Нужен PDF до 5 МБ и права администратора." };
  }
}
export async function sendAction(id: string) {
  try {
    const token = await sendContract(await requireAuthenticated(), id);
    revalidatePath("/admin/contracts");
    const origin = process.env.CONTRACTS_PUBLIC_ORIGIN;
    if (!origin) return { token };
    return { token, url: `${origin.replace(/\/$/, "")}/contracts/${token}` };
  } catch {
    return { error: "Не удалось отправить договор: проверьте права и статус." };
  }
}
