exports.handler = async (event) => {
const base = process.env.API_BASE;
const key = process.env.OWNER_API_KEY;
const headers = { "Content-Type": "application/json" };
if (!base || !key) {
return { statusCode: 500, headers, body: JSON.stringify({ detail: "Сервер не настроен" }) };
}

const qs = event.queryStringParameters || {};
const action = qs.action;
const auth = { Authorization: "Bearer " + key, "Content-Type": "application/json" };

async function call(path, method, payload) {
const res = await fetch(base + path, {
method,
headers: auth,
body: payload ? JSON.stringify(payload) : undefined,
});
const text = await res.text();
return { statusCode: res.status, headers, body: text };
}

try {
if (action === "methods" && event.httpMethod === "GET") {
return await call("/methods", "GET");
}
const body = event.body ? JSON.parse(event.body) : {};
if (action === "check" && event.httpMethod === "POST") {
return await call("/check-recipient", "POST", { username: String(body.username || "") });
}
if (action === "order" && event.httpMethod === "POST") {
return await call("/order", "POST", {
recipient: String(body.recipient || ""),
quantity: Number(body.quantity),
method_key: String(body.method_key || ""),
});
}
if (action === "status" && event.httpMethod === "GET") {
const id = encodeURIComponent(qs.id || "");
return await call("/order/" + id, "GET");
}
return { statusCode: 400, headers, body: JSON.stringify({ detail: "Неизвестное действие" }) };
} catch (e) {
return { statusCode: 502, headers, body: JSON.stringify({ detail: "Сервис недоступен, попробуйте позже" }) };
}
};
