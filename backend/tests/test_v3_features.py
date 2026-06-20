"""Saldo+ v3 backend tests: categories endpoint, reset, tx-delete reverses balance,
vehicle-delete cascades."""
import pytest


def _api(api_url, path):
    return f"{api_url}{path}"


# -------- v3: GET /api/categories --------
class TestCategories:
    def test_categories_returns_distinct_sorted_no_duplicates(self, api_client, api_url):
        # reset to known state
        api_client.post(_api(api_url, "/reset"))

        # create an account so tx balance delta won't break anything
        acc = api_client.post(_api(api_url, "/accounts"), json={
            "name": "TEST_CatAcc", "type": "corrente", "balance": 0.0
        }).json()
        aid = acc["id"]

        # create expenses with duplicates + extra cat
        for cat in ["TEST_Alimentação", "TEST_Casa", "TEST_Alimentação", "TEST_Combustível"]:
            r = api_client.post(_api(api_url, "/transactions"), json={
                "account_id": aid, "type": "expense", "category": cat,
                "amount": 10.0, "date": "2026-01-05"
            })
            assert r.status_code == 200

        # one income with different category
        api_client.post(_api(api_url, "/transactions"), json={
            "account_id": aid, "type": "income", "category": "TEST_Salário",
            "amount": 100.0, "date": "2026-01-06"
        })

        # GET /categories?type=expense
        r = api_client.get(_api(api_url, "/categories?type=expense"))
        assert r.status_code == 200
        exp = r.json()
        assert isinstance(exp, list)
        # must contain expense cats and not the income one
        for c in ["TEST_Alimentação", "TEST_Casa", "TEST_Combustível"]:
            assert c in exp, f"expense cat {c} missing"
        assert "TEST_Salário" not in exp
        # distinct (no duplicates)
        assert len(exp) == len(set(exp))
        # sorted
        assert exp == sorted(exp)

        # GET /categories?type=income
        r = api_client.get(_api(api_url, "/categories?type=income"))
        assert r.status_code == 200
        inc = r.json()
        assert "TEST_Salário" in inc
        assert "TEST_Casa" not in inc
        assert inc == sorted(inc)
        assert len(inc) == len(set(inc))

        # GET /categories (no type) returns both
        r = api_client.get(_api(api_url, "/categories"))
        assert r.status_code == 200
        all_cats = r.json()
        for c in ["TEST_Alimentação", "TEST_Casa", "TEST_Combustível", "TEST_Salário"]:
            assert c in all_cats
        assert all_cats == sorted(all_cats)
        assert len(all_cats) == len(set(all_cats))


# -------- v3: POST /api/reset wipes everything --------
class TestReset:
    def test_reset_wipes_all_collections(self, api_client, api_url):
        # seed full demo
        r = api_client.post(_api(api_url, "/seed-demo"))
        assert r.status_code == 200

        # sanity: data exists
        assert len(api_client.get(_api(api_url, "/accounts")).json()) > 0
        assert len(api_client.get(_api(api_url, "/transactions")).json()) > 0
        assert len(api_client.get(_api(api_url, "/vehicles")).json()) > 0
        assert len(api_client.get(_api(api_url, "/goals")).json()) > 0

        # reset
        r = api_client.post(_api(api_url, "/reset"))
        assert r.status_code == 200
        body = r.json()
        assert body.get("ok") is True

        # verify all collections empty
        for path in ["/accounts", "/transactions", "/annual-expenses", "/goals",
                     "/vehicles", "/fuel-entries", "/maintenance", "/tires"]:
            data = api_client.get(_api(api_url, path)).json()
            assert isinstance(data, list)
            assert len(data) == 0, f"after reset {path} is not empty: {data}"


# -------- v3: DELETE /api/transactions/{id} reverses balance --------
class TestTransactionDeleteReversesBalance:
    def test_delete_income_decreases_balance(self, api_client, api_url):
        api_client.post(_api(api_url, "/reset"))
        acc = api_client.post(_api(api_url, "/accounts"), json={
            "name": "TEST_TxRev", "type": "corrente", "balance": 100.0
        }).json()
        aid = acc["id"]

        # add income +50 -> balance 150
        tx = api_client.post(_api(api_url, "/transactions"), json={
            "account_id": aid, "type": "income", "category": "TEST",
            "amount": 50.0, "date": "2026-01-10"
        }).json()
        accs = api_client.get(_api(api_url, "/accounts")).json()
        b = next(a for a in accs if a["id"] == aid)["balance"]
        assert abs(b - 150.0) < 0.01

        # delete tx -> balance back to 100
        r = api_client.delete(_api(api_url, f"/transactions/{tx['id']}"))
        assert r.status_code == 200
        accs = api_client.get(_api(api_url, "/accounts")).json()
        b = next(a for a in accs if a["id"] == aid)["balance"]
        assert abs(b - 100.0) < 0.01, f"after delete income, balance should revert to 100, got {b}"

    def test_delete_expense_increases_balance(self, api_client, api_url):
        api_client.post(_api(api_url, "/reset"))
        acc = api_client.post(_api(api_url, "/accounts"), json={
            "name": "TEST_TxRev2", "type": "corrente", "balance": 200.0
        }).json()
        aid = acc["id"]

        tx = api_client.post(_api(api_url, "/transactions"), json={
            "account_id": aid, "type": "expense", "category": "TEST",
            "amount": 80.0, "date": "2026-01-11"
        }).json()
        accs = api_client.get(_api(api_url, "/accounts")).json()
        b = next(a for a in accs if a["id"] == aid)["balance"]
        assert abs(b - 120.0) < 0.01

        r = api_client.delete(_api(api_url, f"/transactions/{tx['id']}"))
        assert r.status_code == 200
        accs = api_client.get(_api(api_url, "/accounts")).json()
        b = next(a for a in accs if a["id"] == aid)["balance"]
        assert abs(b - 200.0) < 0.01, f"after delete expense, balance should revert to 200, got {b}"

    def test_delete_unknown_tx_returns_404(self, api_client, api_url):
        r = api_client.delete(_api(api_url, "/transactions/does-not-exist-id"))
        assert r.status_code == 404


# -------- v3: DELETE /api/vehicles/{id} cascades --------
class TestVehicleDeleteCascades:
    def test_vehicle_delete_removes_fuel_maintenance_tires(self, api_client, api_url):
        api_client.post(_api(api_url, "/reset"))

        veh = api_client.post(_api(api_url, "/vehicles"), json={
            "brand": "TEST_VW", "model": "Golf", "year": 2020,
            "plate": "TT-99-TT", "fuel_type": "Gasolina", "current_km": 10000
        }).json()
        vid = veh["id"]

        # create children
        api_client.post(_api(api_url, "/fuel-entries"), json={
            "vehicle_id": vid, "date": "2026-01-01",
            "km": 10100, "liters": 40.0, "total_price": 72.0
        })
        api_client.post(_api(api_url, "/maintenance"), json={
            "vehicle_id": vid, "component": "oleo", "date": "2026-01-02",
            "km": 10200, "cost": 60.0, "lifespan_km": 15000,
            "brand": "TEST_B", "model": "TEST_M"
        })
        api_client.post(_api(api_url, "/tires"), json={
            "vehicle_id": vid, "brand": "TEST_T", "model": "X",
            "install_date": "2026-01-01", "install_km": 10000,
            "price": 300.0, "lifespan_km": 40000
        })

        # sanity
        assert len(api_client.get(_api(api_url, f"/fuel-entries?vehicle_id={vid}")).json()) == 1
        assert len(api_client.get(_api(api_url, f"/maintenance?vehicle_id={vid}")).json()) == 1
        assert len(api_client.get(_api(api_url, f"/tires?vehicle_id={vid}")).json()) == 1

        # delete vehicle
        r = api_client.delete(_api(api_url, f"/vehicles/{vid}"))
        assert r.status_code == 200

        # all children gone
        assert api_client.get(_api(api_url, f"/fuel-entries?vehicle_id={vid}")).json() == []
        assert api_client.get(_api(api_url, f"/maintenance?vehicle_id={vid}")).json() == []
        assert api_client.get(_api(api_url, f"/tires?vehicle_id={vid}")).json() == []

        # vehicle gone
        vs = api_client.get(_api(api_url, "/vehicles")).json()
        assert not any(v["id"] == vid for v in vs)
