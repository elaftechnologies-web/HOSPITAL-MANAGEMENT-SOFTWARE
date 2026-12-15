"""
End-to-End Verification Test for OT Consumables Auto-Deduction, StockMovement, Billing, & Low-Stock Alerts.
"""
import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings.development')
django.setup()

from datetime import date, timedelta
from django.utils import timezone
from apps.authentication.models import User, Role
from apps.patients.models import Patient
from apps.staff.models import Department, Staff
from apps.inventory.models import ItemCategory, Item, Stock, StockMovement
from apps.inpatient.models import OperationTheatre, OTSurgery, OTSurgeryConsumable
from apps.inpatient.serializers import OTSurgeryConsumableSerializer
from apps.billing.models import Invoice, InvoiceItem
from apps.notifications.models import Notification

def run_test():
    print("=== STARTING OT CONSUMABLES END-TO-END VERIFICATION TEST ===")

    # 1. Create or get test patient
    patient, _ = Patient.objects.get_or_create(
        mrn="MRN-TEST-OT-01",
        defaults={
            "first_name": "Tariq",
            "last_name": "Khan",
            "dob": date(1985, 4, 12),
            "gender": "M",
            "phone": "+923009998877",
            "blood_group": "B+"
        }
    )

    # 2. Create or get test OT room and surgeon
    ot_room, _ = OperationTheatre.objects.get_or_create(
        code="OT-TEST-01",
        defaults={"name": "OT Complex 01 - Surgical", "floor": "5th Floor"}
    )
    
    dept, _ = Department.objects.get_or_create(code="SURG", defaults={"name": "General Surgery", "floor": "5th Floor"})
    user, _ = User.objects.get_or_create(email="surgeon.test@medcare.com", defaults={"first_name": "Dr. Surg", "last_name": "Test", "is_staff": True})
    surgeon, _ = Staff.objects.get_or_create(user=user, defaults={"employee_id": "EMP-SURG-TEST", "department": dept, "designation": "consultant", "joining_date": date.today()})

    # 3. Create a test Surgery
    surgery = OTSurgery.objects.create(
        patient=patient,
        ot_room=ot_room,
        lead_surgeon=surgeon,
        procedure_name="Laparoscopic Appendectomy Test",
        scheduled_date=timezone.now(),
        status="in_progress"
    )
    print(f"* Scheduled Surgery: ID #{surgery.id} - '{surgery.procedure_name}' for Patient '{patient.full_name}'")

    # 4. Create an Inventory Item with 8 units in stock (Reorder level = 4, Unit price = PKR 500)
    category, _ = ItemCategory.objects.get_or_create(name="Surgical Consumables Test")
    item, _ = Item.objects.get_or_create(
        sku="SURG-GLOVE-7.5",
        defaults={
            "name": "Sterile Surgical Gloves 7.5",
            "category": category,
            "unit": "Pair",
            "reorder_level": 4,
            "unit_price": 500.00
        }
    )

    stock, _ = Stock.objects.get_or_create(item=item, defaults={"quantity_available": 8, "warehouse_location": "OT Storage Shelf A"})
    stock.quantity_available = 8
    stock.save()
    print(f"* Prepared Inventory Item '{item.name}' with Initial Stock = {stock.quantity_available} {item.unit} (Reorder level = {item.reorder_level})")

    # 5. TEST CASE 1: Record 5 units used in surgery (available = 8 -> remaining should be 3)
    serializer = OTSurgeryConsumableSerializer(data={
        "surgery": surgery.id,
        "item": item.id,
        "quantity_used": 5,
        "notes": "Used during initial incision and closure"
    })
    
    assert serializer.is_valid(), f"Serializer errors: {serializer.errors}"
    consumable = serializer.save()
    
    # Refresh stock
    stock.refresh_from_db()
    assert stock.quantity_available == 3, f"Expected stock 3, got {stock.quantity_available}"
    print(f"* TEST PASS: Stock deducted successfully! New Stock = {stock.quantity_available} {item.unit} (Deducted 5 from 8)")

    # 6. TEST CASE 2: Verify StockMovement log entry created
    movement = StockMovement.objects.filter(item=item, reference_number=f"OT-SURGERY-{surgery.id}").first()
    assert movement is not None, "StockMovement log not created!"
    assert movement.quantity == 5, f"Expected quantity 5 in movement log, got {movement.quantity}"
    assert movement.quantity_before == 8 and movement.quantity_after == 3, f"Invalid movement quantities before/after"
    print(f"* TEST PASS: StockMovement log recorded! Ref: {movement.reference_number}, Type: {movement.movement_type}, Before: {movement.quantity_before}, After: {movement.quantity_after}")

    # 7. TEST CASE 3: Verify Cost added to Patient Billing Invoice
    invoice = Invoice.objects.filter(patient=patient).first()
    assert invoice is not None, "Patient Invoice not created!"
    line_item = InvoiceItem.objects.filter(invoice=invoice, description__icontains=item.name).first()
    assert line_item is not None, "Invoice line item not created!"
    assert line_item.quantity == 5 and line_item.unit_price == 500.00, "Invalid invoice item price/qty"
    assert invoice.total_amount >= 2500.00, f"Expected invoice total >= 2500, got {invoice.total_amount}"
    print(f"* TEST PASS: Patient Invoice updated! Total Amount = PKR {invoice.total_amount} (Item: {line_item.description})")

    # 8. TEST CASE 4: Verify Low Stock Alert Notification fired
    notif = Notification.objects.filter(category="ot", title__icontains=item.name).first()
    assert notif is not None, "Low stock notification was not triggered!"
    print(f"* TEST PASS: Low Stock Alert Notification fired! Priority: '{notif.priority}'")

    # 9. TEST CASE 5: Try to use MORE than available stock (request 10 when 3 remain) -> Should be blocked with error
    fail_serializer = OTSurgeryConsumableSerializer(data={
        "surgery": surgery.id,
        "item": item.id,
        "quantity_used": 10,
        "notes": "Attempting over-deduction"
    })
    
    is_valid = fail_serializer.is_valid()
    assert not is_valid, "Serializer should have rejected over-deduction!"
    err_msg = str(fail_serializer.errors["quantity_used"][0])
    print(f"* TEST PASS: Over-stock request blocked correctly with error: '{err_msg}'")

    print("\n[SUCCESS] ALL 5 TEST CASES FOR PART 2 PASSED 100% SUCCESSFULLY!")

if __name__ == "__main__":
    run_test()
