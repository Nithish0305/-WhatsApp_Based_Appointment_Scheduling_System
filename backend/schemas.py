from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime


class AppointmentCreate(BaseModel):
    user_phone: str
    doctor_id: int
    slot: datetime


class AppointmentResponse(BaseModel):
    id: int
    user_phone: str
    doctor_id: int
    doctor_name: str
    slot: datetime
    status: str
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class WhatsAppMessage(BaseModel):
    from_number: str = Field(..., alias="from")
    message: str

    class Config:
        populate_by_name = True


class WhatsAppResponse(BaseModel):
    success: bool
    reply: str
    appointment: Optional[AppointmentResponse] = None


class AvailableSlot(BaseModel):
    slot: datetime
    available: bool


class AvailabilityResponse(BaseModel):
    doctor_id: int
    doctor_name: str
    date: str
    slots: List[AvailableSlot]


class ConflictError(BaseModel):
    detail: str
    next_available: Optional[datetime] = None


class DoctorSchema(BaseModel):
    id: int
    name: str
    specialization: str

    class Config:
        from_attributes = True


class DoctorAppointmentCount(BaseModel):
    doctor_name: str
    count: int


class StatsResponse(BaseModel):
    total: int
    confirmed: int
    cancelled: int
    per_doctor: List[DoctorAppointmentCount]
