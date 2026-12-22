from datetime import date, datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, model_validator

CalendarColor = Literal["red", "orange", "green", "teal", "blue", "purple"]


class PersonInput(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    name: str = Field(min_length=1, max_length=120)
    priority: Literal["closest", "close", "occasional", "distant"] | None = None
    cadence_count: int | None = Field(default=None, ge=1, le=365)
    cadence_unit: Literal["days", "weeks", "months"] | None = None
    archived: bool = False
    next_scheduled_on: date | None = None
    calendar_color: CalendarColor | None = None

    @model_validator(mode="after")
    def paired_cadence(self) -> "PersonInput":
        if (self.cadence_count is None) != (self.cadence_unit is None):
            raise ValueError("Choose both a cadence count and unit")
        return self


class Person(PersonInput):
    model_config = ConfigDict(extra="ignore")
    id: UUID
    revision: int
    created_at: datetime
    updated_at: datetime
    last_seen: date | None = None
    paused: bool = False
    snoozed_until: date | None = None
    dismissed_on: date | None = None
    due_on: date | None = None
    eligible_on: date | None = None
    timing: Literal["now", "soon", "later", "unknown"] = "unknown"
    suppression: Literal["archived", "paused", "scheduled", "snoozed", "dismissed"] | None = None
    reason: str = "No meetup logged"


class NudgeEdit(BaseModel):
    model_config = ConfigDict(extra="forbid")
    revision: int = Field(ge=1)
    action: Literal["snooze", "unsnooze", "dismiss", "undismiss", "pause", "unpause"]
    until: date | None = None


class PersonEdit(PersonInput):
    revision: int = Field(ge=1)


class MeetupInput(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    completed_on: date
    note: str = Field(default="", max_length=2000)


class MeetupCreate(MeetupInput):
    request_id: UUID


class MeetupEdit(MeetupInput):
    revision: int = Field(ge=1)


class Meetup(MeetupInput):
    model_config = ConfigDict(extra="ignore")
    id: UUID
    person_id: UUID
    revision: int
    created_at: datetime
    updated_at: datetime


class GroupMeetupCreate(MeetupCreate):
    person_ids: list[UUID] = Field(min_length=1, max_length=50)
    planned_on: date | None = None
    expected_revision: int | None = Field(default=None, ge=1)

    @model_validator(mode="after")
    def validate_participants(self) -> "GroupMeetupCreate":
        if len(set(self.person_ids)) != len(self.person_ids):
            raise ValueError("Duplicate participants")
        if (self.planned_on is None) != (self.expected_revision is None) or (
            self.planned_on is not None and len(self.person_ids) != 1
        ):
            raise ValueError("Invalid plan confirmation")
        return self


class GroupMeetupResult(BaseModel):
    count: int = Field(ge=1, le=50)


class ConversationTopic(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    id: UUID
    text: str = Field(min_length=1, max_length=500)
    discussed: bool = False


class ContextInput(BaseModel):
    model_config = ConfigDict(extra="forbid")
    personal_note: str = Field(default="", max_length=4000)
    conversation_topics: list[ConversationTopic] = Field(default_factory=list, max_length=100)

    @model_validator(mode="after")
    def unique_topics(self) -> "ContextInput":
        if len({topic.id for topic in self.conversation_topics}) != len(self.conversation_topics):
            raise ValueError("Duplicate conversation topic")
        return self


class PersonContext(ContextInput):
    revision: int = Field(ge=1)
