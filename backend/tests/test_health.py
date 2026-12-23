def test_health_check_connected(client):
    res = client.get("/api/v1/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "healthy"
    assert body["database"] == "connected"
    assert body["version"] == "1.0.0"
    assert body["timestamp"].endswith("Z")
    assert "X-Request-ID" in res.headers
