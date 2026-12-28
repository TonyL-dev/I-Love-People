from collections.abc import Callable, Coroutine
from typing import Annotated, Any
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, Request, Response
from fastapi.routing import APIRoute
from starlette.types import Message

from ilp.auth.models import Identity
from ilp.auth.repository import SupabaseProfileRepository
from ilp.auth.router import identity
from ilp.auth.service import public_config
from ilp.infrastructure.settings import get_settings
from ilp.people.models import (
    GroupMeetupCreate,
    GroupMeetupResult,
    Meetup,
    MeetupCreate,
    MeetupEdit,
    NudgeEdit,
    Person,
    PersonContext,
    PersonEdit,
    PersonInput,
)
from ilp.people.repository import JournalFailure, PeopleRepository
from ilp.people.service import PeopleService


class BoundedPeopleRoute(APIRoute):
    def get_route_handler(self) -> Callable[[Request], Coroutine[Any, Any, Response]]:
        handler = super().get_route_handler()

        async def bounded(request: Request) -> Response:
            group = request.method == "POST" and request.url.path.endswith("/meetups/group")
            context = request.method == "PUT" and request.url.path.endswith("/context")
            if not (group or context):
                return await handler(request)
            # Allow escaped Unicode while bounding the transport independently of field validation.
            limit = 32_000 if group else 800_000
            body = bytearray()
            async for chunk in request.stream():
                if len(body) + len(chunk) > limit:
                    raise HTTPException(413, "The request is too large.")
                body.extend(chunk)

            async def receive() -> Message:
                return {"type": "http.request", "body": bytes(body)}

            return await handler(Request(request.scope, receive))

        return bounded


router = APIRouter(prefix="/api", tags=["people"], route_class=BoundedPeopleRoute)
Account = Annotated[Identity, Depends(identity)]


def service() -> PeopleService:
    config = public_config(get_settings())
    return PeopleService(
        PeopleRepository(config.url, config.publishable_key),
        SupabaseProfileRepository(config.url, config.publishable_key),
    )


Service = Annotated[PeopleService, Depends(service)]


def write(
    svc: PeopleService,
    account: Identity,
    action: str,
    target: UUID | None,
    revision: int,
    payload: dict[str, Any],
) -> Any:
    try:
        return svc.write(account, action, target, revision, payload)
    except JournalFailure as failure:
        raise HTTPException(
            failure.status,
            "Reload to review changes, then try again."
            if failure.status == 409
            else "The change could not be saved. Review your input and try again.",
        ) from None
    except Exception:
        raise HTTPException(503, "Your change could not be confirmed. Try again.") from None


@router.get("/people", response_model=list[Person])
def people(account: Account, svc: Service) -> list[Person]:
    try:
        return svc.people(account)
    except Exception:
        raise HTTPException(503, "People could not be loaded. Try again.") from None


@router.post("/people", response_model=Person)
def create_person(value: PersonInput, account: Account, svc: Service) -> Any:
    return write(svc, account, "person_create", None, 0, value.model_dump(mode="json"))


@router.put("/people/{person}", response_model=Person)
def edit_person(person: UUID, value: PersonEdit, account: Account, svc: Service) -> Any:
    excluded = {"revision"} | ({"next_scheduled_on", "calendar_color"} - value.model_fields_set)
    return write(
        svc,
        account,
        "person_edit",
        person,
        value.revision,
        value.model_dump(mode="json", exclude=excluded),
    )


@router.delete("/people/{person}")
def delete_person(
    person: UUID, account: Account, svc: Service, revision: Annotated[int, Query(ge=1)]
) -> Any:
    return write(svc, account, "person_delete", person, revision, {})


@router.put("/people/{person}/nudge", response_model=Person)
def edit_nudge(person: UUID, value: NudgeEdit, account: Account, svc: Service) -> Any:
    return write(
        svc,
        account,
        "nudge",
        person,
        value.revision,
        value.model_dump(mode="json", exclude={"revision"}),
    )


@router.get("/people/{person}/meetups", response_model=list[Meetup])
def history(person: UUID, account: Account, svc: Service) -> list[Meetup]:
    try:
        return svc.history(account, person)
    except JournalFailure as failure:
        raise HTTPException(failure.status, "Person is unavailable.") from None
    except Exception:
        raise HTTPException(503, "History could not be loaded. Try again.") from None


@router.post("/people/{person}/meetups", response_model=Meetup)
def create_meetup(person: UUID, value: MeetupCreate, account: Account, svc: Service) -> Any:
    return write(svc, account, "meetup_create", person, 0, value.model_dump(mode="json"))


@router.put("/meetups/{meetup}", response_model=Meetup)
def edit_meetup(meetup: UUID, value: MeetupEdit, account: Account, svc: Service) -> Any:
    return write(
        svc,
        account,
        "meetup_edit",
        meetup,
        value.revision,
        value.model_dump(mode="json", exclude={"revision"}),
    )


@router.delete("/meetups/{meetup}")
def delete_meetup(
    meetup: UUID, account: Account, svc: Service, revision: Annotated[int, Query(ge=1)]
) -> Any:
    return write(svc, account, "meetup_delete", meetup, revision, {})


@router.post("/meetups/group", response_model=GroupMeetupResult)
def group_meetup(value: GroupMeetupCreate, account: Account, svc: Service) -> GroupMeetupResult:
    try:
        return svc.group_meetup(account, value)
    except JournalFailure as failure:
        raise HTTPException(failure.status, "The meetup could not be saved.") from None
    except Exception:
        raise HTTPException(503, "The meetup could not be confirmed. Try again.") from None


@router.get("/people/{person}/context", response_model=PersonContext)
def person_context(person: UUID, account: Account, svc: Service) -> PersonContext:
    try:
        return svc.context(account, person)
    except JournalFailure as failure:
        raise HTTPException(failure.status, "Person context is unavailable.") from None
    except Exception:
        raise HTTPException(503, "Person context could not be loaded.") from None


@router.put("/people/{person}/context", response_model=PersonContext)
def save_context(
    person: UUID, value: PersonContext, account: Account, svc: Service
) -> PersonContext:
    try:
        return svc.save_context(account, person, value)
    except JournalFailure as failure:
        raise HTTPException(failure.status, "Person context could not be saved.") from None
    except Exception:
        raise HTTPException(503, "Person context could not be confirmed. Try again.") from None
