"""Saldo+ backend regression tests (v2 - prazo accounts, brand/model on maintenance)."""
import pytest
from datetime import datetime, timezone


def _api(api_url, path):
    return f"{api_url}{path}"


# -------- Seed / Health --------
class TestHealth:
    def test_root(self, api_client, api_url):
        r = api_client.get(_api(api_url, "/"))
        assert r.status_code == 200
        assert "Saldo+" in r.json().get("message", "")

    def test_seed_demo_creates_v2_data(self, api_client, api_url):
        """v2: seed-demo creates corrente + poupanca + prazo accounts; maintenance has brand/model."""
        r = api_client.post(_api(api_url, "/seed-demo"))
        assert r.status_code == 200
        assert r.json().get("ok") is True

        accs = api_client.get(_api(api_url, "/accounts")).json()
        assert len(accs) == 3, f"expected 3 accounts, got {len(accs)}"
        assert any(a["type"] == "corrente" for a in accs)
        assert any(a["type"] == "poupanca" for a in accs)
        prazo = next((a for a in accs if a["type"] == "prazo"), None)
        assert prazo is not None, "prazo account not created by seed"
        assert prazo["interest_rate"] > 0, "prazo must have interest_rate"
        assert prazo["maturity_date"], "prazo must have maturity_date"
        for a in accs:
            assert "_id" not in a

        # maintenance with brand/model
        ms = api_client.get(_api(api_url, "/maintenance")).json()
        assert len(ms) >= 2
        assert any(m.get("brand") and m.get("model") for m in ms), "maintenance seed must include brand/model"
        for m in ms:
            assert "_id" not in m
            assert "brand" in m and "model" in m

        vs = api_client.get(_api(api_url, "/vehicles")).json()
        assert len(vs) >= 1
        fs = api_client.get(_api(api_url, "/fuel-entries")).json()
        assert len(fs) >= 2


# -------- Dashboard --------
class TestDashboard:
    def test_dashboard_v2_fields_include_prazo(self, api_client, api_url):
        api_client.post(_api(api_url, "/seed-demo"))
        r = api_client.get(_api(api_url, "/dashboard"))
        assert r.status_code == 200
        d = r.json()
        for k in [
            "patrimonio", "corrente_total", "poupanca_total", "prazo_total",
            "receitas_mes", "despesas_mes", "reserva_mensal",
            "objetivo_poupanca_mensal", "disponivel", "upcoming_expenses",
            "annual_total",
        ]:
            assert k in d, f"missing {k}"
        # v2: patrimonio == corrente + poupanca + prazo
        assert abs(d["patrimonio"] - (d["corrente_total"] + d["poupanca_total"] + d["prazo_total"])) < 0.01
        assert d["prazo_total"] > 0, "prazo_total should reflect seeded DP balance"
        # reserva == annual/12
        assert abs(d["reserva_mensal"] - d["annual_total"] / 12) < 0.01
        # disponivel formula
        expected = d["receitas_mes"] - d["despesas_mes"] - d["reserva_mensal"] - d["objetivo_poupanca_mensal"]
        assert abs(d["disponivel"] - expected) < 0.01


# -------- Accounts CRUD + Prazo --------
class TestAccounts:
    def test_account_crud_and_balance_update(self, api_client, api_url):
        payload = {"name": "TEST_Conta", "bank": "TEST_Bank", "type": "corrente", "balance": 100.0}
        r = api_client.post(_api(api_url, "/accounts"), json=payload)
        assert r.status_code == 200
        acc = r.json()
        assert acc["name"] == "TEST_Conta"
        assert "_id" not in acc
        aid = acc["id"]

        tx = {"account_id": aid, "type": "income", "category": "TEST",
              "amount": 50.0, "date": "2026-01-10", "description": "test"}
        r = api_client.post(_api(api_url, "/transactions"), json=tx)
        assert r.status_code == 200

        accs = api_client.get(_api(api_url, "/accounts")).json()
        target = next(a for a in accs if a["id"] == aid)
        assert abs(target["balance"] - 150.0) < 0.01

        tx2 = {"account_id": aid, "type": "expense", "category": "TEST",
               "amount": 30.0, "date": "2026-01-11"}
        api_client.post(_api(api_url, "/transactions"), json=tx2)
        accs = api_client.get(_api(api_url, "/accounts")).json()
        target = next(a for a in accs if a["id"] == aid)
        assert abs(target["balance"] - 120.0) < 0.01

        r = api_client.delete(_api(api_url, f"/accounts/{aid}"))
        assert r.status_code == 200

    def test_create_prazo_account_persists_interest_and_maturity(self, api_client, api_url):
        """v2: POST /accounts with type='prazo' saves interest_rate and maturity_date."""
        payload = {
            "name": "TEST_DP", "bank": "TEST_Bank", "type": "prazo",
            "balance": 2500.0, "interest_rate": 3.25, "maturity_date": "2027-09-30",
        }
        r = api_client.post(_api(api_url, "/accounts"), json=payload)
        assert r.status_code == 200
        created = r.json()
        assert created["type"] == "prazo"
        assert abs(created["interest_rate"] - 3.25) < 0.001
        assert created["maturity_date"] == "2027-09-30"
        aid = created["id"]

        # GET verifies persistence
        accs = api_client.get(_api(api_url, "/accounts")).json()
        got = next(a for a in accs if a["id"] == aid)
        assert got["type"] == "prazo"
        assert abs(got["interest_rate"] - 3.25) < 0.001
        assert got["maturity_date"] == "2027-09-30"
        assert "_id" not in got

        # Dashboard prazo_total includes it
        d = api_client.get(_api(api_url, "/dashboard")).json()
        assert d["prazo_total"] >= 2500.0

        api_client.delete(_api(api_url, f"/accounts/{aid}"))


# -------- Annual expenses + Goals --------
class TestAnnualAndGoals:
    def test_create_annual_expense(self, api_client, api_url):
        p = {"name": "TEST_Seguro", "amount": 240.0, "month": 5, "day": 10, "category": "Carro"}
        r = api_client.post(_api(api_url, "/annual-expenses"), json=p)
        assert r.status_code == 200
        item = r.json()
        assert "_id" not in item
        api_client.delete(_api(api_url, f"/annual-expenses/{item['id']}"))

    def test_create_and_update_goal(self, api_client, api_url):
        p = {"name": "TEST_Goal", "target_amount": 1000.0, "current_amount": 100.0, "monthly_contribution": 50.0}
        r = api_client.post(_api(api_url, "/goals"), json=p)
        assert r.status_code == 200
        gid = r.json()["id"]
        p2 = {**p, "current_amount": 200.0}
        r = api_client.put(_api(api_url, f"/goals/{gid}"), json=p2)
        assert r.status_code == 200
        assert r.json()["current_amount"] == 200.0
        api_client.delete(_api(api_url, f"/goals/{gid}"))


# -------- Vehicles / Fuel / Maintenance / Tires --------
class TestVehicles:
    @pytest.fixture(scope="class")
    def vehicle_id(self, api_client, api_url):
        p = {"brand": "TEST", "model": "Car", "year": 2020, "plate": "ZZ-00-ZZ",
             "fuel_type": "Gasolina", "current_km": 50000}
        r = api_client.post(_api(api_url, "/vehicles"), json=p)
        assert r.status_code == 200
        vid = r.json()["id"]
        yield vid
        api_client.delete(_api(api_url, f"/vehicles/{vid}"))

    def test_create_fuel_computes_ppl(self, api_client, api_url, vehicle_id):
        p = {"vehicle_id": vehicle_id, "date": "2026-01-05",
             "km": 50500, "liters": 40.0, "total_price": 72.00}
        r = api_client.post(_api(api_url, "/fuel-entries"), json=p)
        assert r.status_code == 200
        e = r.json()
        assert abs(e["price_per_liter"] - 1.8) < 0.01
        v = next(x for x in api_client.get(_api(api_url, "/vehicles")).json() if x["id"] == vehicle_id)
        assert v["current_km"] == 50500

    def test_maintenance_v2_brand_and_model(self, api_client, api_url, vehicle_id):
        """v2: POST /maintenance accepts brand and model and GET returns them."""
        m = {"vehicle_id": vehicle_id, "component": "oleo", "date": "2026-01-02",
             "km": 50100, "cost": 60.0, "lifespan_km": 15000,
             "brand": "TEST_Castrol", "model": "TEST_Edge 5W-30",
             "notes": "v2 fields"}
        r = api_client.post(_api(api_url, "/maintenance"), json=m)
        assert r.status_code == 200
        created = r.json()
        assert created["brand"] == "TEST_Castrol"
        assert created["model"] == "TEST_Edge 5W-30"
        assert "_id" not in created

        items = api_client.get(_api(api_url, f"/maintenance?vehicle_id={vehicle_id}")).json()
        got = next(x for x in items if x["id"] == created["id"])
        assert got["brand"] == "TEST_Castrol"
        assert got["model"] == "TEST_Edge 5W-30"

    def test_tire_create(self, api_client, api_url, vehicle_id):
        t = {"vehicle_id": vehicle_id, "brand": "TEST_Tire", "model": "X",
             "install_date": "2026-01-01", "install_km": 50000, "price": 300.0, "lifespan_km": 40000}
        r = api_client.post(_api(api_url, "/tires"), json=t)
        assert r.status_code == 200

    def test_vehicle_report(self, api_client, api_url, vehicle_id):
        r = api_client.get(_api(api_url, f"/reports/vehicle/{vehicle_id}"))
        assert r.status_code == 200
        d = r.json()
        for k in ["fuel_total", "fuel_liters", "maintenance_total",
                  "annual_expenses_total", "total_year", "consumo_l_100km",
                  "cost_per_km", "fuel_entries_count", "maintenance_count"]:
            assert k in d


# -------- Reports --------
class TestReports:
    def test_monthly_returns_12(self, api_client, api_url):
        year = datetime.now(timezone.utc).year
        r = api_client.get(_api(api_url, f"/reports/monthly?year={year}"))
        assert r.status_code == 200
        data = r.json()
        assert isinstance(data, list) and len(data) == 12
        for row in data:
            assert "month" in row and "income" in row and "expense" in row

    def test_expenses_by_category_sorted(self, api_client, api_url):
        r = api_client.get(_api(api_url, "/reports/expenses-by-category"))
        assert r.status_code == 200
        rows = r.json()
        totals = [x["total"] for x in rows]
        assert totals == sorted(totals, reverse=True)
