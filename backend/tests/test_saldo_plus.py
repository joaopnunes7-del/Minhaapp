"""Saldo+ backend regression tests."""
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

    def test_seed_demo_creates_data(self, api_client, api_url):
        r = api_client.post(_api(api_url, "/seed-demo"))
        assert r.status_code == 200
        assert r.json().get("ok") is True
        accs = api_client.get(_api(api_url, "/accounts")).json()
        assert len(accs) == 2
        assert any(a["type"] == "corrente" for a in accs)
        assert any(a["type"] == "poupanca" for a in accs)
        for a in accs:
            assert "_id" not in a
        vs = api_client.get(_api(api_url, "/vehicles")).json()
        assert len(vs) >= 1
        fs = api_client.get(_api(api_url, "/fuel-entries")).json()
        assert len(fs) >= 2
        # price_per_liter computed
        for f in fs:
            assert abs(f["price_per_liter"] - round(f["total_price"] / f["liters"], 3)) < 0.01


# -------- Dashboard --------
class TestDashboard:
    def test_dashboard_fields(self, api_client, api_url):
        # ensure seed
        api_client.post(_api(api_url, "/seed-demo"))
        r = api_client.get(_api(api_url, "/dashboard"))
        assert r.status_code == 200
        d = r.json()
        for k in [
            "patrimonio", "corrente_total", "poupanca_total",
            "receitas_mes", "despesas_mes", "reserva_mensal",
            "objetivo_poupanca_mensal", "disponivel", "upcoming_expenses",
            "annual_total",
        ]:
            assert k in d, f"missing {k}"
        # patrimonio == corrente + poupanca
        assert abs(d["patrimonio"] - (d["corrente_total"] + d["poupanca_total"])) < 0.01
        # reserva == annual/12
        assert abs(d["reserva_mensal"] - d["annual_total"] / 12) < 0.01
        # disponivel formula
        expected = d["receitas_mes"] - d["despesas_mes"] - d["reserva_mensal"] - d["objetivo_poupanca_mensal"]
        assert abs(d["disponivel"] - expected) < 0.01


# -------- Accounts CRUD --------
class TestAccounts:
    def test_account_crud_and_balance_update(self, api_client, api_url):
        payload = {"name": "TEST_Conta", "bank": "TEST_Bank", "type": "corrente", "balance": 100.0}
        r = api_client.post(_api(api_url, "/accounts"), json=payload)
        assert r.status_code == 200
        acc = r.json()
        assert acc["name"] == "TEST_Conta"
        assert "_id" not in acc
        aid = acc["id"]

        # add income transaction
        tx = {"account_id": aid, "type": "income", "category": "TEST",
              "amount": 50.0, "date": "2026-01-10", "description": "test"}
        r = api_client.post(_api(api_url, "/transactions"), json=tx)
        assert r.status_code == 200

        # account balance should now be 150
        accs = api_client.get(_api(api_url, "/accounts")).json()
        target = next(a for a in accs if a["id"] == aid)
        assert abs(target["balance"] - 150.0) < 0.01

        # expense
        tx2 = {"account_id": aid, "type": "expense", "category": "TEST",
               "amount": 30.0, "date": "2026-01-11"}
        api_client.post(_api(api_url, "/transactions"), json=tx2)
        accs = api_client.get(_api(api_url, "/accounts")).json()
        target = next(a for a in accs if a["id"] == aid)
        assert abs(target["balance"] - 120.0) < 0.01

        # delete account (cleanup)
        r = api_client.delete(_api(api_url, f"/accounts/{aid}"))
        assert r.status_code == 200


# -------- Annual expenses + Goals --------
class TestAnnualAndGoals:
    def test_create_annual_expense(self, api_client, api_url):
        p = {"name": "TEST_Seguro", "amount": 240.0, "month": 5, "day": 10, "category": "Carro"}
        r = api_client.post(_api(api_url, "/annual-expenses"), json=p)
        assert r.status_code == 200
        item = r.json()
        assert "_id" not in item
        # cleanup
        api_client.delete(_api(api_url, f"/annual-expenses/{item['id']}"))

    def test_create_and_update_goal(self, api_client, api_url):
        p = {"name": "TEST_Goal", "target_amount": 1000.0, "current_amount": 100.0, "monthly_contribution": 50.0}
        r = api_client.post(_api(api_url, "/goals"), json=p)
        assert r.status_code == 200
        g = r.json()
        gid = g["id"]
        # update
        p2 = {**p, "current_amount": 200.0}
        r = api_client.put(_api(api_url, f"/goals/{gid}"), json=p2)
        assert r.status_code == 200
        assert r.json()["current_amount"] == 200.0
        # cleanup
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
        # current_km should update
        v = next(x for x in api_client.get(_api(api_url, "/vehicles")).json() if x["id"] == vehicle_id)
        assert v["current_km"] == 50500

    def test_maintenance_and_tire_create(self, api_client, api_url, vehicle_id):
        m = {"vehicle_id": vehicle_id, "component": "oleo", "date": "2026-01-02",
             "km": 50100, "cost": 60.0, "lifespan_km": 15000}
        r = api_client.post(_api(api_url, "/maintenance"), json=m)
        assert r.status_code == 200
        assert "_id" not in r.json()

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
