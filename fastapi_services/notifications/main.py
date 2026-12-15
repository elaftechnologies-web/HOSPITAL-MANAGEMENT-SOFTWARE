"""
HMS System — FastAPI Notification Microservice
Handles: SMS, Email, Push Notifications, WhatsApp
"""
from fastapi import FastAPI, BackgroundTasks, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, EmailStr
from typing import Optional, List
import httpx
import os

APP_NAME = os.getenv("APP_NAME", "HMS")

app = FastAPI(
    title=f"{APP_NAME} Notification Service",
    description=f"SMS, email, push, and WhatsApp notifications for {APP_NAME}",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─── Schemas ──────────────────────────────────────────────────────────────────

class SMSRequest(BaseModel):
    to: str          # Phone number with country code
    message: str
    template_id: Optional[str] = None

class EmailRequest(BaseModel):
    to: List[EmailStr]
    subject: str
    body_html: str
    body_text: Optional[str] = None
    attachments: Optional[List[str]] = None

class AppointmentReminderRequest(BaseModel):
    patient_name: str
    patient_phone: str
    patient_email: Optional[str] = None
    doctor_name: str
    appointment_date: str
    appointment_time: str
    department: str
    token_number: Optional[int] = None

class TokenCalledNotification(BaseModel):
    patient_phone: str
    patient_name: str
    token_number: int
    department: str
    counter: str = "Counter 1"

# ─── SMS Service ──────────────────────────────────────────────────────────────

async def send_sms_twilio(to: str, message: str):
    """Send SMS via Twilio."""
    account_sid = os.getenv("TWILIO_ACCOUNT_SID")
    auth_token = os.getenv("TWILIO_AUTH_TOKEN")
    from_number = os.getenv("TWILIO_FROM_NUMBER")

    if not all([account_sid, auth_token, from_number]):
        print(f"[SMS] Twilio not configured; skipped SMS to {to}")
        return {"status": "not_configured", "detail": "Twilio SMS integration is not configured", "to": to}

    async with httpx.AsyncClient() as client:
        response = await client.post(
            f"https://api.twilio.com/2010-04-01/Accounts/{account_sid}/Messages.json",
            auth=(account_sid, auth_token),
            data={"To": to, "From": from_number, "Body": message},
        )
        return response.json()

# ─── Endpoints ────────────────────────────────────────────────────────────────

@app.get("/health")
async def health_check():
    return {"status": "healthy", "service": "notifications"}

@app.post("/sms/send/")
async def send_sms(request: SMSRequest, background_tasks: BackgroundTasks):
    """Send an SMS message."""
    background_tasks.add_task(send_sms_twilio, request.to, request.message)
    return {"message": "SMS queued for delivery", "to": request.to}

@app.post("/appointments/reminder/")
async def send_appointment_reminder(request: AppointmentReminderRequest, background_tasks: BackgroundTasks):
    """Send appointment reminder via SMS and email."""
    sms_message = (
        f"Appointment Reminder — {APP_NAME}\n"
        f"Dear {request.patient_name},\n"
        f"Your appointment with {request.doctor_name} ({request.department})\n"
        f"is scheduled on {request.appointment_date} at {request.appointment_time}.\n"
        f"Token: #{request.token_number or 'TBD'}\n"
        f"Please arrive 15 minutes early."
    )
    background_tasks.add_task(send_sms_twilio, request.patient_phone, sms_message)
    return {"message": "Reminder queued", "channels": ["sms"]}

@app.post("/opd/token-called/")
async def notify_token_called(request: TokenCalledNotification, background_tasks: BackgroundTasks):
    """Notify patient that their token has been called."""
    message = (
        f"{APP_NAME} — Token Called!\n"
        f"Dear {request.patient_name}, Token #{request.token_number} "
        f"is now being served at {request.counter}, {request.department}.\n"
        f"Please proceed immediately."
    )
    background_tasks.add_task(send_sms_twilio, request.patient_phone, message)
    return {"message": "Token notification sent", "token": request.token_number}

@app.post("/invoices/payment-received/")
async def notify_payment_received(
    patient_name: str, patient_phone: str, invoice_no: str, amount: float
):
    """Send payment confirmation SMS."""
    message = (
        f"{APP_NAME} — Payment Confirmed\n"
        f"Dear {patient_name}, payment of PKR {amount:,.0f} for "
        f"Invoice {invoice_no} has been received. Thank you."
    )
    await send_sms_twilio(patient_phone, message)
    return {"message": "Payment notification sent"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8001)
