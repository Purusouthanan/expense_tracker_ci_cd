def test_list_categories_returns_canonical_eight(client):
    res = client.get("/api/v1/categories")
    assert res.status_code == 200
    items = res.json()["items"]
    assert len(items) == 8
    names = {item["name"] for item in items}
    assert names == {
        "Food",
        "Transportation",
        "Shopping",
        "Entertainment",
        "Healthcare",
        "Education",
        "Bills",
        "Other",
    }
    for item in items:
        assert item["color"].startswith("#")
        assert item["bg_color"].startswith("#")
        assert item["icon"]
