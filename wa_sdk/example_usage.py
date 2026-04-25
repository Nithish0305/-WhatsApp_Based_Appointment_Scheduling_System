"""
Example usage of the generated OpenAPI Python SDK.

To generate the full SDK, run:
    openapi-generator-cli generate -i http://localhost:8000/openapi.json -g python -o wa_sdk

This file demonstrates the intended usage pattern once generated.
"""

# Once generated, use like this:
# from wa_sdk.api.appointments_api import AppointmentsApi
# from wa_sdk import ApiClient, Configuration

# For now, demonstrate with direct HTTP requests using the same pattern:
import urllib.request
import json


BASE_URL = "http://localhost:8000"


def list_appointments():
    url = f"{BASE_URL}/appointments/"
    req = urllib.request.Request(url)
    with urllib.request.urlopen(req) as response:
        return json.loads(response.read().decode())


def list_doctors():
    url = f"{BASE_URL}/doctors/"
    req = urllib.request.Request(url)
    with urllib.request.urlopen(req) as response:
        return json.loads(response.read().decode())


def get_stats():
    url = f"{BASE_URL}/appointments/stats"
    req = urllib.request.Request(url)
    with urllib.request.urlopen(req) as response:
        return json.loads(response.read().decode())


if __name__ == "__main__":
    print("=== WhatsApp Appointment Scheduler SDK Example ===\n")

    print("Doctors:")
    doctors = list_doctors()
    for doc in doctors:
        print(f"  [{doc['id']}] {doc['name']} — {doc['specialization']}")

    print("\nAppointments:")
    appointments = list_appointments()
    if appointments:
        for appt in appointments[:5]:
            print(f"  #{appt['id']} | {appt['doctor_name']} | {appt['slot']} | {appt['status']}")
    else:
        print("  No appointments found.")

    print("\nStats:")
    stats = get_stats()
    print(f"  Total: {stats['total']} | Confirmed: {stats['confirmed']} | Cancelled: {stats['cancelled']}")
    print("\nPer Doctor:")
    for d in stats['per_doctor']:
        print(f"  {d['doctor_name']}: {d['count']} appointments")
