from dotenv import load_dotenv
import os
import json

# Use override=True so backend/.env always wins over any parent-directory .env files
_env_path = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), ".env")
load_dotenv(_env_path, override=True)
GROQ_API_KEY = os.getenv("GROQ_API_KEY")


def parse_appointment_message(message: str, doctors: list) -> dict:
    """Extract appointment intent from a natural language WhatsApp message."""
    try:
        from groq import Groq

        client = Groq(api_key=GROQ_API_KEY)
        doctor_names = ", ".join([d.name for d in doctors])

        system_prompt = """You are an appointment booking assistant. Extract appointment details from the user's message.
You will be given a list of available doctors.
Return ONLY a valid JSON object with NO markdown, NO explanation, just raw JSON.

Format:
{
  "intent": "book" or "unknown",
  "doctor_name": "extracted doctor name or null",
  "time": "HH:MM in 24hr format or null",
  "date": "YYYY-MM-DD if an explicit date is mentioned, else null",
  "error": "reason if intent is unknown or details missing, else null"
}

Rules:
- Match doctor name partially and case-insensitively against the provided doctors list
- Convert times like "10am" -> "10:00", "2:30pm" -> "14:30", "noon" -> "12:00", "morning" -> "09:00", "afternoon" -> "14:00"
- Clinic hours are 9:00 AM to 4:00 PM only (hours 9 to 16). Do NOT map "morning" to times before 9:00 AM.
- If user requests a time outside clinic hours (e.g. "11pm", "6am"), still extract the time as-is — the backend will reject it with a proper message.
- If the message is not about booking an appointment, set intent to "unknown"
- If doctor is mentioned but not in the list, set error to "Doctor not found"
- If no time is mentioned, set error to "Please specify a time"
- If the user specifies an explicit date (e.g. "24th April", "tomorrow", "next Monday", "April 25"), extract it as YYYY-MM-DD in the "date" field. Do not default to today if a date is explicitly given.
- If no explicit date is mentioned, leave "date" as null.
"""

        user_message = f"Available doctors: {doctor_names}\nUser message: {message}"

        response = client.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_message},
            ],
            temperature=0.1,
            max_tokens=200,
        )

        raw = response.choices[0].message.content.strip()
        if raw.startswith("```"):
            raw = raw.split("```")[1]
            if raw.startswith("json"):
                raw = raw[4:]
        raw = raw.strip()

        return json.loads(raw)

    except json.JSONDecodeError:
        return {"intent": "unknown", "error": "Could not understand the message"}
    except Exception:
        return {"intent": "unknown", "error": "Could not understand the message"}


def check_is_confirmation(message: str) -> bool:
    """Check if a message is an affirmative confirmation (yes, sure, confirm, etc.)."""
    try:
        from groq import Groq

        client = Groq(api_key=GROQ_API_KEY)

        system_prompt = """Determine if the user's message is a simple yes/no confirmation agreeing with a previously suggested action.
A confirmation means the user AGREES to proceed (e.g. booking a previously suggested time slot).
Clear confirmations: yes, sure, confirm, book it, go ahead, ok, okay, yes please, that works, perfect, sounds good, do it, yep, yeah, alright.
NOT a confirmation: any message that contains a doctor name, a time, or introduces a new request (e.g. "Book with Dr. X at 10am", "I want to see Dr. Y", "Cancel my appointment").
If the message contains a doctor name or appointment time, it is NOT a confirmation — return false.
Return ONLY valid JSON with no markdown: {"is_confirmation": true} or {"is_confirmation": false}"""

        response = client.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": message},
            ],
            temperature=0.0,
            max_tokens=20,
        )

        raw = response.choices[0].message.content.strip()
        if raw.startswith("```"):
            raw = raw.split("```")[1]
            if raw.startswith("json"):
                raw = raw[4:]
        raw = raw.strip()

        result = json.loads(raw)
        return bool(result.get("is_confirmation", False))

    except Exception:
        # On failure, fall back to simple keyword check
        affirmatives = {"yes", "yeah", "yep", "sure", "ok", "okay", "confirm",
                        "book it", "go ahead", "that works", "perfect", "do it",
                        "yes please", "sounds good", "alright", "yup"}
        return message.strip().lower() in affirmatives


def generate_reply(outcome: str, details: dict) -> str:
    """Generate a natural WhatsApp-style reply based on booking outcome."""
    try:
        from groq import Groq

        client = Groq(api_key=GROQ_API_KEY)

        system_prompt = """You are a friendly WhatsApp appointment booking assistant for a medical clinic.
Generate a short, warm, helpful reply (2-3 sentences max) based on the booking outcome.
Use plain text only - no markdown, no bullet points, no asterisks.
Sound natural and helpful, like a real receptionist texting back."""

        user_message = f"Outcome: {outcome}\nDetails: {json.dumps(details)}\nGenerate a WhatsApp reply:"

        response = client.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_message},
            ],
            temperature=0.7,
            max_tokens=150,
        )

        return response.choices[0].message.content.strip()

    except Exception:
        return _fallback_reply(outcome, details)


def _fallback_reply(outcome: str, details: dict) -> str:
    """Hardcoded fallback replies when Groq API fails."""
    if outcome == "booked":
        return (
            f"Appointment confirmed with {details.get('doctor_name', 'your doctor')} "
            f"at {details.get('slot', 'your requested time')}. "
            f"Your booking ID is #{details.get('booking_id', 'N/A')}."
        )
    elif outcome == "conflict":
        return (
            f"Sorry, {details.get('doctor_name', 'that doctor')} is not available at that time. "
            f"Next available slot: {details.get('next_available', 'please try another time')}. "
            f"Would you like to book that slot instead?"
        )
    elif outcome == "doctor_not_found":
        return "Sorry, we couldn't find that doctor. Please check the name and try again."
    elif outcome == "parse_error":
        return "Sorry, I didn't understand that. Try: 'Book appointment with Dr. Name at 10am'"
    elif outcome == "past_slot":
        return "Sorry, that date and time has already passed. Please choose a future slot."
    elif outcome == "outside_hours":
        return "Sorry, our clinic is only open from 9:00 AM to 4:00 PM. Please choose a time within those hours."
    else:
        return "Sorry, something went wrong. Please try again."
