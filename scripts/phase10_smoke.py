"""Synthetic integration checks for Phase 10, called by the local two-user drill."""

import asyncio
from datetime import datetime
from typing import cast
from uuid import uuid4
from zoneinfo import ZoneInfo

import httpx


async def exercise_phase10(
    api: httpx.AsyncClient, sessions: list[tuple[str, str]], public_key: str, data_url: str
) -> None:
    own = {"Authorization": "Bearer " + sessions[0][1]}
    foreign = {"Authorization": "Bearer " + sessions[1][1]}

    today = datetime.now(ZoneInfo("America/Toronto")).date().isoformat()

    async def person(name: str, headers: dict[str, str], plan: str) -> dict[str, object]:
        response = await api.post(
            "/api/people",
            headers=headers,
            json={
                "name": name,
                "next_scheduled_on": plan,
                "cadence_count": 1,
                "cadence_unit": "months",
            },
        )
        response.raise_for_status()
        return cast(dict[str, object], response.json())

    first, second = (
        await person("Phase 10 synthetic A", own, today),
        await person("Phase 10 synthetic B", own, "2020-01-02"),
    )
    other = await person("Phase 10 synthetic foreign", foreign, "2020-01-02")
    ids = [first["id"], second["id"]]
    path = "/api/meetups/group"
    batch = {
        "person_ids": ids,
        "completed_on": "2020-02-29",
        "note": "Synthetic group note",
        "request_id": str(uuid4()),
    }
    assert (await api.post(path, json=batch)).status_code == 401
    assert (
        await api.post(path, headers=own, json={**batch, "person_ids": [ids[0], other["id"]]})
    ).status_code == 404
    assert (await api.get(f"/api/people/{ids[0]}/meetups", headers=own)).json() == []
    outcomes = await asyncio.gather(*(api.post(path, headers=own, json=batch) for _ in range(2)))
    assert all(result.status_code == 200 and result.json() == {"count": 2} for result in outcomes)
    assert (
        await api.post(path, headers=own, json={**batch, "note": "Different"})
    ).status_code == 409
    for pid in ids:
        history = (await api.get(f"/api/people/{pid}/meetups", headers=own)).json()
        assert len(history) == 1 and history[0]["note"] == batch["note"]
    rows = (await api.get("/api/people", headers=own)).json()
    current = next(row for row in rows if row["id"] == ids[0])
    assert current["last_seen"] == "2020-02-29" and current["next_scheduled_on"] == today
    expired = next(row for row in rows if row["id"] == ids[1])
    assert expired["next_scheduled_on"] is None and expired["last_seen"] == "2020-02-29"
    with httpx.Client(base_url=data_url, timeout=10) as data:
        anonymous = data.post("/rpc/expire_meetup_plans", headers={"apikey": public_key}, json={})
        assert anonymous.is_error
        for person_id, auth, expected_plan in (
            (ids[1], own, None),
            (other["id"], foreign, "2020-01-02"),
        ):
            stored = data.get(
                "/people",
                headers={**auth, "apikey": public_key},
                params={"id": f"eq.{person_id}", "select": "next_scheduled_on"},
            )
            assert stored.json() == [{"next_scheduled_on": expected_plan}]
    context_path = f"/api/people/{ids[0]}/context"
    assert (await api.get(context_path, headers=foreign)).status_code == 404
    context = {
        "revision": current["revision"],
        "personal_note": "Synthetic private note",
        "conversation_topics": [
            {"id": str(uuid4()), "text": "Synthetic topic", "discussed": False}
        ],
    }
    assert (await api.put(context_path, headers=foreign, json=context)).status_code == 404
    saved = await api.put(context_path, headers=own, json=context)
    assert saved.status_code == 200 and saved.json()["personal_note"] == context["personal_note"]
    assert (await api.put(context_path, headers=own, json=context)).status_code == 409
    assert (await api.get(context_path, headers=own)).json() == saved.json()
    assert "Synthetic private note" not in (await api.get("/api/people", headers=own)).text
    plan = {
        "person_ids": [ids[0]],
        "completed_on": today,
        "request_id": str(uuid4()),
        "planned_on": today,
        "expected_revision": current["revision"],
    }
    assert (await api.post(path, headers=own, json=plan)).status_code == 409
    plan["expected_revision"] = saved.json()["revision"]
    for _ in range(2):
        assert (await api.post(path, headers=own, json=plan)).json() == {"count": 1}
    current = next(
        row for row in (await api.get("/api/people", headers=own)).json() if row["id"] == ids[0]
    )
    assert current["next_scheduled_on"] is None
    assert len((await api.get(f"/api/people/{ids[0]}/meetups", headers=own)).json()) == 2
    person_path = f"/api/people/{ids[0]}"
    edit = {
        "name": current["name"],
        "cadence_count": current["cadence_count"],
        "cadence_unit": current["cadence_unit"],
        "revision": current["revision"],
    }
    assert (
        await api.put(person_path, headers=own, json={**edit, "calendar_color": "invalid"})
    ).status_code == 422
    assert (
        await api.put(person_path, headers=foreign, json={**edit, "calendar_color": "red"})
    ).status_code == 404
    colored = await api.put(person_path, headers=own, json={**edit, "calendar_color": "purple"})
    colored.raise_for_status()
    assert colored.json()["calendar_color"] == "purple"
    assert (
        await api.put(person_path, headers=own, json={**edit, "calendar_color": None})
    ).status_code == 409
    edit["revision"] = colored.json()["revision"]
    rescheduled = await api.put(
        person_path, headers=own, json={**edit, "next_scheduled_on": "2099-11-26"}
    )
    rescheduled.raise_for_status()
    assert rescheduled.json()["calendar_color"] == "purple"
    assert (
        next(
            row for row in (await api.get("/api/people", headers=own)).json() if row["id"] == ids[0]
        )["calendar_color"]
        == "purple"
    )
    edit["revision"] = rescheduled.json()["revision"]
    with httpx.Client(base_url=data_url, timeout=10) as data:
        assert data.get("/group_meetup_requests", headers={"apikey": public_key}).is_error
        assert (
            data.get("/group_meetup_requests", headers={**foreign, "apikey": public_key}).json()
            == []
        )
        assert (
            data.get(
                "/people",
                headers={**foreign, "apikey": public_key},
                params={
                    "id": "eq." + str(ids[0]),
                    "select": "personal_note,conversation_topics,calendar_color",
                },
            ).json()
            == []
        )
        assert data.post(
            "/rpc/person_context_write",
            headers={**foreign, "apikey": public_key},
            json={
                "target": ids[0],
                "expected": current["revision"],
                "payload": {"personal_note": "No", "conversation_topics": []},
            },
        ).is_error
        invalid = data.patch(
            "/people",
            headers={**own, "apikey": public_key},
            params={"id": "eq." + str(ids[0])},
            json={"calendar_color": "#ff0000", "revision": rescheduled.json()["revision"] + 1},
        )
        assert invalid.is_error and invalid.json().get("code") == "23514"
    cleared = await api.put(person_path, headers=own, json={**edit, "calendar_color": None})
    cleared.raise_for_status()
    assert cleared.json()["calendar_color"] is None
    assert cleared.json()["next_scheduled_on"] == "2099-11-26"
    print(
        "Phase 10 synthetic group retry, plan confirmation, context and two-user isolation passed."
    )
