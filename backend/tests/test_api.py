def test_customer_request_flow_and_private_access(client, customer_token):
    headers = {"Authorization": f"Bearer {customer_token}"}
    created = client.post("/api/v1/requests", headers=headers, json={
        "category": "Failed Transaction",
        "description": "A demo purchase on Monday appears as declined.",
    })
    assert created.status_code == 201
    body = created.json()
    assert body["ticket_id"].startswith("RX-")
    assert body["status"] == "Open"
    assert body["workflow_mode"] == "mock"
    assert body["workflow_status"] == "queued"

    listed = client.get("/api/v1/requests", headers=headers)
    assert listed.status_code == 200
    assert [row["ticket_id"] for row in listed.json()] == [body["ticket_id"]]

    stranger = client.post("/api/v1/auth/register", json={
        "name": "Another Customer", "email": "other@example.com", "password": "another-secure-pass",
    }).json()["access_token"]
    hidden = client.get(f"/api/v1/requests/{body['ticket_id']}", headers={"Authorization": f"Bearer {stranger}"})
    assert hidden.status_code == 404


def test_authentication_and_customer_role_cannot_update_ticket(client, customer_token):
    assert client.get("/api/v1/requests").status_code == 401
    created = client.post("/api/v1/requests", headers={"Authorization": f"Bearer {customer_token}"}, json={
        "category": "Refund", "description": "Please review this mock refund request.",
    }).json()
    denied = client.patch(
        f"/api/v1/requests/{created['ticket_id']}",
        headers={"Authorization": f"Bearer {customer_token}"},
        json={"status": "Resolved", "resolution_notes": "Done"},
    )
    assert denied.status_code == 403


def test_customer_cannot_provision_support_agents(client, customer_token):
    response = client.post(
        "/api/v1/agents",
        headers={"Authorization": f"Bearer {customer_token}"},
        json={"name": "Unauthorized Agent", "email": "agent@example.com", "password": "another-secure-pass"},
    )
    assert response.status_code == 403


def test_guest_gets_seeded_read_only_demo(client):
    guest = client.post("/api/v1/auth/guest")
    assert guest.status_code == 200
    assert guest.json()["user"]["is_guest"] is True
    headers = {"Authorization": f"Bearer {guest.json()['access_token']}"}

    sample_requests = client.get("/api/v1/requests", headers=headers)
    assert sample_requests.status_code == 200
    assert len(sample_requests.json()) == 3
    assert all(item["customer_name"] == "ResolveX Guest" for item in sample_requests.json())

    denied = client.post("/api/v1/requests", headers=headers, json={
        "category": "Refund",
        "description": "A guest cannot create a persisted sample ticket.",
    })
    assert denied.status_code == 403

    repeated = client.post("/api/v1/auth/guest")
    assert repeated.status_code == 200
    assert len(client.get("/api/v1/requests", headers=headers).json()) == 3


def test_request_validation_and_sensitive_data_filter(client, customer_token):
    headers = {"Authorization": f"Bearer {customer_token}"}
    invalid_category = client.post("/api/v1/requests", headers=headers, json={
        "category": "Other", "description": "A sufficiently long request description.",
    })
    assert invalid_category.status_code == 422
    sensitive = client.post("/api/v1/requests", headers=headers, json={
        "category": "Card Issue", "description": "My card number is 4111111111111111, please help.",
    })
    assert sensitive.status_code == 422
