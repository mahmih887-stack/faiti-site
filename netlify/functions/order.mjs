import { badRequest, callOwner, methodNotAllowed, readJsonBody } from "../lib/owner-api.mjs";

const USERNAME_RE = /^[A-Za-z0-9_]{4,32}$/;
const METHOD_RE = /^[A-Za-z0-9_.-]{1,64}$/;

export default async (req) => {
  if (req.method !== "POST") return methodNotAllowed("POST");
  const body = await readJsonBody(req);
  if (!body) return badRequest("Некорректные данные заказа");

  const recipient = String(body.recipient || "").trim().replace(/^@/, "");
  const quantity = Number(body.quantity);
  const method_key = String(body.method_key || "");

  if (!USERNAME_RE.test(recipient)) return badRequest("Некорректный username получателя");
  if (!Number.isInteger(quantity) || quantity < 50 || quantity > 10000) {
    return badRequest("Количество звёзд должно быть целым числом от 50 до 10000");
  }
  if (!METHOD_RE.test(method_key)) return badRequest("Выберите способ оплаты");

  return callOwner("/order", { method: "POST", body: { recipient, quantity, method_key } });
};

export const config = { path: "/api/order" };
