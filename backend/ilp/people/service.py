from datetime import datetime
from typing import Any
from uuid import UUID, uuid4
from zoneinfo import ZoneInfo

from ilp.auth.models import Identity
from ilp.auth.repository import ProfileRepository
from ilp.people.due import derive, due_order
from ilp.people.models import (
    GroupMeetupCreate,
    GroupMeetupResult,
    Meetup,
    MeetupInput,
    Person,
    PersonContext,
)
from ilp.people.repository import JournalFailure, PeopleRepository


class PeopleService:
    def __init__(self, repository: PeopleRepository, profiles: ProfileRepository) -> None:
        self.repository, self.profiles = repository, profiles

    def people(self, account: Identity) -> list[Person]:
        timezone = self.profiles.read(account.owner_id, account.token).timezone
        today = datetime.now(ZoneInfo(timezone)).date()
        rows = self.repository.people(account)
        cutoff = today.isoformat()
        if any(row["next_scheduled_on"] and row["next_scheduled_on"] < cutoff for row in rows):
            self.repository.expire_plans(account)
            rows = self.repository.people(account)
        result = []
        for row in rows:
            dates = [entry["completed_on"] for entry in row.pop("meetups")]
            row["last_seen"] = max(dates, default=None)
            result.append(derive(Person.model_validate(row), today))
        return sorted(result, key=due_order)

    def history(self, account: Identity, person: UUID) -> list[Meetup]:
        if not any(p.id == person for p in self.people(account)):
            raise JournalFailure(404)
        return [Meetup.model_validate(row) for row in self.repository.meetups(account, person)]

    def group_meetup(self, account: Identity, value: GroupMeetupCreate) -> GroupMeetupResult:
        timezone = self.profiles.read(account.owner_id, account.token).timezone
        today = datetime.now(ZoneInfo(timezone)).date()
        if value.completed_on > today or (value.planned_on and value.planned_on > today):
            raise JournalFailure(422)
        if value.planned_on and value.planned_on < today:
            # The existing receipt still permits retrying a confirmation committed before midnight.
            self.repository.expire_plans(account)
        return GroupMeetupResult.model_validate(
            self.repository.group_meetup(account, value.model_dump(mode="json"))
        )

    def context(self, account: Identity, person: UUID) -> PersonContext:
        return PersonContext.model_validate(self.repository.context(account, person))

    def save_context(self, account: Identity, person: UUID, value: PersonContext) -> PersonContext:
        return PersonContext.model_validate(
            self.repository.save_context(
                account, person, value.revision, value.model_dump(mode="json", exclude={"revision"})
            )
        )

    def write(
        self,
        account: Identity,
        action: str,
        target: UUID | None,
        revision: int,
        payload: dict[str, Any],
    ) -> Any:
        if action in ("meetup_create", "meetup_edit"):
            meetup = MeetupInput.model_validate({k: payload[k] for k in ("completed_on", "note")})
            timezone = self.profiles.read(account.owner_id, account.token).timezone
            if meetup.completed_on > datetime.now(ZoneInfo(timezone)).date():
                raise JournalFailure(422)
        result = self.repository.write(account, action, target or uuid4(), revision, payload)
        if action == "nudge":
            return next(p for p in self.people(account) if p.id == target)
        return result
