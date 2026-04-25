from sqlalchemy.orm import Session
from sqlalchemy import func
from datetime import datetime, timedelta
from models import Appointment, Doctor
from schemas import DoctorAppointmentCount, StatsResponse


def get_appointment_by_slot(db: Session, doctor_id: int, slot: datetime):
    """Match within the same hour (confirmed appointments only)."""
    slot_start = slot.replace(minute=0, second=0, microsecond=0)
    slot_end = slot_start + timedelta(hours=1)
    return (
        db.query(Appointment)
        .filter(
            Appointment.doctor_id == doctor_id,
            Appointment.slot >= slot_start,
            Appointment.slot < slot_end,
            Appointment.status == "confirmed",
        )
        .first()
    )


def create_appointment(
    db: Session, user_phone: str, doctor_id: int, doctor_name: str, slot: datetime
) -> Appointment:
    appointment = Appointment(
        user_phone=user_phone,
        doctor_id=doctor_id,
        doctor_name=doctor_name,
        slot=slot,
        status="confirmed",
    )
    db.add(appointment)
    db.commit()
    db.refresh(appointment)
    return appointment


def get_all_appointments(db: Session, doctor_id: int = None):
    query = db.query(Appointment)
    if doctor_id is not None:
        query = query.filter(Appointment.doctor_id == doctor_id)
    return query.order_by(Appointment.slot.desc()).all()


def get_appointments_by_doctor(db: Session, doctor_id: int):
    return (
        db.query(Appointment)
        .filter(Appointment.doctor_id == doctor_id)
        .order_by(Appointment.slot.desc())
        .all()
    )


def get_available_slots(db: Session, doctor_id: int, date: str):
    """Returns list of slots (9am-5pm hourly) with availability."""
    date_obj = datetime.strptime(date, "%Y-%m-%d").date()
    slots = []
    for hour in range(9, 17):
        slot_dt = datetime(date_obj.year, date_obj.month, date_obj.day, hour, 0, 0)
        existing = get_appointment_by_slot(db, doctor_id, slot_dt)
        slots.append({"slot": slot_dt, "available": existing is None})
    return slots


def get_doctor_by_name(db: Session, name: str):
    """Partial, case-insensitive match."""
    if not name:
        return None
    name_lower = name.lower()
    doctors = db.query(Doctor).all()
    for doctor in doctors:
        if name_lower in doctor.name.lower():
            return doctor
    return None


def get_all_doctors(db: Session):
    return db.query(Doctor).all()


def get_next_available_slot(db: Session, doctor_id: int, from_slot: datetime):
    """Scans forward hour by hour for next free slot (max 8 hours, same day)."""
    current = from_slot.replace(minute=0, second=0, microsecond=0) + timedelta(hours=1)
    end_of_day = current.replace(hour=17, minute=0, second=0, microsecond=0)

    for _ in range(8):
        if current >= end_of_day or current.hour >= 17:
            break
        if current.hour < 9:
            current = current.replace(hour=9)
        existing = get_appointment_by_slot(db, doctor_id, current)
        if existing is None:
            return current
        current += timedelta(hours=1)
    return None


def cancel_appointment(db: Session, appointment_id: int):
    appointment = db.query(Appointment).filter(Appointment.id == appointment_id).first()
    if not appointment:
        return None
    appointment.status = "cancelled"
    db.commit()
    db.refresh(appointment)
    return appointment


def get_stats(db: Session) -> StatsResponse:
    total = db.query(Appointment).count()
    confirmed = db.query(Appointment).filter(Appointment.status == "confirmed").count()
    cancelled = db.query(Appointment).filter(Appointment.status == "cancelled").count()

    per_doctor_raw = (
        db.query(Appointment.doctor_name, func.count(Appointment.id).label("count"))
        .group_by(Appointment.doctor_name)
        .all()
    )
    per_doctor = [
        DoctorAppointmentCount(doctor_name=row[0], count=row[1])
        for row in per_doctor_raw
    ]

    return StatsResponse(
        total=total,
        confirmed=confirmed,
        cancelled=cancelled,
        per_doctor=per_doctor,
    )
