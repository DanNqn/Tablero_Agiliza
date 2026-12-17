const ASANA_API = "https://app.asana.com/api/1.0/";

export class AsanaError extends Error {
  constructor(message, status) {
    super(message);
    this.name = "AsanaError";
    this.status = status;
  }
}

function redact(text, token) {
  if (!text) return "";
  let safe = String(text);
  if (token) safe = safe.split(token).join("[oculto]");
  return safe.replace(/Bearer\s+\S+/gi, "Bearer [oculto]");
}

export async function asanaRequest(token, url) {
  const response = await fetch(url, {
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
    },
  });

  const raw = await response.text();
  let payload = null;
  try {
    payload = raw ? JSON.parse(raw) : null;
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const detail = payload?.errors?.[0]?.message || payload?.error || "";
    const message = redact(detail || `Asana respondió ${response.status}`, token);
    if (response.status === 401 || response.status === 403) {
      throw new AsanaError("Asana rechazó la conexión. Revisá el token en el servidor.", response.status);
    }
    throw new AsanaError(message, response.status);
  }

  return payload;
}

export async function listAll(token, pathname, params = {}) {
  const items = [];
  let offset = null;

  do {
    const url = new URL(String(pathname).replace(/^\/+/, ""), ASANA_API);
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== null && value !== "") {
        url.searchParams.set(key, String(value));
      }
    }
    if (offset) url.searchParams.set("offset", offset);

    const payload = await asanaRequest(token, url);
    if (Array.isArray(payload?.data)) items.push(...payload.data);
    offset = payload?.next_page?.offset || null;
  } while (offset);

  return items;
}

export function calendarDateFromInstant(iso) {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Argentina/Buenos_Aires",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

export function taskDates(task) {
  const start = task.start_on || calendarDateFromInstant(task.start_at) || task.start || null;
  const due = task.due_on || calendarDateFromInstant(task.due_at) || task.due || null;
  return { start, due };
}
