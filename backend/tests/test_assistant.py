def test_assistant_local_mode_and_sensitive_input_guard(client, customer_token):
    headers = {"Authorization": f"Bearer {customer_token}"}
    safe = client.post("/api/v1/assistant/message", headers=headers, json={"message": "I need help with a refund"})
    assert safe.status_code == 200
    assert safe.json()["mode"] == "mock"
    assert safe.json()["suggested_category"] == "Refund"

    sensitive = client.post("/api/v1/assistant/message", headers=headers, json={
        "message": "My card number is 4111111111111111",
    })
    assert sensitive.status_code == 200
    assert sensitive.json()["mode"] == "local-safety-filter"
    assert "don't share" in sensitive.json()["reply"]


def test_admin_only_analytics(client, customer_token):
    response = client.get("/api/v1/analytics", headers={"Authorization": f"Bearer {customer_token}"})
    assert response.status_code == 403
