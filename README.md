# WhatsApp Appointment Scheduler

A full-stack appointment booking system where users send natural-language WhatsApp-style messages that are parsed by an LLM (Groq) to automatically book doctor appointments. The system handles slot conflicts, suggests alternatives, and manages multi-turn conversations.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Backend | FastAPI (Python) |
| Database | SQLite + SQLAlchemy ORM |
| Migrations | Alembic |
| LLM | Groq (llama-3.3-70b-versatile) |
| Frontend | ReactJS (Vite) |
| Charts | Recharts |
| HTTP Client | Axios |
| Backend Tests | pytest |

---

## Prerequisites — Install These First

Before anything else, make sure the following are installed on your machine:

| Tool | Version | Download |
|---|---|---|
| Python | 3.9 or higher | https://www.python.org/downloads/ |
| Node.js | 18 or higher | https://nodejs.org/ |
| Git | Any recent version | https://git-scm.com/ |

You also need a free **Groq API Key**:
1. Go to https://console.groq.com
2. Sign up / Log in
3. Click **API Keys** → **Create API Key**
4. Copy the key (starts with `gsk_...`) — you'll need it in Step 3 below

---

## Getting Started (Step-by-Step)

### Step 1 — Clone the Repository

Open a terminal (Command Prompt or PowerShell on Windows) and run:

```bash
git clone https://github.com/Nithish0305/-WhatsApp_Based_Appointment_Scheduling_System.git
cd -WhatsApp_Based_Appointment_Scheduling_System
```

### Step 2 — Create the Environment File

The app needs a `.env` file with your Groq API key. A template is provided:

**Windows (Command Prompt):**
```bat
copy backend\.env.example backend\.env
```

**Mac / Linux:**
```bash
cp backend/.env.example backend/.env
```

### Step 3 — Add Your Groq API Key

Open the file `backend/.env` in any text editor (Notepad, VS Code, etc.) and replace the placeholder:

```
GROQ_API_KEY=your_groq_api_key_here
```

Replace `your_groq_api_key_here` with the actual key you copied from https://console.groq.com.

It should look like:
```
GROQ_API_KEY=gsk_xxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

Save and close the file.

### Step 4 — Run Setup (Windows only)

Double-click `setupdev.bat` or run it from the terminal:

```bat
setupdev.bat
```

This will automatically:
- Create a Python virtual environment (`backend/env/`)
- Install all Python dependencies
- Run database migrations (creates `appointments.db`)
- Install all frontend npm packages

> **Mac/Linux users:** See the [Manual Setup](#manual-setup-maclinux) section below.

### Step 5 — Start the Application

Double-click `runapplication.bat` or run it from the terminal:

```bat
runapplication.bat
```

This opens two terminal windows — one for the backend and one for the frontend.

### Step 6 — Open the App

Once both terminals show they are running, open your browser:

| What | URL |
|---|---|
| **App (Frontend)** | http://localhost:3000 |
| Backend API | http://localhost:8000 |
| API Docs (Swagger) | http://localhost:8000/docs |
| Health Check | http://localhost:8000/health |

---

## Manual Setup (Mac/Linux)

If you are on Mac or Linux (or prefer manual setup on Windows):

### Backend

```bash
cd backend
python -m venv env
source env/bin/activate        # Mac/Linux
# env\Scripts\activate         # Windows alternative
pip install -r requirements.txt
alembic upgrade head
uvicorn main:app --reload --port 8000
```

### Frontend

Open a **second terminal** and run:

```bash
cd frontend
npm install
npm run dev
```

Then open http://localhost:3000 in your browser.

---

## How to Use the App

1. Open http://localhost:3000
2. Go to the **Simulator** tab
3. Type a message like: `Book appointment with Dr. Arjun at 10am`
4. The AI will parse your message, check availability, and reply
5. If there's a conflict, it suggests the next available slot — type `Yes` to confirm
6. Use the **Appointments** tab to view and cancel bookings
7. Use the **Availability** tab to check free slots for any doctor on any date
8. Use the **Stats** tab to see booking charts and totals

**Available Doctors:**
- Dr. Arjun Mehta — General Physician
- Dr. Priya Sharma — Cardiologist
- Dr. Ravi Kumar — Dermatologist
- Dr. Neha Patel — Neurologist
- Dr. Anil Verma — Orthopedic

**Clinic hours:** 9:00 AM – 4:00 PM only

---

## Running Unit Tests

The backend has 10 unit tests. Groq API calls are mocked so no real API key is needed.

```bash
cd backend

# Activate virtual environment
env\Scripts\activate          # Windows
source env/bin/activate       # Mac/Linux

pytest tests/ -v
```

Expected output: `10 passed`

---

## Generating the Python SDK

With the backend running, you can generate a full Python SDK from the OpenAPI spec:

```bash
npm install -g @openapitools/openapi-generator-cli
openapi-generator-cli generate -i http://localhost:8000/openapi.json -g python -o wa_sdk
```

The `wa_sdk/example_usage.py` file shows the intended usage pattern. After generation, the full SDK will include `wa_sdk/api/`, `wa_sdk/models/`, etc.

---

## API Endpoints

| Method | Path | Description |
|---|---|---|
| GET | /health | Health check |
| GET | /doctors/ | List all doctors |
| POST | /appointments/ | Book an appointment |
| GET | /appointments/ | List all appointments (optional `doctor_id` filter) |
| GET | /appointments/available | Check availability for a doctor on a date |
| DELETE | /appointments/{id} | Cancel an appointment |
| GET | /appointments/stats | Get booking statistics |
| POST | /whatsapp/ | WhatsApp webhook — LLM-powered booking |

Full interactive API docs: http://localhost:8000/docs

---

## Features

- **LLM-powered message parsing** — Groq LLM extracts doctor name, time, date, and intent from free-text messages
- **LLM-generated replies** — Natural, receptionist-style WhatsApp replies
- **Multi-turn conversation** — Conflict → suggest next slot → user says "Yes" → auto-books
- **Slot conflict detection** — Detects double-bookings and suggests the next free slot
- **Clinic hours enforcement** — Rejects bookings outside 9:00 AM – 4:00 PM
- **Real-time dashboard** — Appointments list polls every 10s, stats every 15s
- **Availability checker** — Visual 8-slot grid with inline booking
- **WhatsApp simulator** — Full chat UI with quick-action buttons
- **Stats dashboard** — Bar and pie charts via Recharts
- **10 pytest backend tests** — All Groq API calls mocked for CI-safe testing
- **Python SDK** — Auto-generated via OpenAPI Generator CLI

---

## Project Structure

```
whatsapp-appointment-scheduler/
├── backend/
│   ├── main.py              # FastAPI app + startup seeding
│   ├── models.py            # SQLAlchemy ORM models
│   ├── schemas.py           # Pydantic schemas
│   ├── database.py          # DB engine + session + get_db
│   ├── crud.py              # Database operations
│   ├── requirements.txt     # Python dependencies
│   ├── alembic.ini          # Alembic config
│   ├── seed_data.sql        # Sample data for manual seeding
│   ├── .env.example         # ← Copy this to .env and add your key
│   ├── routes/
│   │   ├── appointments.py  # REST endpoints
│   │   └── whatsapp.py      # WhatsApp webhook + conversation context
│   ├── utils/
│   │   ├── llm.py           # Groq integration
│   │   └── parser.py        # Time/date parsing utilities
│   ├── alembic/             # Migration files
│   └── tests/
│       └── test_appointments.py  # 10 unit tests (Groq mocked)
├── frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── components/
│   │   │   ├── WhatsAppSimulator.jsx
│   │   │   ├── AppointmentList.jsx
│   │   │   ├── AvailabilityChecker.jsx
│   │   │   └── StatsChart.jsx
│   │   └── api/axios.js
│   └── package.json
├── wa_sdk/
│   └── example_usage.py     # SDK usage examples
├── setupdev.bat             # One-click Windows setup
├── runapplication.bat       # One-click Windows start
├── README.md
└── .gitignore
```

---

## Troubleshooting

**"Sorry, I didn't understand that" from the chatbot**
→ Your `GROQ_API_KEY` in `backend/.env` is missing or invalid. Double-check Step 3.

**Backend fails to start**
→ Make sure you ran `setupdev.bat` (or manually ran `alembic upgrade head`) first.

**Frontend shows "Network Error" or no data**
→ The backend must be running before you open the frontend. Run `runapplication.bat` which starts both.

**Port 3000 or 8000 already in use**
→ Close any other apps using those ports, or restart your computer and try again.
