import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool
from datetime import datetime, timedelta
from unittest.mock import patch

import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from database import Base, get_db
from main import app
import models
from routes.whatsapp import conversation_context

SQLALCHEMY_TEST_URL = "sqlite:///:memory:"

engine = create_engine(
    SQLALCHEMY_TEST_URL,
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def override_get_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()


app.dependency_overrides[get_db] = override_get_db


@pytest.fixture(autouse=True)
def setup_db():
    Base.metadata.create_all(bind=engine)
    db = TestingSessionLocal()
    if db.query(models.Doctor).count() == 0:
        db.add_all([
            models.Doctor(name="Dr. Arjun Mehta", specialization="General Physician"),
            models.Doctor(name="Dr. Priya Sharma", specialization="Cardiologist"),
            models.Doctor(name="Dr. Ravi Kumar", specialization="Dermatologist"),
            models.Doctor(name="Dr. Neha Patel", specialization="Neurologist"),
            models.Doctor(name="Dr. Anil Verma", specialization="Orthopedic"),
        ])
        db.commit()
    db.close()
    yield
    Base.metadata.drop_all(bind=engine)
    # Clear conversation context so no state leaks between tests
    conversation_context.clear()


client = TestClient(app)


def future_slot(slot_id=0):
    """
    Return a unique future datetime guaranteed to be within clinic hours (9 AM – 4 PM).
    slot_id 0 → tomorrow 09:00, 1 → tomorrow 10:00, … 7 → tomorrow 16:00
    slot_id 8+ → day-after-tomorrow cycling through the same hours.
    """
    days_ahead = 1 + (slot_id // 8)
    hour = 9 + (slot_id % 8)            # hours 9–16 (all within CLINIC_START..CLINIC_END-1)
    target = datetime.now().date() + timedelta(days=days_ahead)
    return datetime(target.year, target.month, target.day, hour, 0, 0)


# ─────────────────────────── Tests ────────────────────────────────────────────

def test_book_free_slot():
    slot = future_slot(0)
    response = client.post(
        "/appointments/",
        json={"user_phone": "+919999999999", "doctor_id": 1, "slot": slot.isoformat()},
    )
    assert response.status_code == 201
    data = response.json()
    assert data["status"] == "confirmed"
    assert data["doctor_id"] == 1


def test_book_taken_slot():
    slot = future_slot(1)
    client.post(
        "/appointments/",
        json={"user_phone": "+919999999999", "doctor_id": 1, "slot": slot.isoformat()},
    )
    response = client.post(
        "/appointments/",
        json={"user_phone": "+918888888888", "doctor_id": 1, "slot": slot.isoformat()},
    )
    assert response.status_code == 409
    assert "next_available" in response.json()["detail"]


def test_book_past_slot():
    past_slot = datetime.now() - timedelta(hours=2)
    response = client.post(
        "/appointments/",
        json={"user_phone": "+919999999999", "doctor_id": 1, "slot": past_slot.isoformat()},
    )
    assert response.status_code == 400


@patch("routes.whatsapp.parse_appointment_message")
@patch("routes.whatsapp.generate_reply")
def test_whatsapp_book_valid(mock_generate, mock_parse):
    slot = future_slot(2)
    mock_parse.return_value = {
        "intent": "book",
        "doctor_name": "Dr. Arjun Mehta",
        "time": slot.strftime("%H:%M"),
        "date": slot.strftime("%Y-%m-%d"),   # explicit date so handler uses exact slot
        "error": None,
    }
    mock_generate.return_value = (
        f"Appointment confirmed with Dr. Arjun Mehta at "
        f"{slot.strftime('%b %d, %Y at %I:%M %p')}. Your booking ID is #1."
    )

    response = client.post(
        "/whatsapp/",
        json={"from": "+919999999999", "message": "Book appointment with Dr. Arjun at 10am"},
    )
    assert response.status_code == 200
    assert "success" in response.json()


@patch("routes.whatsapp.parse_appointment_message")
@patch("routes.whatsapp.generate_reply")
def test_whatsapp_conflict_has_next_available(mock_generate, mock_parse):
    slot = future_slot(3)
    # Pre-book the slot directly
    client.post(
        "/appointments/",
        json={"user_phone": "+910000000000", "doctor_id": 1, "slot": slot.isoformat()},
    )

    # Mock parser returns the exact same date+time so handler finds a conflict
    mock_parse.return_value = {
        "intent": "book",
        "doctor_name": "Dr. Arjun Mehta",
        "time": slot.strftime("%H:%M"),
        "date": slot.strftime("%Y-%m-%d"),
        "error": None,
    }
    mock_generate.return_value = (
        "Sorry, Dr. Arjun Mehta is not available at that time. "
        "Next available slot: soon. Would you like to book that instead?"
    )

    response = client.post(
        "/whatsapp/",
        json={"from": "+919999999999", "message": "Book with Dr. Arjun at that time"},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is False
    assert len(data["reply"]) > 0


@patch("routes.whatsapp.parse_appointment_message")
@patch("routes.whatsapp.generate_reply")
def test_whatsapp_unknown_doctor(mock_generate, mock_parse):
    mock_parse.return_value = {
        "intent": "book",
        "doctor_name": "Dr. Xyz Unknown",
        "time": "10:00",
        "date": None,
        "error": "Doctor not found",
    }
    mock_generate.return_value = "Sorry, we couldn't find that doctor."

    response = client.post(
        "/whatsapp/",
        json={"from": "+919999999999", "message": "Book with Dr. Xyz at 10am"},
    )
    assert response.status_code == 200
    assert response.json()["success"] is False


def test_get_available_slots():
    tomorrow = (datetime.now() + timedelta(days=1)).strftime("%Y-%m-%d")
    response = client.get(f"/appointments/available?doctor_id=1&date={tomorrow}")
    assert response.status_code == 200
    data = response.json()
    assert "slots" in data
    assert len(data["slots"]) == 8


def test_get_doctors():
    response = client.get("/doctors/")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) >= 1


def test_cancel_appointment():
    slot = future_slot(4)
    create_response = client.post(
        "/appointments/",
        json={"user_phone": "+919999999999", "doctor_id": 2, "slot": slot.isoformat()},
    )
    assert create_response.status_code == 201
    appointment_id = create_response.json()["id"]

    cancel_response = client.delete(f"/appointments/{appointment_id}")
    assert cancel_response.status_code == 200
    assert cancel_response.json()["status"] == "cancelled"


def test_get_stats():
    response = client.get("/appointments/stats")
    assert response.status_code == 200
    data = response.json()
    assert "total" in data
    assert "confirmed" in data
    assert "cancelled" in data
    assert "per_doctor" in data
