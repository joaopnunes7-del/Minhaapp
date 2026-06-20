from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone
import calendar

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# Mongo
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI(title="Saldo+ API")
api_router = APIRouter(prefix="/api")

DEFAULT_USER = "default"


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


# ============== MODELS ==============
class Account(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str = DEFAULT_USER
    name: str
    bank: Optional[str] = ""
    type: str = "corrente"  # corrente | poupanca | prazo
    balance: float = 0.0
    goal_id: Optional[str] = None  # only for poupanca
    interest_rate: float = 0.0  # for prazo (% anual)
    maturity_date: Optional[str] = None  # YYYY-MM-DD, for prazo
    created_at: str = Field(default_factory=now_iso)


class AccountCreate(BaseModel):
    name: str
    bank: Optional[str] = ""
    type: str = "corrente"
    balance: float = 0.0
    goal_id: Optional[str] = None
    interest_rate: float = 0.0
    maturity_date: Optional[str] = None


class Transaction(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str = DEFAULT_USER
    account_id: Optional[str] = None
    type: str  # income | expense
    category: str
    amount: float
    date: str  # YYYY-MM-DD
    description: Optional[str] = ""
    created_at: str = Field(default_factory=now_iso)


class TransactionCreate(BaseModel):
    account_id: Optional[str] = None
    type: str
    category: str
    amount: float
    date: str
    description: Optional[str] = ""


class AnnualExpense(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str = DEFAULT_USER
    name: str
    amount: float
    month: int  # 1-12
    day: int  # 1-31
    category: Optional[str] = "Outros"
    vehicle_id: Optional[str] = None
    created_at: str = Field(default_factory=now_iso)


class AnnualExpenseCreate(BaseModel):
    name: str
    amount: float
    month: int
    day: int
    category: Optional[str] = "Outros"
    vehicle_id: Optional[str] = None


class Goal(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str = DEFAULT_USER
    name: str
    target_amount: float
    current_amount: float = 0.0
    target_date: Optional[str] = None
    monthly_contribution: float = 0.0
    created_at: str = Field(default_factory=now_iso)


class GoalCreate(BaseModel):
    name: str
    target_amount: float
    current_amount: float = 0.0
    target_date: Optional[str] = None
    monthly_contribution: float = 0.0


class Vehicle(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str = DEFAULT_USER
    brand: str
    model: str
    year: int
    plate: str
    fuel_type: str = "Gasolina"
    current_km: float = 0.0
    created_at: str = Field(default_factory=now_iso)


class VehicleCreate(BaseModel):
    brand: str
    model: str
    year: int
    plate: str
    fuel_type: str = "Gasolina"
    current_km: float = 0.0


class VehicleUpdate(BaseModel):
    brand: Optional[str] = None
    model: Optional[str] = None
    year: Optional[int] = None
    plate: Optional[str] = None
    fuel_type: Optional[str] = None
    current_km: Optional[float] = None


class FuelEntry(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str = DEFAULT_USER
    vehicle_id: str
    date: str
    km: float
    liters: float
    total_price: float
    price_per_liter: float
    created_at: str = Field(default_factory=now_iso)


class FuelEntryCreate(BaseModel):
    vehicle_id: str
    date: str
    km: float
    liters: float
    total_price: float


class MaintenanceRecord(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str = DEFAULT_USER
    vehicle_id: str
    component: str  # oleo, filtro_oleo, travoes, etc
    date: str
    km: float
    cost: float = 0.0
    lifespan_km: float = 0.0  # km de vida útil estimada
    lifespan_years: float = 0.0
    brand: Optional[str] = ""
    model: Optional[str] = ""
    notes: Optional[str] = ""
    created_at: str = Field(default_factory=now_iso)


class MaintenanceCreate(BaseModel):
    vehicle_id: str
    component: str
    date: str
    km: float
    cost: float = 0.0
    lifespan_km: float = 0.0
    lifespan_years: float = 0.0
    brand: Optional[str] = ""
    model: Optional[str] = ""
    notes: Optional[str] = ""


class Tire(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str = DEFAULT_USER
    vehicle_id: str
    brand: str
    model: str
    install_date: str
    install_km: float
    price: float = 0.0
    lifespan_km: float = 40000.0
    created_at: str = Field(default_factory=now_iso)


class TireCreate(BaseModel):
    vehicle_id: str
    brand: str
    model: str
    install_date: str
    install_km: float
    price: float = 0.0
    lifespan_km: float = 40000.0


class Settings(BaseModel):
    user_id: str = DEFAULT_USER
    currency: str = "EUR"
    theme: str = "system"  # light | dark | system
    monthly_savings_target: float = 0.0


# ============== HELPERS ==============
PROJECTION = {"_id": 0}


async def find_all(col, query: dict = None):
    q = {"user_id": DEFAULT_USER}
    if query:
        q.update(query)
    return await db[col].find(q, PROJECTION).to_list(2000)


def clean(doc: dict) -> dict:
    if doc and "_id" in doc:
        doc.pop("_id", None)
    return doc


# ============== ROUTES ==============
@api_router.get("/")
async def root():
    return {"message": "Saldo+ API", "version": "1.0"}


# --- Accounts ---
@api_router.get("/accounts", response_model=List[Account])
async def list_accounts():
    return await find_all("accounts")


@api_router.post("/accounts", response_model=Account)
async def create_account(payload: AccountCreate):
    acc = Account(**payload.dict())
    await db.accounts.insert_one(acc.dict())
    return acc


@api_router.put("/accounts/{account_id}", response_model=Account)
async def update_account(account_id: str, payload: AccountCreate):
    await db.accounts.update_one(
        {"id": account_id, "user_id": DEFAULT_USER},
        {"$set": payload.dict()},
    )
    doc = await db.accounts.find_one({"id": account_id}, PROJECTION)
    if not doc:
        raise HTTPException(404, "Conta não encontrada")
    return Account(**doc)


@api_router.delete("/accounts/{account_id}")
async def delete_account(account_id: str):
    await db.accounts.delete_one({"id": account_id, "user_id": DEFAULT_USER})
    await db.transactions.delete_many({"account_id": account_id, "user_id": DEFAULT_USER})
    return {"ok": True}


# --- Transactions ---
@api_router.get("/transactions", response_model=List[Transaction])
async def list_transactions(type: Optional[str] = None, month: Optional[str] = None):
    q: Dict[str, Any] = {}
    if type:
        q["type"] = type
    if month:  # YYYY-MM
        q["date"] = {"$regex": f"^{month}"}
    items = await find_all("transactions", q)
    items.sort(key=lambda x: x.get("date", ""), reverse=True)
    return items


@api_router.post("/transactions", response_model=Transaction)
async def create_transaction(payload: TransactionCreate):
    tx = Transaction(**payload.dict())
    await db.transactions.insert_one(tx.dict())
    # update account balance if provided
    if tx.account_id:
        delta = tx.amount if tx.type == "income" else -tx.amount
        await db.accounts.update_one(
            {"id": tx.account_id, "user_id": DEFAULT_USER},
            {"$inc": {"balance": delta}},
        )
    return tx


@api_router.delete("/transactions/{tx_id}")
async def delete_transaction(tx_id: str):
    doc = await db.transactions.find_one({"id": tx_id, "user_id": DEFAULT_USER}, PROJECTION)
    if not doc:
        raise HTTPException(404, "Transação não encontrada")
    if doc.get("account_id"):
        delta = -doc["amount"] if doc["type"] == "income" else doc["amount"]
        await db.accounts.update_one(
            {"id": doc["account_id"], "user_id": DEFAULT_USER},
            {"$inc": {"balance": delta}},
        )
    await db.transactions.delete_one({"id": tx_id, "user_id": DEFAULT_USER})
    return {"ok": True}


# --- Annual expenses ---
@api_router.get("/annual-expenses", response_model=List[AnnualExpense])
async def list_annual_expenses():
    items = await find_all("annual_expenses")
    items.sort(key=lambda x: (x.get("month", 0), x.get("day", 0)))
    return items


@api_router.post("/annual-expenses", response_model=AnnualExpense)
async def create_annual_expense(payload: AnnualExpenseCreate):
    item = AnnualExpense(**payload.dict())
    await db.annual_expenses.insert_one(item.dict())
    return item


@api_router.delete("/annual-expenses/{item_id}")
async def delete_annual_expense(item_id: str):
    await db.annual_expenses.delete_one({"id": item_id, "user_id": DEFAULT_USER})
    return {"ok": True}


# --- Goals ---
@api_router.get("/goals", response_model=List[Goal])
async def list_goals():
    return await find_all("goals")


@api_router.post("/goals", response_model=Goal)
async def create_goal(payload: GoalCreate):
    g = Goal(**payload.dict())
    await db.goals.insert_one(g.dict())
    return g


@api_router.put("/goals/{goal_id}", response_model=Goal)
async def update_goal(goal_id: str, payload: GoalCreate):
    await db.goals.update_one(
        {"id": goal_id, "user_id": DEFAULT_USER},
        {"$set": payload.dict()},
    )
    doc = await db.goals.find_one({"id": goal_id}, PROJECTION)
    if not doc:
        raise HTTPException(404, "Objetivo não encontrado")
    return Goal(**doc)


@api_router.delete("/goals/{goal_id}")
async def delete_goal(goal_id: str):
    await db.goals.delete_one({"id": goal_id, "user_id": DEFAULT_USER})
    return {"ok": True}


# --- Vehicles ---
@api_router.get("/vehicles", response_model=List[Vehicle])
async def list_vehicles():
    return await find_all("vehicles")


@api_router.post("/vehicles", response_model=Vehicle)
async def create_vehicle(payload: VehicleCreate):
    v = Vehicle(**payload.dict())
    await db.vehicles.insert_one(v.dict())
    return v


@api_router.put("/vehicles/{vid}", response_model=Vehicle)
async def update_vehicle(vid: str, payload: VehicleUpdate):
    updates = {k: v for k, v in payload.dict().items() if v is not None}
    if updates:
        await db.vehicles.update_one(
            {"id": vid, "user_id": DEFAULT_USER}, {"$set": updates}
        )
    doc = await db.vehicles.find_one({"id": vid}, PROJECTION)
    if not doc:
        raise HTTPException(404, "Veículo não encontrado")
    return Vehicle(**doc)


@api_router.delete("/vehicles/{vid}")
async def delete_vehicle(vid: str):
    await db.vehicles.delete_one({"id": vid, "user_id": DEFAULT_USER})
    await db.fuel_entries.delete_many({"vehicle_id": vid, "user_id": DEFAULT_USER})
    await db.maintenance_records.delete_many({"vehicle_id": vid, "user_id": DEFAULT_USER})
    await db.tires.delete_many({"vehicle_id": vid, "user_id": DEFAULT_USER})
    return {"ok": True}


# --- Fuel ---
@api_router.get("/fuel-entries", response_model=List[FuelEntry])
async def list_fuel(vehicle_id: Optional[str] = None):
    q = {"vehicle_id": vehicle_id} if vehicle_id else None
    items = await find_all("fuel_entries", q)
    items.sort(key=lambda x: x.get("date", ""), reverse=True)
    return items


@api_router.post("/fuel-entries", response_model=FuelEntry)
async def create_fuel(payload: FuelEntryCreate):
    ppl = payload.total_price / payload.liters if payload.liters > 0 else 0.0
    entry = FuelEntry(**payload.dict(), price_per_liter=round(ppl, 3))
    await db.fuel_entries.insert_one(entry.dict())
    # update vehicle km if greater
    await db.vehicles.update_one(
        {"id": payload.vehicle_id, "user_id": DEFAULT_USER, "current_km": {"$lt": payload.km}},
        {"$set": {"current_km": payload.km}},
    )
    return entry


@api_router.delete("/fuel-entries/{eid}")
async def delete_fuel(eid: str):
    await db.fuel_entries.delete_one({"id": eid, "user_id": DEFAULT_USER})
    return {"ok": True}


# --- Maintenance ---
@api_router.get("/maintenance", response_model=List[MaintenanceRecord])
async def list_maintenance(vehicle_id: Optional[str] = None):
    q = {"vehicle_id": vehicle_id} if vehicle_id else None
    items = await find_all("maintenance_records", q)
    items.sort(key=lambda x: x.get("date", ""), reverse=True)
    return items


@api_router.post("/maintenance", response_model=MaintenanceRecord)
async def create_maintenance(payload: MaintenanceCreate):
    m = MaintenanceRecord(**payload.dict())
    await db.maintenance_records.insert_one(m.dict())
    await db.vehicles.update_one(
        {"id": payload.vehicle_id, "user_id": DEFAULT_USER, "current_km": {"$lt": payload.km}},
        {"$set": {"current_km": payload.km}},
    )
    return m


@api_router.delete("/maintenance/{mid}")
async def delete_maintenance(mid: str):
    await db.maintenance_records.delete_one({"id": mid, "user_id": DEFAULT_USER})
    return {"ok": True}


# --- Tires ---
@api_router.get("/tires", response_model=List[Tire])
async def list_tires(vehicle_id: Optional[str] = None):
    q = {"vehicle_id": vehicle_id} if vehicle_id else None
    return await find_all("tires", q)


@api_router.post("/tires", response_model=Tire)
async def create_tire(payload: TireCreate):
    t = Tire(**payload.dict())
    await db.tires.insert_one(t.dict())
    return t


@api_router.delete("/tires/{tid}")
async def delete_tire(tid: str):
    await db.tires.delete_one({"id": tid, "user_id": DEFAULT_USER})
    return {"ok": True}


# --- Settings ---
@api_router.get("/settings", response_model=Settings)
async def get_settings():
    doc = await db.settings.find_one({"user_id": DEFAULT_USER}, PROJECTION)
    if not doc:
        s = Settings()
        await db.settings.insert_one(s.dict())
        return s
    return Settings(**doc)


@api_router.put("/settings", response_model=Settings)
async def update_settings(payload: Settings):
    payload.user_id = DEFAULT_USER
    await db.settings.update_one(
        {"user_id": DEFAULT_USER}, {"$set": payload.dict()}, upsert=True
    )
    return payload


# --- Dashboard summary ---
@api_router.get("/dashboard")
async def dashboard():
    now = datetime.now(timezone.utc)
    month_key = now.strftime("%Y-%m")

    accounts = await find_all("accounts")
    corrente_total = sum(a["balance"] for a in accounts if a.get("type") == "corrente")
    poupanca_total = sum(a["balance"] for a in accounts if a.get("type") == "poupanca")
    prazo_total = sum(a["balance"] for a in accounts if a.get("type") == "prazo")
    patrimonio = corrente_total + poupanca_total + prazo_total

    txs_month = await db.transactions.find(
        {"user_id": DEFAULT_USER, "date": {"$regex": f"^{month_key}"}}, PROJECTION
    ).to_list(5000)
    receitas_mes = sum(t["amount"] for t in txs_month if t["type"] == "income")
    despesas_mes = sum(t["amount"] for t in txs_month if t["type"] == "expense")

    annuals = await find_all("annual_expenses")
    annual_total = sum(a["amount"] for a in annuals)
    reserva_mensal = annual_total / 12 if annual_total else 0.0

    goals = await find_all("goals")
    objetivo_poupanca_mensal = sum(g.get("monthly_contribution", 0) for g in goals)

    disponivel = receitas_mes - despesas_mes - reserva_mensal - objetivo_poupanca_mensal

    # próximas despesas anuais (within next 90 days)
    upcoming = []
    today = now.date()
    for a in annuals:
        try:
            year = today.year if (a["month"], a["day"]) >= (today.month, today.day) else today.year + 1
            from datetime import date as _date
            last_day = calendar.monthrange(year, a["month"])[1]
            d = _date(year, a["month"], min(a["day"], last_day))
            days_left = (d - today).days
            if days_left <= 120:
                upcoming.append({
                    "id": a["id"],
                    "name": a["name"],
                    "amount": a["amount"],
                    "date": d.isoformat(),
                    "days_left": days_left,
                })
        except Exception:
            pass
    upcoming.sort(key=lambda x: x["days_left"])

    return {
        "patrimonio": patrimonio,
        "corrente_total": corrente_total,
        "poupanca_total": poupanca_total,
        "prazo_total": prazo_total,
        "receitas_mes": receitas_mes,
        "despesas_mes": despesas_mes,
        "poupanca_prevista": receitas_mes - despesas_mes,
        "reserva_mensal": reserva_mensal,
        "objetivo_poupanca_mensal": objetivo_poupanca_mensal,
        "disponivel": disponivel,
        "upcoming_expenses": upcoming[:8],
        "annual_total": annual_total,
    }


# --- Reports ---
@api_router.get("/reports/monthly")
async def monthly_report(year: int):
    pipeline = [
        {"$match": {"user_id": DEFAULT_USER, "date": {"$regex": f"^{year}"}}},
        {"$group": {
            "_id": {"month": {"$substr": ["$date", 5, 2]}, "type": "$type"},
            "total": {"$sum": "$amount"},
        }},
    ]
    rows = await db.transactions.aggregate(pipeline).to_list(500)
    months = {f"{m:02d}": {"income": 0.0, "expense": 0.0} for m in range(1, 13)}
    for r in rows:
        m = r["_id"]["month"]
        t = r["_id"]["type"]
        if m in months:
            months[m][t] = r["total"]
    return [{"month": m, **v} for m, v in sorted(months.items())]


@api_router.get("/reports/expenses-by-category")
async def expenses_by_category(month: Optional[str] = None):
    match: Dict[str, Any] = {"user_id": DEFAULT_USER, "type": "expense"}
    if month:
        match["date"] = {"$regex": f"^{month}"}
    pipeline = [
        {"$match": match},
        {"$group": {"_id": "$category", "total": {"$sum": "$amount"}}},
        {"$sort": {"total": -1}},
    ]
    rows = await db.transactions.aggregate(pipeline).to_list(100)
    return [{"category": r["_id"], "total": r["total"]} for r in rows]


@api_router.get("/reports/vehicle/{vehicle_id}")
async def vehicle_report(vehicle_id: str):
    year_key = datetime.now(timezone.utc).strftime("%Y")
    fuel = await db.fuel_entries.find(
        {"user_id": DEFAULT_USER, "vehicle_id": vehicle_id, "date": {"$regex": f"^{year_key}"}}, PROJECTION
    ).to_list(2000)
    maint = await db.maintenance_records.find(
        {"user_id": DEFAULT_USER, "vehicle_id": vehicle_id, "date": {"$regex": f"^{year_key}"}}, PROJECTION
    ).to_list(2000)

    fuel_total = sum(f["total_price"] for f in fuel)
    fuel_liters = sum(f["liters"] for f in fuel)
    maint_total = sum(m["cost"] for m in maint)

    # consumo médio l/100km usando 2 abastecimentos consecutivos
    fuel_sorted = sorted(fuel, key=lambda x: x["km"])
    consumo = 0.0
    cost_per_km = 0.0
    if len(fuel_sorted) >= 2:
        km_range = fuel_sorted[-1]["km"] - fuel_sorted[0]["km"]
        liters_used = sum(f["liters"] for f in fuel_sorted[1:])
        total_cost_range = sum(f["total_price"] for f in fuel_sorted[1:])
        if km_range > 0:
            consumo = (liters_used / km_range) * 100
            cost_per_km = total_cost_range / km_range

    annuals = await db.annual_expenses.find(
        {"user_id": DEFAULT_USER, "vehicle_id": vehicle_id}, PROJECTION
    ).to_list(200)
    annual_total = sum(a["amount"] for a in annuals)

    return {
        "fuel_total": fuel_total,
        "fuel_liters": fuel_liters,
        "maintenance_total": maint_total,
        "annual_expenses_total": annual_total,
        "total_year": fuel_total + maint_total + annual_total,
        "consumo_l_100km": round(consumo, 2),
        "cost_per_km": round(cost_per_km, 3),
        "fuel_entries_count": len(fuel),
        "maintenance_count": len(maint),
    }


# --- Categories (distinct used in transactions) ---
@api_router.get("/categories")
async def list_categories(type: Optional[str] = None):
    match: Dict[str, Any] = {"user_id": DEFAULT_USER}
    if type:
        match["type"] = type
    cats = await db.transactions.distinct("category", match)
    cats = [c for c in cats if c]
    cats.sort()
    return cats


# --- Reset / Clear all data ---
@api_router.post("/reset")
async def reset_data():
    for col in ["accounts", "transactions", "annual_expenses", "goals",
                "vehicles", "fuel_entries", "maintenance_records", "tires"]:
        await db[col].delete_many({"user_id": DEFAULT_USER})
    return {"ok": True, "message": "Dados limpos."}


# --- Seed (dev helper) ---
@api_router.post("/seed-demo")
async def seed_demo():
    await db.accounts.delete_many({"user_id": DEFAULT_USER})
    await db.transactions.delete_many({"user_id": DEFAULT_USER})
    await db.annual_expenses.delete_many({"user_id": DEFAULT_USER})
    await db.goals.delete_many({"user_id": DEFAULT_USER})
    await db.vehicles.delete_many({"user_id": DEFAULT_USER})
    await db.fuel_entries.delete_many({"user_id": DEFAULT_USER})
    await db.maintenance_records.delete_many({"user_id": DEFAULT_USER})
    await db.tires.delete_many({"user_id": DEFAULT_USER})

    today = datetime.now(timezone.utc).date()
    month = today.strftime("%Y-%m")

    corrente = Account(name="Conta Corrente", bank="Millennium", type="corrente", balance=1250.0)
    poupanca = Account(name="Poupança", bank="ActivoBank", type="poupanca", balance=5800.0)
    prazo = Account(name="DP 12 meses", bank="CGD", type="prazo", balance=3000.0,
                    interest_rate=2.85, maturity_date=f"{today.year + 1}-03-15")
    await db.accounts.insert_many([corrente.dict(), poupanca.dict(), prazo.dict()])

    txs = [
        Transaction(type="income", category="Salário", amount=1850.0, date=f"{month}-05", description="Salário"),
        Transaction(type="expense", category="Casa", amount=450.0, date=f"{month}-08", description="Renda"),
        Transaction(type="expense", category="Alimentação", amount=180.0, date=f"{month}-12", description="Supermercado"),
        Transaction(type="expense", category="Combustível", amount=70.0, date=f"{month}-14", description="Abastecimento"),
        Transaction(type="expense", category="Ginásio", amount=35.0, date=f"{month}-02"),
    ]
    await db.transactions.insert_many([t.dict() for t in txs])

    annuals = [
        AnnualExpense(name="Seguro Automóvel", amount=420.0, month=3, day=15, category="Carro"),
        AnnualExpense(name="IUC", amount=65.0, month=6, day=30, category="Carro"),
        AnnualExpense(name="Revisão Anual", amount=180.0, month=9, day=10, category="Carro"),
        AnnualExpense(name="Inspeção", amount=35.0, month=11, day=20, category="Carro"),
    ]
    await db.annual_expenses.insert_many([a.dict() for a in annuals])

    goals = [
        Goal(name="Fundo de Emergência", target_amount=6000.0, current_amount=2200.0, monthly_contribution=200.0),
        Goal(name="Férias", target_amount=2000.0, current_amount=750.0, monthly_contribution=150.0),
    ]
    await db.goals.insert_many([g.dict() for g in goals])

    veh = Vehicle(brand="Volkswagen", model="Golf", year=2018, plate="AA-12-BB",
                  fuel_type="Diesel", current_km=120500)
    await db.vehicles.insert_one(veh.dict())

    fuels = [
        FuelEntry(vehicle_id=veh.id, date=f"{month}-01", km=119800, liters=42.5,
                  total_price=68.50, price_per_liter=round(68.50/42.5, 3)),
        FuelEntry(vehicle_id=veh.id, date=f"{month}-14", km=120500, liters=40.2,
                  total_price=64.20, price_per_liter=round(64.20/40.2, 3)),
    ]
    await db.fuel_entries.insert_many([f.dict() for f in fuels])

    maints = [
        MaintenanceRecord(vehicle_id=veh.id, component="oleo", date=f"{today.year}-01-15",
                          km=115000, cost=85.0, lifespan_km=15000,
                          brand="Castrol", model="Edge 5W-30"),
        MaintenanceRecord(vehicle_id=veh.id, component="travoes", date=f"{today.year-1}-06-20",
                          km=98000, cost=220.0, lifespan_km=40000,
                          brand="Brembo", model="Pastilhas Cerâmicas"),
    ]
    await db.maintenance_records.insert_many([m.dict() for m in maints])

    tire = Tire(vehicle_id=veh.id, brand="Michelin", model="Primacy 4",
                install_date=f"{today.year-1}-04-10", install_km=100000,
                price=480.0, lifespan_km=40000)
    await db.tires.insert_one(tire.dict())

    return {"ok": True, "message": "Dados demo criados."}


app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
