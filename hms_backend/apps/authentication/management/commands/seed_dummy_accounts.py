"""
Management command: Seed dummy accounts for all 10 HMS roles
"""
from datetime import date
import os
from django.core.management.base import BaseCommand, CommandError
from django.contrib.auth import get_user_model
from apps.authentication.models import Role, UserRole
from apps.staff.models import Department, Staff
from apps.patients.models import Patient

User = get_user_model()


class Command(BaseCommand):
    help = 'Seeds active dummy accounts for all 10 HMS roles using DEMO_PASSWORD.'

    def handle(self, *args, **options):
        default_password = os.environ.get('DEMO_PASSWORD', '')
        if not default_password:
            raise CommandError('DEMO_PASSWORD must be set before seeding demo accounts.')
        self.stdout.write(self.style.NOTICE("🚀 Starting dummy account seeding..."))

        # 1. Ensure Departments exist
        depts_data = [
            ('Cardiology', 'CARD', 'Heart & Vascular Care'),
            ('General Medicine', 'GEN', 'Internal & Primary Care'),
            ('Nursing', 'NURS', 'Inpatient Nursing & Care'),
            ('Front Desk & OPD', 'FD', 'Reception & Patient Care'),
            ('Pharmacy', 'PHARM', 'Central Dispensing Pharmacy'),
            ('Pathology Lab', 'PATH', 'Diagnostic & Blood Testing'),
            ('Human Resources', 'HR', 'HR & Personnel Management'),
            ('Billing & Finance', 'FIN', 'Patient Billing & Accounts'),
            ('Hospital Administration', 'ADMIN', 'Executive Management'),
        ]

        departments = {}
        for name, code, desc in depts_data:
            dept, _ = Department.objects.get_or_create(
                code=code,
                defaults={'name': name, 'description': desc, 'floor': 'Floor 1'}
            )
            departments[code] = dept

        # 2. Define Accounts to seed
        accounts_config = [
            {
                'email': 'superadmin@medcare.com',
                'first_name': 'Eleanor',
                'last_name': 'Vance',
                'phone': '+923000000001',
                'role': Role.SUPER_ADMIN,
                'is_staff': True,
                'is_superuser': True,
                'staff_info': {
                    'emp_id': 'EMP-0001',
                    'dept': departments['ADMIN'],
                    'designation': 'admin',
                    'qual': 'MHA, MD System Operations',
                }
            },
            {
                'email': 'admin@medcare.com',
                'first_name': 'Hospital',
                'last_name': 'Admin',
                'phone': '+923000000002',
                'role': Role.ADMIN,
                'is_staff': True,
                'is_superuser': False,
                'staff_info': {
                    'emp_id': 'EMP-0002',
                    'dept': departments['ADMIN'],
                    'designation': 'admin',
                    'qual': 'MBA Hospital Management',
                }
            },
            {
                'email': 'doctor@medcare.com',
                'first_name': 'Sarah',
                'last_name': 'Jenkins',
                'phone': '+923000000003',
                'role': Role.DOCTOR,
                'is_staff': True,
                'staff_info': {
                    'emp_id': 'EMP-0003',
                    'dept': departments['CARD'],
                    'designation': 'consultant',
                    'qual': 'MBBS, FCPS Cardiology',
                    'pmdc': '12345-P',
                }
            },
            {
                'email': 'nurse@medcare.com',
                'first_name': 'Emily',
                'last_name': 'Watson',
                'phone': '+923000000004',
                'role': Role.NURSE,
                'is_staff': True,
                'staff_info': {
                    'emp_id': 'EMP-0004',
                    'dept': departments['NURS'],
                    'designation': 'head_nurse',
                    'qual': 'BSc Nursing, RN',
                }
            },
            {
                'email': 'receptionist@medcare.com',
                'first_name': 'Robert',
                'last_name': 'Vance',
                'phone': '+923000000005',
                'role': Role.RECEPTIONIST,
                'is_staff': True,
                'staff_info': {
                    'emp_id': 'EMP-0005',
                    'dept': departments['FD'],
                    'designation': 'receptionist',
                    'qual': 'BA Communications',
                }
            },
            {
                'email': 'pharmacist@medcare.com',
                'first_name': 'David',
                'last_name': 'Miller',
                'phone': '+923000000006',
                'role': Role.PHARMACIST,
                'is_staff': True,
                'staff_info': {
                    'emp_id': 'EMP-0006',
                    'dept': departments['PHARM'],
                    'designation': 'pharmacist',
                    'qual': 'Pharm-D, RPh',
                }
            },
            {
                'email': 'labtech@medcare.com',
                'first_name': 'Alice',
                'last_name': 'Cooper',
                'phone': '+923000000007',
                'role': Role.LAB_TECHNICIAN,
                'is_staff': True,
                'staff_info': {
                    'emp_id': 'EMP-0007',
                    'dept': departments['PATH'],
                    'designation': 'lab_tech',
                    'qual': 'BS Medical Technology',
                }
            },
            {
                'email': 'hrofficer@medcare.com',
                'first_name': 'Michael',
                'last_name': 'Brown',
                'phone': '+923000000008',
                'role': Role.HR_OFFICER,
                'is_staff': True,
                'staff_info': {
                    'emp_id': 'EMP-0008',
                    'dept': departments['HR'],
                    'designation': 'hr',
                    'qual': 'MBA Human Resource Management',
                }
            },
            {
                'email': 'accountant@medcare.com',
                'first_name': 'Clara',
                'last_name': 'Oswald',
                'phone': '+923000000009',
                'role': Role.ACCOUNTANT,
                'is_staff': True,
                'staff_info': {
                    'emp_id': 'EMP-0009',
                    'dept': departments['FIN'],
                    'designation': 'accountant',
                    'qual': 'ACCA, B.Com Finance',
                }
            },
            {
                'email': 'patient@medcare.com',
                'first_name': 'John',
                'last_name': 'Doe',
                'phone': '+923000000010',
                'role': Role.PATIENT,
                'is_staff': False,
                'patient_info': {
                    'dob': date(1990, 5, 15),
                    'gender': 'M',
                    'blood_group': 'O+',
                    'address': 'House 123, Street 4, Sector G-9, Islamabad',
                }
            },
        ]

        for acc in accounts_config:
            # Get or create Role
            role_obj, _ = Role.objects.get_or_create(
                name=acc['role'],
                defaults={'description': f'Access role for {acc["role"]}'}
            )

            # Get or create User
            user, created = User.objects.get_or_create(
                email=acc['email'],
                defaults={
                    'first_name': acc['first_name'],
                    'last_name': acc['last_name'],
                    'phone': acc['phone'],
                    'is_staff': acc.get('is_staff', False),
                    'is_superuser': acc.get('is_superuser', False),
                    'is_active': True,
                    'must_change_password': False,
                }
            )

            # Set the configured demo password only when this account is first created.
            if created:
                user.set_password(default_password)
                user.is_active = True
                user.must_change_password = False
                if acc.get('is_superuser'):
                    user.is_superuser = True
                    user.is_staff = True
                user.save()

            # Ensure Primary Role mapping
            UserRole.objects.get_or_create(
                user=user,
                role=role_obj,
                defaults={'is_primary': True}
            )

            # Create Staff Profile if applicable
            if 'staff_info' in acc:
                info = acc['staff_info']
                Staff.objects.get_or_create(
                    user=user,
                    defaults={
                        'employee_id': info['emp_id'],
                        'department': info['dept'],
                        'designation': info['designation'],
                        'qualification': info['qual'],
                        'joining_date': date(2023, 1, 15),
                        'pmdc_no': info.get('pmdc', ''),
                        'is_active': True,
                    }
                )

            # Create Patient Profile if applicable
            if 'patient_info' in acc:
                p_info = acc['patient_info']
                if not hasattr(user, 'patient_profile'):
                    Patient.objects.create(
                        user=user,
                        first_name=acc['first_name'],
                        last_name=acc['last_name'],
                        dob=p_info['dob'],
                        gender=p_info['gender'],
                        blood_group=p_info['blood_group'],
                        phone=acc['phone'],
                        email=acc['email'],
                        address=p_info['address'],
                    )

            action = "Created" if created else "Kept existing"
            self.stdout.write(self.style.SUCCESS(f"  ✅ {action} [{acc['role']}] {acc['email']}"))

        # 3. Seed Wards & Beds
        from apps.inpatient.models import Ward, Bed
        cardio_dept = departments['CARD']
        nurs_dept = departments['NURS']

        ward_gen, _ = Ward.objects.get_or_create(
            name='General Male Ward',
            defaults={
                'ward_type': 'general', 'floor': 'Floor 2', 'department': nurs_dept,
                'total_beds': 10, 'charge_per_day': 2500, 'is_active': True
            }
        )
        ward_icu, _ = Ward.objects.get_or_create(
            name='ICU Unit 1',
            defaults={
                'ward_type': 'icu', 'floor': 'Floor 3', 'department': cardio_dept,
                'total_beds': 6, 'charge_per_day': 15000, 'is_active': True
            }
        )
        ward_priv, _ = Ward.objects.get_or_create(
            name='VIP Private Suite A',
            defaults={
                'ward_type': 'private', 'floor': 'Floor 4', 'department': nurs_dept,
                'total_beds': 4, 'charge_per_day': 10000, 'is_active': True
            }
        )

        for i in range(1, 6):
            Bed.objects.get_or_create(ward=ward_gen, bed_number=f"GW-{i:02d}", defaults={'status': 'available' if i > 2 else 'occupied'})
        for i in range(1, 4):
            Bed.objects.get_or_create(ward=ward_icu, bed_number=f"ICU-{i:02d}", defaults={'status': 'occupied' if i == 1 else 'available'})
        for i in range(1, 3):
            Bed.objects.get_or_create(ward=ward_priv, bed_number=f"VIP-{i:02d}", defaults={'status': 'available'})

        # 4. Seed Additional Patients & Medical Records
        patient_user = User.objects.get(email='patient@medcare.com')
        patient_obj = getattr(patient_user, 'patient_profile', None)
        if not patient_obj:
            patient_obj = Patient.objects.create(
                user=patient_user, first_name='John', last_name='Doe',
                dob=date(1990, 5, 15), gender='M', blood_group='O+',
                phone='+923000000010', email='patient@medcare.com',
                address='House 123, Street 4, Sector G-9, Islamabad'
            )

        patients_data = [
            ('Jane', 'Smith', date(1985, 3, 20), 'F', 'A+', '+923001111101', 'jane.smith@example.com', 'Lahore'),
            ('Ali', 'Khan', date(1995, 11, 10), 'M', 'B+', '+923001111102', 'ali.khan@example.com', 'Karachi'),
            ('Fatima', 'Zahra', date(1992, 8, 4), 'F', 'AB+', '+923001111103', 'fatima.z@example.com', 'Rawalpindi'),
        ]
        patient_list = [patient_obj]
        for fn, ln, dob, g, bg, ph, em, addr in patients_data:
            p, _ = Patient.objects.get_or_create(
                email=em,
                defaults={'first_name': fn, 'last_name': ln, 'dob': dob, 'gender': g, 'blood_group': bg, 'phone': ph, 'address': addr}
            )
            patient_list.append(p)

        # 5. Seed Appointments & OPD Queue
        from apps.appointments.models import Appointment, OPDToken
        doctor_user = User.objects.get(email='doctor@medcare.com')
        doctor_staff = doctor_user.staff_profile

        for idx, pt in enumerate(patient_list):
            apt, _ = Appointment.objects.get_or_create(
                patient=pt, doctor=doctor_staff, department=cardio_dept, appointment_date=date.today(), slot_time='10:00:00',
                defaults={
                    'appointment_type': 'opd', 'status': 'completed' if idx == 0 else ('in_progress' if idx == 1 else 'confirmed'),
                    'chief_complaint': 'Routine Cardiology Checkup & ECG'
                }
            )
            OPDToken.objects.get_or_create(
                appointment=apt,
                defaults={
                    'department': cardio_dept, 'token_number': idx + 1,
                    'status': 'done' if idx == 0 else ('in_progress' if idx == 1 else 'waiting')
                }
            )

        # 6. Seed Pharmacy Drugs, Batches & Prescriptions
        from apps.pharmacy.models import DrugCategory, Drug, DrugBatch, Prescription, PrescriptionItem
        cat_cardio, _ = DrugCategory.objects.get_or_create(name='Cardiovascular', defaults={'description': 'Heart & BP medications'})
        cat_anti, _ = DrugCategory.objects.get_or_create(name='Antibiotics', defaults={'description': 'Antibacterial medications'})

        drug_aspirin, _ = Drug.objects.get_or_create(
            name='Aspirin', defaults={'generic_name': 'Acetylsalicylic Acid', 'category': cat_cardio, 'form': 'tablet', 'strength': '75mg', 'reorder_level': 20}
        )
        drug_amox, _ = Drug.objects.get_or_create(
            name='Amoxil', defaults={'generic_name': 'Amoxicillin', 'category': cat_anti, 'form': 'capsule', 'strength': '500mg', 'reorder_level': 50}
        )

        DrugBatch.objects.get_or_create(
            drug=drug_aspirin, batch_number='BAT-ASP-01',
            defaults={'quantity_received': 500, 'quantity_available': 420, 'purchase_price': 5.0, 'sale_price': 10.0, 'expiry_date': date(2027, 12, 31)}
        )
        DrugBatch.objects.get_or_create(
            drug=drug_amox, batch_number='BAT-AMX-01',
            defaults={'quantity_received': 300, 'quantity_available': 210, 'purchase_price': 15.0, 'sale_price': 30.0, 'expiry_date': date(2026, 11, 30)}
        )

        presc, _ = Prescription.objects.get_or_create(
            patient=patient_obj, doctor=doctor_staff,
            defaults={'notes': 'Mild Hypertension & Angina. Take Aspirin after breakfast daily.', 'status': 'dispensed'}
        )
        PrescriptionItem.objects.get_or_create(
            prescription=presc, drug=drug_aspirin,
            defaults={'dosage': '75mg', 'frequency': 'od', 'duration_days': 30, 'quantity_prescribed': 30, 'instructions': 'After meal'}
        )

        # 7. Seed Lab Tests & Requests
        from apps.laboratory.models import TestCategory, LabTest, TestRequest, TestRequestItem
        lab_cat, _ = TestCategory.objects.get_or_create(name='Hematology', defaults={'description': 'Blood analysis tests'})
        test_cbc, _ = LabTest.objects.get_or_create(
            code='LAB-CBC', defaults={'name': 'Complete Blood Count (CBC)', 'category': lab_cat, 'sample_type': 'blood', 'price': 1200.0}
        )
        test_lipid, _ = LabTest.objects.get_or_create(
            code='LAB-LIP', defaults={'name': 'Lipid Profile', 'category': lab_cat, 'sample_type': 'blood', 'price': 2500.0}
        )

        tr, _ = TestRequest.objects.get_or_create(
            patient=patient_obj, requested_by=doctor_user,
            defaults={'priority': 'routine', 'status': 'completed', 'clinical_notes': 'Cardiology evaluation'}
        )
        TestRequestItem.objects.get_or_create(
            request=tr, test=test_cbc,
            defaults={'status': 'completed'}
        )

        # 8. Seed Billing Invoices & Service Charges
        from apps.billing.models import ServiceCharge, Invoice, InvoiceItem, Payment
        sc_opd, _ = ServiceCharge.objects.get_or_create(name='Cardiology Specialist Consultation', defaults={'service_type': 'opd', 'base_price': 3000.0})
        inv, _ = Invoice.objects.get_or_create(
            patient=patient_obj, created_by=doctor_user,
            defaults={'subtotal': 3000.0, 'tax_amount': 0.0, 'discount_amount': 0.0, 'total_amount': 3000.0, 'paid_amount': 3000.0, 'status': 'paid'}
        )
        InvoiceItem.objects.get_or_create(
            invoice=inv, service_charge=sc_opd,
            defaults={'description': 'Cardiology Consultation', 'quantity': 1, 'unit_price': 3000.0}
        )
        Payment.objects.get_or_create(
            invoice=inv,
            defaults={'payment_method': 'cash', 'amount': 3000.0, 'transaction_id': 'TXN-CASH-001', 'received_by': doctor_user, 'status': 'completed'}
        )

        # 9. Seed Inventory Items
        from apps.inventory.models import ItemCategory, Supplier, Item, Stock
        cat_surg, _ = ItemCategory.objects.get_or_create(name='Surgical Consumables')
        supplier_med, _ = Supplier.objects.get_or_create(name='PharmMed Pakistan Ltd', defaults={'phone': '+925111122233', 'email': 'sales@pharmmed.pk'})
        item_gloves, _ = Item.objects.get_or_create(
            sku='INV-GLV-01', defaults={'name': 'Surgical Latex Gloves (Medium)', 'category': cat_surg, 'unit': 'Box', 'reorder_level': 10, 'preferred_supplier': supplier_med}
        )
        Stock.objects.get_or_create(
            item=item_gloves,
            defaults={'quantity_available': 150, 'warehouse_location': 'Main Medical Store - Shelf B3'}
        )

        # 10. Seed HR Contracts & Attendance
        from apps.hr.models import EmployeeContract, Attendance
        EmployeeContract.objects.get_or_create(
            staff=doctor_staff,
            defaults={'contract_type': 'permanent', 'basic_salary': 250000.0, 'house_rent_allowance': 50000.0, 'start_date': date(2023, 1, 15)}
        )
        Attendance.objects.get_or_create(
            staff=doctor_staff, date=date.today(),
            defaults={'check_in': '08:45:00', 'check_out': '17:00:00', 'status': 'present'}
        )

        self.stdout.write(self.style.SUCCESS(f"\n🎉 Successfully seeded operational data across Wards, Patients, Appointments, OPD, Pharmacy, Lab, Billing, Inventory & HR!"))

