const BASE = (process.env.EXPO_PUBLIC_BACKEND_URL || "").replace(/\/$/, "");
const API = `${BASE}/api`;

async function req<T = any>(method: string, path: string, body?: any): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`API ${res.status}: ${text}`);
  }
  if (res.status === 204) return {} as T;
  return res.json();
}

export const api = {
  get: <T = any>(p: string) => req<T>("GET", p),
  post: <T = any>(p: string, b?: any) => req<T>("POST", p, b),
  put: <T = any>(p: string, b?: any) => req<T>("PUT", p, b),
  del: <T = any>(p: string) => req<T>("DELETE", p),
};

export type Account = {
  id: string; name: string; bank?: string;
  type: "corrente" | "poupanca" | "prazo";
  balance: number; goal_id?: string | null;
  interest_rate?: number; maturity_date?: string | null;
};
export type Transaction = {
  id: string; account_id?: string | null; type: "income" | "expense";
  category: string; amount: number; date: string; description?: string;
};
export type AnnualExpense = {
  id: string; name: string; amount: number; month: number; day: number;
  category?: string; vehicle_id?: string | null;
};
export type Goal = {
  id: string; name: string; target_amount: number; current_amount: number;
  target_date?: string | null; monthly_contribution: number;
};
export type Vehicle = {
  id: string; brand: string; model: string; year: number; plate: string;
  fuel_type: string; current_km: number;
};
export type FuelEntry = {
  id: string; vehicle_id: string; date: string; km: number; liters: number;
  total_price: number; price_per_liter: number;
};
export type MaintenanceRecord = {
  id: string; vehicle_id: string; component: string; date: string; km: number;
  cost: number; lifespan_km: number; lifespan_years: number;
  brand?: string; model?: string; notes?: string;
};
export type Tire = {
  id: string; vehicle_id: string; brand: string; model: string;
  install_date: string; install_km: number; price: number; lifespan_km: number;
};
export type Dashboard = {
  patrimonio: number; corrente_total: number; poupanca_total: number;
  prazo_total: number;
  receitas_mes: number; despesas_mes: number; poupanca_prevista: number;
  reserva_mensal: number; objetivo_poupanca_mensal: number; disponivel: number;
  upcoming_expenses: { id: string; name: string; amount: number; date: string; days_left: number }[];
  annual_total: number;
};
