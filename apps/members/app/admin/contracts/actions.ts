"use server";
import { revalidatePath } from "next/cache";
import { requireAuthenticated } from "../../../server/auth/current-actor";
import { createContract, sendContract } from "../../../server/contracts/service";
export async function createAction(form: FormData) {
  try {
    const actor = await requireAuthenticated();
    const file = form.get("pdf") as File | null;
    const pdf = file?.size ? Buffer.from(await file.arrayBuffer()).toString("base64") : null;
    await createContract(actor, String(form.get("organizationId")), {
      title: String(form.get("title") ?? ""),
      number: String(form.get("number") ?? ""),
      clientName: String(form.get("clientName") ?? ""),
      phone: String(form.get("phone") ?? ""),
      amount: String(form.get("amount") ?? ""),
      text: String(form.get("text") ?? ""),
      pdf,
    });
    revalidatePath("/admin/contracts");
    return { ok: true };
  } catch {
    return { error: "Не удалось создать договор. Проверьте поля, права и размер PDF (до 1 МБ)." };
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
