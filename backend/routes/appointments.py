from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from datetime import datetime
from typing import List, Optional

from database import get_db
import models
from schemas import (
    AppointmentCreate,
    AppointmentResponse,
    AvailabilityResponse,
    AvailableSlot,
    ConflictError,
    DoctorSchema,
    StatsResponse,
)
import crud
from utils.parser import is_within_clinic_hours

router = APIRouter()


@router.post("/appointments/", response_model=AppointmentResponse, status_code=201)
def book_appointment(appointment: AppointmentCreate, db: Session = Depends(get_db)):
    # Validate slot is not in the past
    if appointment.slot < datetime.now():
        raise HTTPException(
            status_code=400,
            detail="Cannot book appointments in the past. Please choose a future date and time.",
        )

    # Validate clinic hours (9:00 AM – 4:00 PM)
    if not is_within_clinic_hours(appointment.slot):
        raise HTTPException(
            status_code=400,
            detail="Appointments can only be booked between 9:00 AM and 4:00 PM.",
        )

    # Fetch doctor
    doctor = db.query(models.Doctor).filter(
        models.Doctor.id == appointment.doctor_id
    ).first()
    if not doctor:
        raise HTTPException(status_code=404, detail="Doctor not found.")

    # Check conflict
    existing = crud.get_appointment_by_slot(db, appointment.doctor_id, appointment.slot)
    if existing:
        next_available = crud.get_next_available_slot(db, appointment.doctor_id, appointment.slot)
        raise HTTPException(
            status_code=409,
            detail={
                "detail": "This slot is already booked.",
                "next_available": next_available.isoformat() if next_available else None,
            },
        )

    new_appointment = crud.create_appointment(
        db,
        user_phone=appointment.user_phone,
        doctor_id=appointment.doctor_id,
        doctor_name=doctor.name,
        slot=appointment.slot,
    )
    return new_appointment


@router.get("/appointments/", response_model=List[AppointmentResponse])
def get_appointments(
    doctor_id: Optional[int] = Query(None),
    db: Session = Depends(get_db),
):
    return crud.get_all_appointments(db, doctor_id=doctor_id)


@router.get("/appointments/available", response_model=AvailabilityResponse)
def get_available_slots(
    doctor_id: int = Query(...),
    date: str = Query(...),
    db: Session = Depends(get_db),
):
    doctor = db.query(models.Doctor).filter(models.Doctor.id == doctor_id).first()
    if not doctor:
        raise HTTPException(status_code=404, detail="Doctor not found.")

    try:
        raw_slots = crud.get_available_slots(db, doctor_id, date)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid date format. Use YYYY-MM-DD.")

    slots = [AvailableSlot(slot=s["slot"], available=s["available"]) for s in raw_slots]
    return AvailabilityResponse(
        doctor_id=doctor_id,
        doctor_name=doctor.name,
        date=date,
        slots=slots,
    )


@router.delete("/appointments/{appointment_id}", response_model=AppointmentResponse)
def cancel_appointment(appointment_id: int, db: Session = Depends(get_db)):
    appointment = crud.cancel_appointment(db, appointment_id)
    if not appointment:
        raise HTTPException(status_code=404, detail="Appointment not found.")
    return appointment


@router.get("/doctors/", response_model=List[DoctorSchema])
def get_doctors(db: Session = Depends(get_db)):
    return crud.get_all_doctors(db)


@router.get("/appointments/stats", response_model=StatsResponse)
def get_stats(db: Session = Depends(get_db)):
    return crud.get_stats(db)
