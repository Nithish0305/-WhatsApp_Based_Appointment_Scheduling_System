from dotenv import load_dotenv
import os

# Use override=True so our backend/.env always wins over any parent-directory .env files
_env_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), ".env")
load_dotenv(_env_path, override=True)

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from database import engine, SessionLocal
import models
from routes.appointments import router as appointments_router
from routes.whatsapp import router as whatsapp_router

models.Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="WhatsApp Appointment Scheduler",
    version="1.0.0",
    description="Intern Challenge — WhatsApp-based appointment booking system",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(appointments_router)
app.include_router(whatsapp_router)


@app.get("/health")
def health_check():
    return {"status": "healthy", "version": "1.0.0"}


SEED_DOCTORS = [
    {"name": "Dr. Arjun Mehta", "specialization": "General Physician"},
    {"name": "Dr. Priya Sharma", "specialization": "Cardiologist"},
    {"name": "Dr. Ravi Kumar", "specialization": "Dermatologist"},
    {"name": "Dr. Neha Patel", "specialization": "Neurologist"},
    {"name": "Dr. Anil Verma", "specialization": "Orthopedic"},
]


@app.on_event("startup")
def seed_database():
    db = SessionLocal()
    try:
        count = db.query(models.Doctor).count()
        if count == 0:
            for doc in SEED_DOCTORS:
                db.add(models.Doctor(name=doc["name"], specialization=doc["specialization"]))
            db.commit()
    finally:
        db.close()


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
