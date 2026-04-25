from sqlalchemy import Column, Integer, String, DateTime, Text
from sqlalchemy.sql import func
from database import Base


class Doctor(Base):
    __tablename__ = "doctors"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    name = Column(String, nullable=False)
    specialization = Column(String, nullable=False)


class Appointment(Base):
    __tablename__ = "whatsapp_appointments"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    user_phone = Column(String, nullable=False)
    doctor_id = Column(Integer, nullable=False)
    doctor_name = Column(String, nullable=False)
    slot = Column(DateTime, nullable=False)
    status = Column(String, default="confirmed")
    created_at = Column(DateTime, default=func.now())
