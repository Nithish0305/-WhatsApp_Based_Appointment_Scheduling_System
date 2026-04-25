from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from datetime import datetime

from database import get_db
from schemas import WhatsAppMessage, WhatsAppResponse
import crud
from utils.llm import parse_appointment_message, generate_reply, check_is_confirmation
from utils.parser import build_slot_datetime, is_within_clinic_hours

router = APIRouter()

# In-memory conversation context store.
# Key: user phone number
# Value: { "pending_doctor_id": int, "pending_doctor_name": str, "pending_slot": datetime }
conversation_context: dict = {}


@router.post("/whatsapp/", response_model=WhatsAppResponse)
def handle_whatsapp(message: WhatsAppMessage, db: Session = Depends(get_db)):
    phone = message.from_number

    # ── Step 1: Check for pending conversation context (follow-up confirmation) ──
    if phone in conversation_context:
        ctx = conversation_context[phone]
        is_confirm = check_is_confirmation(message.message)

        if is_confirm:
            # User confirmed the suggested slot — book it
            del conversation_context[phone]
            pending_slot = ctx["pending_slot"]

            # Re-verify the slot is still free (race condition guard)
            existing = crud.get_appointment_by_slot(db, ctx["pending_doctor_id"], pending_slot)
            if existing:
                next_available = crud.get_next_available_slot(db, ctx["pending_doctor_id"], pending_slot)
                next_str = next_available.strftime("%b %d, %Y at %I:%M %p") if next_available else "No slots available today"
                if next_available:
                    conversation_context[phone] = {
                        "pending_doctor_id": ctx["pending_doctor_id"],
                        "pending_doctor_name": ctx["pending_doctor_name"],
                        "pending_slot": next_available,
                    }
                reply = generate_reply(
                    "conflict",
                    {
                        "doctor_name": ctx["pending_doctor_name"],
                        "requested_slot": pending_slot.strftime("%b %d, %Y at %I:%M %p"),
                        "next_available": next_str,
                    },
                )
                return WhatsAppResponse(success=False, reply=reply)

            appointment = crud.create_appointment(
                db,
                user_phone=phone,
                doctor_id=ctx["pending_doctor_id"],
                doctor_name=ctx["pending_doctor_name"],
                slot=pending_slot,
            )
            slot_formatted = pending_slot.strftime("%b %d, %Y at %I:%M %p")
            reply = generate_reply(
                "booked",
                {
                    "doctor_name": ctx["pending_doctor_name"],
                    "slot": slot_formatted,
                    "booking_id": appointment.id,
                },
            )
            return WhatsAppResponse(success=True, reply=reply, appointment=appointment)
        else:
            # Not a confirmation — user changed their mind; proceed with fresh parse
            del conversation_context[phone]

    # ── Step 2: Fetch all doctors ──
    doctors = crud.get_all_doctors(db)

    # ── Step 3: Parse the message with the LLM ──
    parsed = parse_appointment_message(message.message, doctors)

    intent = parsed.get("intent", "unknown")
    error = parsed.get("error")

    # ── Step 4: Handle unknown intent or parse errors ──
    if intent == "unknown" or (
        error
        and error not in ("Doctor not found", "Please specify a time")
        and parsed.get("doctor_name") is None
    ):
        reply = generate_reply("parse_error", {"error": error or "Could not understand the message"})
        return WhatsAppResponse(success=False, reply=reply)

    # ── Step 5: Match doctor ──
    doctor_name_parsed = parsed.get("doctor_name")
    doctor = crud.get_doctor_by_name(db, doctor_name_parsed) if doctor_name_parsed else None

    if not doctor:
        reply = generate_reply("doctor_not_found", {"message": "Doctor not found"})
        return WhatsAppResponse(success=False, reply=reply)

    # ── Step 6: Build slot datetime ──
    time_str = parsed.get("time")
    if not time_str:
        reply = generate_reply("parse_error", {"error": "Please specify a time"})
        return WhatsAppResponse(success=False, reply=reply)

    # Use explicit date from LLM if provided (e.g. user said "24th April")
    explicit_date = None
    date_str = parsed.get("date")
    if date_str:
        try:
            explicit_date = datetime.strptime(date_str, "%Y-%m-%d").date()
        except ValueError:
            explicit_date = None

    try:
        slot = build_slot_datetime(time_str, explicit_date=explicit_date)
    except (ValueError, IndexError):
        reply = generate_reply("parse_error", {"error": "Could not parse the time"})
        return WhatsAppResponse(success=False, reply=reply)

    # ── Step 7: Validate clinic hours (9 AM – 4 PM) ──
    if not is_within_clinic_hours(slot):
        reply = generate_reply(
            "outside_hours",
            {
                "requested_time": slot.strftime("%I:%M %p"),
                "clinic_start": "9:00 AM",
                "clinic_end": "4:00 PM",
            },
        )
        return WhatsAppResponse(success=False, reply=reply)

    # ── Step 8: Validate slot is not in the past ──
    if slot < datetime.now():
        reply = generate_reply(
            "past_slot",
            {"slot": slot.strftime("%B %d, %Y at %I:%M %p")},
        )
        return WhatsAppResponse(success=False, reply=reply)

    # ── Step 9: Check for conflict ──
    existing = crud.get_appointment_by_slot(db, doctor.id, slot)
    if existing:
        next_available = crud.get_next_available_slot(db, doctor.id, slot)
        next_str = next_available.strftime("%b %d, %Y at %I:%M %p") if next_available else "No slots available today"

        # Store pending context so user can confirm with "Yes"
        if next_available:
            conversation_context[phone] = {
                "pending_doctor_id": doctor.id,
                "pending_doctor_name": doctor.name,
                "pending_slot": next_available,
            }

        reply = generate_reply(
            "conflict",
            {
                "doctor_name": doctor.name,
                "requested_slot": slot.strftime("%b %d, %Y at %I:%M %p"),
                "next_available": next_str,
            },
        )
        return WhatsAppResponse(success=False, reply=reply)

    # Clear any stale context for this phone on a fresh successful booking
    conversation_context.pop(phone, None)

    # ── Step 10: Book appointment ──
    appointment = crud.create_appointment(
        db,
        user_phone=phone,
        doctor_id=doctor.id,
        doctor_name=doctor.name,
        slot=slot,
    )

    slot_formatted = slot.strftime("%b %d, %Y at %I:%M %p")
    reply = generate_reply(
        "booked",
        {
            "doctor_name": doctor.name,
            "slot": slot_formatted,
            "booking_id": appointment.id,
        },
    )

    return WhatsAppResponse(success=True, reply=reply, appointment=appointment)
