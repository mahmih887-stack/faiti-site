// Общий серверный клиент API владельца. Ключ читается только из окружения
// и никогда не попадает в ответы браузеру.

const TIMEOUT_MS = 15000;
// Коды, которые передаём браузеру как есть — фронтенд показывает для них понятные сообщения.
const PASS_THROUGH = new Set([400, 404, 409, 422, 429, 502, 503]);

export function json(status, data, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...extraHeaders,
    },
  });
}

export function badRequest(detail) {
  return json(400, { detail });
}

export function methodNotAllowed(allowed) {
  return json(405, { detail: "Метод не поддерживается" }, { Allow: allowed });
}

// FastAPI-подобные ошибки валидации приходят массивом — приводим к строке.
function normalizeDetail(detail) {
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) {
    const parts = detail.map((d) => (d && typeof d.msg === "string" ? d.msg : "")).filter(Boolean);
    if (parts.length) return parts.join("; ");
  }
  return undefined;
}

export async function readJsonBody(req) {
  try {
    const body = await req.json();
    return body && typeof body === "object" ? body : null;
  } catch {
    return null;
  }
}

export async function callOwner(path, { method = "GET", body } = {}) {
  const base = process.env.OWNER_API_URL;
  const key = process.env.OWNER_API_KEY;
  if (!base || !key) {
    console.error("OWNER_API_URL или OWNER_API_KEY не заданы");
    return json(503, { detail: "Сервис оплаты временно не настроен" });
  }

  let res;
  try {
    res = await fetch(base.replace(/\/+$/, "") + path, {
      method,
      headers: {
        Authorization: "Bearer " + key,
        Accept: "application/json",
        ...(body ? { "Content-Type": "application/json" } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (e) {
    console.error("Ошибка запроса к API владельца", path, e && e.name);
    return json(502, { detail: "Платёжный сервис не отвечает" });
  }

  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (res.ok) {
    if (data === null) return json(502, { detail: "Некорректный ответ платёжного сервиса" });
    return json(res.status, data);
  }

  const detail = normalizeDetail(data && data.detail);
  const status = PASS_THROUGH.has(res.status) ? res.status : res.status >= 500 ? 502 : 400;
  if (status >= 500 || res.status === 401 || res.status === 403) {
    console.error("API владельца вернул", res.status, "для", path);
  }
  const headers = {};
  const retryAfter = res.headers.get("Retry-After");
  if (retryAfter) headers["Retry-After"] = retryAfter;
  // Ошибки авторизации ключа не раскрываем покупателю.
  const safeDetail = res.status === 401 || res.status === 403 ? undefined : detail;
  return json(status, safeDetail ? { detail: safeDetail } : {}, headers);
}
