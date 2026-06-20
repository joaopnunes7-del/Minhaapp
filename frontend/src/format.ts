export function formatEUR(value: number): string {
  if (value == null || isNaN(value)) return "0,00 €";
  const fixed = Math.abs(value).toFixed(2);
  const [intPart, dec] = fixed.split(".");
  const withSep = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  const sign = value < 0 ? "-" : "";
  return `${sign}${withSep},${dec} €`;
}

export function formatKm(km: number): string {
  if (!km) return "0 km";
  const v = Math.round(km).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${v} km`;
}

export function formatDatePT(iso: string): string {
  if (!iso) return "";
  const parts = iso.split("-");
  if (parts.length < 3) return iso;
  return `${parts[2].slice(0, 2)}/${parts[1]}/${parts[0]}`;
}

export const MONTHS_PT = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro",
];

export const MONTHS_PT_SHORT = [
  "Jan", "Fev", "Mar", "Abr", "Mai", "Jun",
  "Jul", "Ago", "Set", "Out", "Nov", "Dez",
];

export function todayISO(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function currentMonthKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export const COMPONENTS_PT: Record<string, string> = {
  oleo: "Óleo",
  filtro_oleo: "Filtro de Óleo",
  filtro_ar: "Filtro de Ar",
  filtro_combustivel: "Filtro de Combustível",
  filtro_habitaculo: "Filtro Habitáculo",
  travoes: "Travões",
  discos: "Discos",
  correia: "Correia de Distribuição",
  embraiagem: "Embraiagem",
  bateria: "Bateria",
  revisao: "Revisão Geral",
};

export const COMPONENT_KEYS = Object.keys(COMPONENTS_PT);

export const DEFAULT_LIFESPAN_KM: Record<string, number> = {
  oleo: 15000,
  filtro_oleo: 15000,
  filtro_ar: 30000,
  filtro_combustivel: 40000,
  filtro_habitaculo: 20000,
  travoes: 40000,
  discos: 80000,
  correia: 120000,
  embraiagem: 150000,
  bateria: 0,
  revisao: 20000,
};
