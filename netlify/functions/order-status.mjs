import { badRequest, callOwner, methodNotAllowed } from "../lib/owner-api.mjs";

const ID_RE = /^[A-Za-z0-9_-]{1,128}$/;

export default async (req, context) => {
  if (req.method !== "GET") return methodNotAllowed("GET");
  const id = String((context.params && context.params.id) || "");
  if (!ID_RE.test(id)) return badRequest("Некорректный номер заказа");
  return callOwner("/order/" + encodeURIComponent(id));
};

export const config = { path: "/api/order/:id" };
