from fastapi.testclient import TestClient

from backend.app.railway import create_app


def test_railway_routes(tmp_path):
    (tmp_path / "index.html").write_text("SupportPilot UI")
    (tmp_path / "widget.js").write_text("/* embed */")
    with TestClient(create_app(tmp_path)) as client:
        for path in ["/", "/pricing", "/help/khyber-sole", "/widget/acme", "/login"]:
            response = client.get(path)
            assert response.text == "SupportPilot UI"
            assert response.headers["referrer-policy"] == "no-referrer"
        assert client.get("/widget.js").text == "/* embed */"
        assert client.get("/assets/missing.js").status_code == 404
        assert client.get("/api/health").json() == {"status": "healthy"}
        assert client.get("/api/missing").status_code == 404
        assert client.post("/api/help/example/sessions", headers={
            "Content-Length": str(6 * 1024 * 1024 + 1)
        }).status_code == 413
