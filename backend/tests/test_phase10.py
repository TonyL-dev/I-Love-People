from datetime import date
from unittest.mock import Mock
from uuid import uuid4

import pytest
from ilp.auth.models import AccountProfile, Identity
from ilp.people.models import GroupMeetupCreate, PersonContext
from ilp.people.repository import JournalFailure
from ilp.people.service import PeopleService
from ilp.privacy.models import Backup
from pydantic import ValidationError


def test_group_validation_and_future_date() -> None:
    person = uuid4()
    values = {"request_id": uuid4(), "completed_on": "2020-01-01"}
    for invalid in ([], [person, person], [uuid4() for _ in range(51)]):
        with pytest.raises(ValidationError):
            GroupMeetupCreate.model_validate({**values, "person_ids": invalid})
    with pytest.raises(ValidationError):
        GroupMeetupCreate.model_validate(
            {**values, "person_ids": [person], "planned_on": "2020-01-01"}
        )
    account = Identity(
        owner_id=uuid4(), session_id=uuid4(), email="test@example.test", token="synthetic"
    )
    repository, profiles = Mock(), Mock()
    profiles.read.return_value = AccountProfile(owner_id=account.owner_id, timezone="UTC")
    service = PeopleService(repository, profiles)
    with pytest.raises(JournalFailure) as failure:
        service.group_meetup(
            account,
            GroupMeetupCreate.model_validate(
                {**values, "person_ids": [person], "completed_on": "2999-01-01"}
            ),
        )
    assert failure.value.status == 422
    repository.group_meetup.assert_not_called()
    value = GroupMeetupCreate.model_validate({**values, "person_ids": [person, uuid4()]})
    repository.group_meetup.return_value = {"count": 2}
    assert service.group_meetup(account, value).count == 2
    repository.group_meetup.assert_called_once_with(account, value.model_dump(mode="json"))


def test_context_and_legacy_backup() -> None:
    topic = {"id": str(uuid4()), "text": "A topic", "discussed": False}
    for topics in ([topic, topic], [{**topic, "text": " "}], [{**topic, "text": "x" * 501}]):
        with pytest.raises(ValidationError):
            PersonContext.model_validate({"revision": 1, "conversation_topics": topics})
    context = PersonContext.model_validate(
        {"revision": 1, "personal_note": "A private note", "conversation_topics": [topic]}
    )
    assert context.conversation_topics[0].text == "A topic"
    backup = Backup.model_validate(
        {
            "version": 1,
            "timezone": "UTC",
            "people": [
                {
                    "id": str(uuid4()),
                    "name": "Synthetic",
                    "paused": False,
                    "snoozed_until": None,
                    "dismissed_on": None,
                }
            ],
            "meetups": [],
        }
    )
    assert backup.people[0].personal_note == ""
    assert backup.people[0].conversation_topics == []


def test_context_revision_and_group_plan_payload() -> None:
    account = Identity(
        owner_id=uuid4(), session_id=uuid4(), email="test@example.test", token="synthetic"
    )
    person = uuid4()
    repository, profiles = Mock(), Mock()
    service = PeopleService(repository, profiles)
    context = PersonContext(revision=5, personal_note="Synthetic")
    repository.save_context.return_value = {
        "revision": 6,
        "personal_note": "Synthetic",
        "conversation_topics": [],
    }
    assert service.save_context(account, person, context).revision == 6
    repository.save_context.assert_called_once_with(
        account, person, 5, {"personal_note": "Synthetic", "conversation_topics": []}
    )
    day = date(2020, 1, 1)
    value = GroupMeetupCreate(
        request_id=uuid4(),
        person_ids=[person],
        completed_on=day,
        planned_on=day,
        expected_revision=6,
    )
    assert value.planned_on == day
