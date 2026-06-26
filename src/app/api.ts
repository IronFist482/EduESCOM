// Cliente de la API de EduESCOM.
// La URL del backend se configura con la variable de entorno VITE_API_URL.
// En desarrollo, si no se define, usa http://localhost:4000.

const API_URL = (import.meta as any).env?.VITE_API_URL?.replace(/\/$/, "") || "http://localhost:4000";

const TOKEN_KEY = "eduescom_token";

export function getToken(): string | null {
  try { return localStorage.getItem(TOKEN_KEY); } catch { return null; }
}
export function setToken(token: string | null) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch { /* ignore */ }
}

export interface ApiUser {
  id: number;
  nombre: string;
  email: string;
  role: "admin" | "usuario";
  email_verified?: boolean;
  created_at?: string;
}

export interface ApiProblem {
  id: number;
  nombre: string;
  tipo: string;
  codigo: string;
  teoria: string;
  video_url: string | null;
  created_at?: string;
}

async function request(path: string, options: RequestInit = {}) {
  const headers: Record<string, string> = { ...(options.headers as any) };
  const token = getToken();
  if (token) headers["Authorization"] = `Bearer ${token}`;
  if (options.body && !(options.body instanceof FormData)) {
    headers["Content-Type"] = "application/json";
  }
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, { ...options, headers });
  } catch {
    throw new Error("No se pudo conectar con el servidor. Revisa tu conexión o VITE_API_URL.");
  }
  let data: any = null;
  try { data = await res.json(); } catch { /* respuesta sin cuerpo */ }
  if (!res.ok) throw new Error(data?.error || `Error ${res.status}`);
  return data;
}

export const api = {
  baseUrl: API_URL,
  // Auth
  register: (nombre: string, email: string, password: string) =>
    request("/api/auth/register", { method: "POST", body: JSON.stringify({ nombre, email, password }) }),
  verify: (token: string) => request(`/api/auth/verify?token=${encodeURIComponent(token)}`),
  login: (email: string, password: string) =>
    request("/api/auth/login", { method: "POST", body: JSON.stringify({ email, password }) }),
  me: () => request("/api/auth/me"),
  forgot: (email: string) =>
    request("/api/auth/forgot", { method: "POST", body: JSON.stringify({ email }) }),
  reset: (token: string, password: string) =>
    request("/api/auth/reset", { method: "POST", body: JSON.stringify({ token, password }) }),
  // Problemas
  listProblems: (): Promise<{ problems: ApiProblem[] }> => request("/api/problems"),
  createProblem: (form: FormData): Promise<{ problem: ApiProblem }> =>
    request("/api/problems", { method: "POST", body: form }),
  updateProblem: (id: number, form: FormData): Promise<{ problem: ApiProblem }> =>
    request(`/api/problems/${id}`, { method: "PUT", body: form }),
  deleteProblem: (id: number) => request(`/api/problems/${id}`, { method: "DELETE" }),
  // Usuarios (admin)
  listUsers: (): Promise<{ users: ApiUser[] }> => request("/api/users"),
  sendRecovery: (id: number) => request(`/api/users/${id}/recovery`, { method: "POST" }),
};
