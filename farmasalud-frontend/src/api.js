const BASE = (import.meta.env.VITE_API_URL || 'http://localhost:8000').replace(/\/$/, '');

function mensaje(d) {
  if (typeof d === 'string') return d;
  if (Array.isArray(d)) return d.map((e) => `${(e.loc || []).slice(1).join('.')}: ${e.msg}`).join('; ');
  return d ? JSON.stringify(d) : '';
}

/** Llama a la API. Lanza Error con el mensaje de negocio (400/404) o de validación (422). */
export async function api(method, path, body, query) {
  const params = query ? Object.entries(query).filter(([, v]) => v !== '' && v != null) : [];
  const qs = params.length ? '?' + new URLSearchParams(params) : '';
  let res;
  try {
    res = await fetch(BASE + path + qs, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error(`No se pudo conectar con la API en ${BASE}. Verifique que esté corriendo.`);
  }
  const txt = await res.text();
  let data = null;
  try { data = txt ? JSON.parse(txt) : null; } catch { data = txt; }
  if (!res.ok) throw new Error(mensaje(data && data.detail !== undefined ? data.detail : data) || `Error ${res.status}`);
  return data;
}
