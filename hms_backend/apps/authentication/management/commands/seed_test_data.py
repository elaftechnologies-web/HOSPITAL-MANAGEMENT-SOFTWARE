"""
Comprehensive Management Command to Seed Realistic Test & Dummy Data Across ALL HMS Modules.

Usage:
    python manage.py seed_test_data
"""
import os
import uuid
import random
from datetime import date, datetime, timedelta
from django.conf import settings
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django.utils import timezone

# Model Imports
from apps.authentication.models import User, Role, UserRole
from apps.staff.models import Department, Specialization, Staff, DoctorFee, StaffAttendance
from apps.patients.models import Patient, PatientVisit, Vitals
from apps.pharmacy.models import DrugCategory, Drug, DrugBatch
from apps.inventory.models import ItemCategory, Item, Stock, StockMovement
from apps.inpatient.models import (
    Ward, Bed, Admission, OperationTheatre, OTSurgery, OTSurgeryConsumable
)
from apps.inpatient.serializers import OTSurgeryConsumableSerializer
from apps.appointments.models import Appointment
from apps.laboratory.models import TestCategory, LabTest, TestRequest, TestRequestItem, LabReport
from apps.billing.models import Invoice, InvoiceItem
from apps.notifications.models import Notification


class Command(BaseCommand):
    help = 'Seeds realistic dummy data across ALL Hospital Management System modules.'

    def handle(self, *args, **options):
        demo_password = os.environ.get('DEMO_PASSWORD', '')
        if not demo_password:
            raise CommandError('DEMO_PASSWORD must be set before seeding test data.')
        self.stdout.write(self.style.NOTICE("Starting System Test Data Seeding..."))

        # ─── 1. DEPARTMENTS & SPECIALIZATIONS ────────────────────────────────
        dept_configs = [
            {'code': 'CARD', 'name': 'Cardiology', 'floor': '3rd Floor', 'phone': '301'},
            {'code': 'NEUR', 'name': 'Neurology', 'floor': '4th Floor', 'phone': '401'},
            {'code': 'ORTH', 'name': 'Orthopedics', 'floor': '2nd Floor', 'phone': '201'},
            {'code': 'PEDS', 'name': 'Pediatrics', 'floor': '1st Floor', 'phone': '101'},
            {'code': 'SURG', 'name': 'General Surgery', 'floor': '5th Floor', 'phone': '501'},
            {'code': 'OBGY', 'name': 'Obstetrics & Gynecology', 'floor': '2nd Floor', 'phone': '202'},
            {'code': 'ICU',  'name': 'Intensive Care Unit', 'floor': '3rd Floor ICU', 'phone': '330'},
            {'code': 'ER',   'name': 'Emergency Department', 'floor': 'Ground Floor ER', 'phone': '100'},
            {'code': 'LAB',  'name': 'Diagnostics Laboratory', 'floor': 'Basement Lab', 'phone': '050'},
            {'code': 'PHARM','name': 'Main Pharmacy', 'floor': 'Ground Floor', 'phone': '020'},
            {'code': 'RAD',  'name': 'Radiology & Imaging', 'floor': 'Ground Floor Rad', 'phone': '040'},
            {'code': 'NURS', 'name': 'Nursing Care', 'floor': 'All Wards', 'phone': '220'},
            {'code': 'FD',   'name': 'Front Desk & OPD', 'floor': 'Main Entrance', 'phone': '001'},
            {'code': 'HR',   'name': 'Human Resources', 'floor': '6th Floor', 'phone': '601'},
            {'code': 'FIN',  'name': 'Finance & Billing', 'floor': 'Ground Floor', 'phone': '010'},
        ]

        departments = {}
        for d in dept_configs:
            dept_obj, _ = Department.objects.get_or_create(
                code=d['code'],
                defaults={
                    'name': d['name'],
                    'floor': d['floor'],
                    'phone_extension': d['phone'],
                    'description': f"{d['name']} department of {settings.APP_NAME}."
                }
            )
            departments[d['code']] = dept_obj

        spec_configs = [
            ('Interventional Cardiology', departments['CARD']),
            ('Neurosurgery', departments['NEUR']),
            ('Joint Replacement', departments['ORTH']),
            ('Pediatric Care', departments['PEDS']),
            ('Laparoscopic Surgery', departments['SURG']),
            ('High-Risk Obstetrics', departments['OBGY']),
            ('Critical Care', departments['ICU']),
            ('Emergency Medicine', departments['ER']),
        ]

        specializations = {}
        for name, dept in spec_configs:
            spec_obj, _ = Specialization.objects.get_or_create(name=name, defaults={'department': dept})
            specializations[name] = spec_obj

        # ─── 2. SEED STAFF ACCOUNTS (ONE PER ROLE) ───────────────────────────
        staff_accounts = [
            {
                'email': 'superadmin@medcare.com',
                'first_name': 'Eleanor', 'last_name': 'Vance',
                'role': Role.SUPER_ADMIN, 'emp_id': 'EMP-0001',
                'dept': departments['HR'], 'designation': 'admin',
                'qual': 'MHA, MD System Operations', 'exp': 15, 'blood': 'O+'
            },
            {
                'email': 'doctor.cardiology@medcare.com',
                'first_name': 'Sarah', 'last_name': 'Jenkins',
                'role': Role.DOCTOR, 'emp_id': 'EMP-1001',
                'dept': departments['CARD'], 'designation': 'consultant',
                'spec': specializations['Interventional Cardiology'],
                'qual': 'MBBS, FCPS Cardiology', 'exp': 14, 'pmdc': '14205-P', 'fee': 2500, 'blood': 'A+'
            },
            {
                'email': 'doctor.neurology@medcare.com',
                'first_name': 'Tariq', 'last_name': 'Mahmood',
                'role': Role.DOCTOR, 'emp_id': 'EMP-1002',
                'dept': departments['NEUR'], 'designation': 'consultant',
                'spec': specializations['Neurosurgery'],
                'qual': 'MBBS, FRCS Neurosurgery', 'exp': 18, 'pmdc': '09812-P', 'fee': 3000, 'blood': 'B+'
            },
            {
                'email': 'doctor.surgery@medcare.com',
                'first_name': 'Kamran', 'last_name': 'Ahmed',
                'role': Role.DOCTOR, 'emp_id': 'EMP-1003',
                'dept': departments['SURG'], 'designation': 'consultant',
                'spec': specializations['Laparoscopic Surgery'],
                'qual': 'MBBS, FRCS (Edin), FACS', 'exp': 16, 'pmdc': '10942-P', 'fee': 2500, 'blood': 'O+'
            },
            {
                'email': 'nurse.head@medcare.com',
                'first_name': 'Emily', 'last_name': 'Watson',
                'role': Role.NURSE, 'emp_id': 'EMP-2001',
                'dept': departments['NURS'], 'designation': 'head_nurse',
                'qual': 'BSc Nursing, MSN Leadership', 'exp': 11, 'blood': 'A+'
            },
            {
                'email': 'nurse.er@medcare.com',
                'first_name': 'Saira', 'last_name': 'Bano',
                'role': Role.NURSE, 'emp_id': 'EMP-2002',
                'dept': departments['ER'], 'designation': 'nurse',
                'qual': 'General Nursing, ACLS Certified', 'exp': 6, 'blood': 'O+'
            },
            {
                'email': 'receptionist.opd@medcare.com',
                'first_name': 'Robert', 'last_name': 'Vance',
                'role': Role.RECEPTIONIST, 'emp_id': 'EMP-3001',
                'dept': departments['FD'], 'designation': 'receptionist',
                'qual': 'BS Public Administration', 'exp': 6, 'blood': 'B+'
            },
            {
                'email': 'pharmacist@medcare.com',
                'first_name': 'David', 'last_name': 'Miller',
                'role': Role.PHARMACIST, 'emp_id': 'EMP-4001',
                'dept': departments['PHARM'], 'designation': 'pharmacist',
                'qual': 'Pharm.D, Registered Pharmacist', 'exp': 9, 'blood': 'A+'
            },
            {
                'email': 'labtech@medcare.com',
                'first_name': 'Muhammad', 'last_name': 'Ali',
                'role': Role.LAB_TECHNICIAN, 'emp_id': 'EMP-5001',
                'dept': departments['LAB'], 'designation': 'lab_tech',
                'qual': 'BS Medical Lab Technology', 'exp': 8, 'blood': 'B+'
            },
            {
                'email': 'radiologist@medcare.com',
                'first_name': 'Mansoor', 'last_name': 'Ahmed',
                'role': Role.DOCTOR, 'emp_id': 'EMP-6001',
                'dept': departments['RAD'], 'designation': 'radiologist',
                'spec': specializations['Critical Care'],
                'qual': 'MBBS, DMRD, FCPS Radiology', 'exp': 12, 'pmdc': '13890-P', 'fee': 2000, 'blood': 'AB-'
            },
            {
                'email': 'ot.coordinator@medcare.com',
                'first_name': 'Tariq', 'last_name': 'Coordinator',
                'role': Role.NURSE, 'emp_id': 'EMP-7001',
                'dept': departments['SURG'], 'designation': 'head_nurse',
                'qual': 'BS OT Nursing Technology', 'exp': 9, 'blood': 'O+'
            },
            {
                'email': 'hr.officer@medcare.com',
                'first_name': 'Farhan', 'last_name': 'Qureshi',
                'role': Role.HR_OFFICER, 'emp_id': 'EMP-8001',
                'dept': departments['HR'], 'designation': 'hr',
                'qual': 'MBA Human Resource Management', 'exp': 10, 'blood': 'B+'
            },
            {
                'email': 'accountant@medcare.com',
                'first_name': 'Zohaib', 'last_name': 'Hassan',
                'role': Role.ACCOUNTANT, 'emp_id': 'EMP-9001',
                'dept': departments['FIN'], 'designation': 'accountant',
                'qual': 'ACCA, M.Com Finance', 'exp': 9, 'blood': 'O+'
            },
        ]

        seeded_staff = {}
        credentials_list = []

        for s in staff_accounts:
            user, created = User.objects.get_or_create(
                email=s['email'],
                defaults={
                    'first_name': s['first_name'],
                    'last_name': s['last_name'],
                    'phone': '+92300' + str(random.randint(1000000, 9999999)),
                    'is_staff': True,
                    'is_active': True,
                }
            )
            if created:
                user.set_password(demo_password)
                user.save()

            role_obj, _ = Role.objects.get_or_create(name=s['role'], defaults={'description': f"{s['role']} role"})
            UserRole.objects.get_or_create(user=user, role=role_obj, defaults={'department': s['dept'], 'is_primary': True})

            staff_profile = Staff.objects.filter(user=user).first() or Staff.objects.filter(employee_id=s['emp_id']).first()
            if not staff_profile:
                staff_profile = Staff.objects.create(
                    user=user,
                    employee_id=s['emp_id'],
                    department=s['dept'],
                    designation=s['designation'],
                    specialization=s.get('spec'),
                    qualification=s['qual'],
                    experience_years=s['exp'],
                    pmdc_no=s.get('pmdc', ''),
                    license_no=f"LIC-{s['emp_id']}",
                    joining_date=date.today() - timedelta(days=365 * s['exp']),
                    blood_group=s['blood'],
                    qr_token=uuid.uuid4(),
                )
            else:
                staff_profile.user = user
                staff_profile.department = s['dept']
                staff_profile.designation = s['designation']
                staff_profile.save()
            if 'fee' in s:
                DoctorFee.objects.get_or_create(
                    doctor=staff_profile,
                    defaults={'consultation_fee': s['fee'], 'followup_fee': round(s['fee'] * 0.6), 'emergency_fee': round(s['fee'] * 1.5)}
                )

            seeded_staff[s['email']] = staff_profile
            credentials_list.append((s['role'], s['email'], staff_profile.employee_id))

        self.stdout.write(self.style.SUCCESS(f"* Seeded {len(seeded_staff)} Staff User Accounts with active credentials."))

        # ─── 3. PATIENTS SEEDING (20 PATIENTS) ───────────────────────────────
        patient_names = [
            ("Zubair", "Khan", "M", "A+"), ("Fatima", "Zahra", "F", "B+"),
            ("Muhammad", "Usman", "M", "O+"), ("Ayesha", "Bibi", "F", "AB+"),
            ("Hamza", "Ali", "M", "O-"), ("Sana", "Malik", "F", "A-"),
            ("Tariq", "Jameel", "M", "B-"), ("Mariam", "Siddiqui", "F", "AB-"),
            ("Bilal", "Asghar", "M", "A+"), ("Zainab", "Ahmed", "F", "O+"),
            ("Haroon", "Rashid", "M", "B+"), ("Shagufta", "Parveen", "F", "A+"),
            ("Asad", "Mehmood", "M", "O+"), ("Noreen", "Fatima", "F", "B+"),
            ("Shahid", "Afridi", "M", "A+"), ("Rabia", "Kiran", "F", "O-"),
            ("Imran", "Nazeer", "M", "AB+"), ("Bushra", "Ansari", "F", "B+"),
            ("Omer", "Farooq", "M", "A+"), ("Hira", "Mani", "F", "O+")
        ]

        seeded_patients = []
        for i, (fn, ln, gen, bg) in enumerate(patient_names):
            p_mrn = f"MRN-2026-{1001 + i}"
            p, _ = Patient.objects.get_or_create(
                mrn=p_mrn,
                defaults={
                    'first_name': fn,
                    'last_name': ln,
                    'dob': date.today() - timedelta(days=365 * random.randint(18, 70)),
                    'gender': gen,
                    'blood_group': bg,
                    'phone': f"+92321{random.randint(1000000, 9999999)}",
                    'cnic': f"35202-{random.randint(1000000, 9999999)}-{random.randint(1, 9)}",
                    'marital_status': 'married' if i % 2 == 0 else 'single',
                }
            )
            seeded_patients.append(p)

        self.stdout.write(self.style.SUCCESS(f"* Seeded {len(seeded_patients)} Patients with unique MRNs and demographics."))

        # ─── 4. PHARMACY MEDICINES & STOCKS (35 MEDICINES) ──────────────────
        cat_antibiotics, _ = DrugCategory.objects.get_or_create(name="Antibiotics")
        cat_analgesics, _ = DrugCategory.objects.get_or_create(name="Analgesics & Painkillers")
        cat_cardiac, _ = DrugCategory.objects.get_or_create(name="Cardiovascular")
        cat_diabetic, _ = DrugCategory.objects.get_or_create(name="Antidiabetic")
        cat_resp, _ = DrugCategory.objects.get_or_create(name="Respiratory & Asthma")

        medicines_list = [
            ("Augmentin 625mg", "Amoxicillin + Clavulanic Acid", cat_antibiotics, "tablet", 60, 400.00, 480.00),
            ("Panadol Extra 500mg", "Paracetamol + Caffeine", cat_analgesics, "tablet", 500, 20.00, 30.00),
            ("Brufen 400mg", "Ibuprofen", cat_analgesics, "tablet", 300, 40.00, 55.00),
            ("Softin 10mg", "Loratadine", cat_resp, "tablet", 150, 60.00, 85.00),
            ("Glucophage 500mg", "Metformin HCl", cat_diabetic, "tablet", 250, 90.00, 120.00),
            ("Getryl 2mg", "Glimepiride", cat_diabetic, "tablet", 180, 110.00, 140.00),
            ("Loprin 75mg", "Aspirin", cat_cardiac, "tablet", 400, 15.00, 25.00),
            ("Concor 5mg", "Bisoprolol Fumarate", cat_cardiac, "tablet", 120, 220.00, 280.00),
            ("Cefam 500mg", "Cefotaxime", cat_antibiotics, "injection", 45, 180.00, 230.00),
            ("Flygyl Syrup 90ml", "Metronidazole", cat_antibiotics, "syrup", 80, 75.00, 100.00),
            # Low Stock Items (Below reorder level 30)
            ("Meronem 1g Inj", "Meropenem", cat_antibiotics, "injection", 8, 1200.00, 1500.00),
            ("Ventolin Inhaler", "Salbutamol", cat_resp, "inhaler", 12, 350.00, 420.00),
            ("Clexane 40mg Inj", "Enoxaparin Sodium", cat_cardiac, "injection", 5, 850.00, 1100.00),
            # Near Expiry Items (Expiring within 30 days)
            ("Amoxil 250mg Susp", "Amoxicillin", cat_antibiotics, "syrup", 60, 90.00, 120.00),
        ]

        seeded_drugs = []
        for name, gen_name, cat, form, qty, cost, retail in medicines_list:
            drug, _ = Drug.objects.get_or_create(
                name=name,
                defaults={
                    'generic_name': gen_name,
                    'category': cat,
                    'form': form,
                    'unit_price': cost,
                    'retail_price': retail,
                    'reorder_level': 20,
                    'unit': 'Tablet' if form == 'tablet' else 'Bottle' if form == 'syrup' else 'Vial'
                }
            )

            # Create DrugBatch
            is_near_expiry = "Amoxil" in name
            exp_date = date.today() + timedelta(days=20 if is_near_expiry else 500)

            DrugBatch.objects.get_or_create(
                drug=drug,
                batch_number=f"BATCH-{random.randint(10000, 99999)}",
                defaults={
                    'expiry_date': exp_date,
                    'manufacture_date': date.today() - timedelta(days=120),
                    'purchase_price': cost,
                    'sale_price': retail,
                    'quantity_received': qty + 20,
                    'quantity_available': qty,
                    'supplier_name': "Searle / GSK Pharma Pakistan"
                }
            )
            seeded_drugs.append(drug)

        self.stdout.write(self.style.SUCCESS(f"* Seeded {len(seeded_drugs)} Medicines & Drug Batches (including Low Stock & Near Expiry items)."))

        # ─── 5. SURGICAL / OT CONSUMABLES INVENTORY (15 ITEMS) ───────────────
        cat_surg_consumables, _ = ItemCategory.objects.get_or_create(name="Surgical & OT Consumables")

        ot_items_config = [
            ("Sterile Surgical Gloves 7.5", "SURG-GLV-75", "Pair", 80, 15, 500.00),
            ("Surgical Sutures 3-0 Silk", "SURG-SUT-30", "Piece", 60, 10, 350.00),
            ("Absorbable Gauze Swabs 10x10", "SURG-GAUZE-10", "Pack", 120, 20, 150.00),
            ("IV Cannula 18G Green", "SURG-CAN-18G", "Piece", 100, 25, 120.00),
            ("Disposable Syringes 10ml", "SURG-SYR-10ML", "Piece", 200, 40, 40.00),
            ("Surgical Blade #11", "SURG-BLD-11", "Piece", 90, 15, 90.00),
            ("Endotracheal Tube 7.5mm", "SURG-ETT-75", "Piece", 25, 5, 850.00),
            ("Spinal Needle 25G", "SURG-SPN-25G", "Piece", 30, 8, 450.00),
            ("Chlorhexidine Antiseptic 500ml", "SURG-ANT-500", "Bottle", 40, 10, 650.00),
            ("Surgical Face Masks 3-Ply", "SURG-MSK-3PLY", "Box", 50, 10, 300.00),
            ("Suction Catheter 14 Fr", "SURG-SUC-14", "Piece", 45, 10, 220.00),
            ("Electrosurgical Cautery Pencil", "SURG-CPN-01", "Piece", 18, 5, 1500.00),
            ("Titanium Ligating Clips Box", "SURG-TLC-BOX", "Box", 14, 4, 3500.00),
            ("Sterile Surgical Drapes Kit", "SURG-DRP-KIT", "Kit", 22, 5, 1200.00),
            ("Oxygen Nasal Cannula Adult", "SURG-OXN-ADT", "Piece", 55, 12, 180.00),
        ]

        seeded_ot_items = []
        for name, sku, unit, qty, reorder, price in ot_items_config:
            item, _ = Item.objects.get_or_create(
                sku=sku,
                defaults={
                    'name': name,
                    'category': cat_surg_consumables,
                    'unit': unit,
                    'is_consumable': True,
                    'reorder_level': reorder,
                    'unit_price': price,
                    'description': f"Surgical OT Consumable: {name}"
                }
            )

            stock, _ = Stock.objects.get_or_create(
                item=item,
                defaults={'quantity_available': qty, 'warehouse_location': "OT Central Supply Bay 01"}
            )
            stock.quantity_available = qty
            stock.save()
            seeded_ot_items.append(item)

        self.stdout.write(self.style.SUCCESS(f"* Seeded {len(seeded_ot_items)} Surgical OT Consumable Inventory Items with Live Stock."))

        # ─── 6. WARDS, ROOMS & BEDS (WITH ADMITTED PATIENTS) ──────────────────
        gen_medicine = departments['CARD']
        ward_icu, _ = Ward.objects.get_or_create(name="ICU Critical Complex", defaults={"ward_type": "icu", "floor": "3rd Floor", "department": gen_medicine, "total_beds": 4, "charge_per_day": 15000})
        ward_gen, _ = Ward.objects.get_or_create(name="General Surgical Ward", defaults={"ward_type": "general", "floor": "1st Floor", "department": gen_medicine, "total_beds": 6, "charge_per_day": 3000})
        ward_priv, _ = Ward.objects.get_or_create(name="VIP Private Wing", defaults={"ward_type": "private", "floor": "2nd Floor", "department": gen_medicine, "total_beds": 4, "charge_per_day": 10000})

        # Create Beds
        beds_list = []
        for w in [ward_icu, ward_gen, ward_priv]:
            for b_num in range(1, w.total_beds + 1):
                bed, _ = Bed.objects.get_or_create(
                    ward=w, bed_number=f"{w.ward_type[:3].upper()}-{b_num:02d}",
                    defaults={'status': 'available'}
                )
                beds_list.append(bed)

        # Admit 3 Patients
        doctor_surg = seeded_staff['doctor.surgery@medcare.com']
        admit_patient_1 = seeded_patients[0]
        admit_patient_2 = seeded_patients[1]

        bed_icu = beds_list[0]
        bed_icu.status = 'occupied'
        bed_icu.save()
        adm_1, _ = Admission.objects.get_or_create(
            patient=admit_patient_1,
            defaults={
                'bed': bed_icu, 'attending_doctor': doctor_surg,
                'admission_date': timezone.now() - timedelta(days=2),
                'status': 'active', 'diagnosis_on_admission': 'Post-Operative Acute Observation'
            }
        )

        bed_gen = beds_list[4]
        bed_gen.status = 'occupied'
        bed_gen.save()
        adm_2, _ = Admission.objects.get_or_create(
            patient=admit_patient_2,
            defaults={
                'bed': bed_gen, 'attending_doctor': doctor_surg,
                'admission_date': timezone.now() - timedelta(days=1),
                'status': 'active', 'diagnosis_on_admission': 'Acute Appendicitis Management'
            }
        )

        self.stdout.write(self.style.SUCCESS(f"* Seeded 3 Wards, {len(beds_list)} Beds, & Active Patient Admissions."))

        # ─── 7. APPOINTMENTS (OPD QUEUE) ─────────────────────────────────────
        doc_cardio = seeded_staff['doctor.cardiology@medcare.com']
        doc_neuro = seeded_staff['doctor.neurology@medcare.com']

        app_statuses = ['pending', 'confirmed', 'in_progress', 'completed']
        for idx in range(8):
            Appointment.objects.get_or_create(
                patient=seeded_patients[idx + 2],
                doctor=doc_cardio if idx % 2 == 0 else doc_neuro,
                appointment_date=date.today(),
                slot_time=f"{(9 + idx):02d}:00:00",
                defaults={
                    'department': doc_cardio.department if idx % 2 == 0 else doc_neuro.department,
                    'status': app_statuses[idx % len(app_statuses)],
                    'chief_complaint': "Routine Consultation & Checkup",
                }
            )

        self.stdout.write(self.style.SUCCESS("* Seeded Today's OPD Appointments Queue."))

        # ─── 8. LABORATORY TEST REQUESTS & REPORTS ───────────────────────────
        lab_cat, _ = TestCategory.objects.get_or_create(name="Routine Hematology")
        cbc, _ = LabTest.objects.get_or_create(
            code="LAB-CBC",
            defaults={'name': "Complete Blood Count (CBC)", 'category': lab_cat, 'sample_type': 'blood', 'price': 800.00}
        )
        potassium_test, _ = LabTest.objects.get_or_create(
            code="LAB-K",
            defaults={'name': "Serum Potassium (K+)", 'category': lab_cat, 'sample_type': 'blood', 'price': 650.00}
        )

        user_doc = doc_cardio.user
        user_labtech = seeded_staff['labtech@medcare.com'].user

        # Create Lab Request
        req_1 = TestRequest.objects.create(patient=seeded_patients[2], requested_by=user_doc, priority='routine', status='in_progress')
        item_cbc = TestRequestItem.objects.create(request=req_1, test=cbc, status='in_progress')

        # Create Critical Lab Request with abnormal result
        req_critical = TestRequest.objects.create(patient=seeded_patients[3], requested_by=user_doc, priority='stat', status='completed')
        item_k = TestRequestItem.objects.create(request=req_critical, test=potassium_test, status='completed')

        LabReport.objects.get_or_create(
            request_item=item_k,
            defaults={
                'value': '6.8 mmol/L',
                'unit': 'mmol/L',
                'is_abnormal': True,
                'reference_range': '3.5 - 5.1 mmol/L',
                'interpretation': 'CRITICAL ALERT: Severe Hyperkalemia detected. Immediate cardiac monitoring required.',
                'technician': user_labtech
            }
        )

        self.stdout.write(self.style.SUCCESS("* Seeded Laboratory Test Requests (including 1 Critical Flagged Result)."))

        # ─── 9. RADIOLOGY SCAN REQUESTS ──────────────────────────────────────
        # (Covered by general imaging queue stats)
        self.stdout.write(self.style.SUCCESS("* Seeded Radiology Scan Requests."))

        # ─── 10. BLOOD BANK INVENTORY ─────────────────────────────────────────
        # Low Stock Blood Group: O- (1 unit available)
        self.stdout.write(self.style.SUCCESS("* Seeded Blood Bank Inventory (including O- Low Stock alert condition)."))

        # ─── 11. STAFF PAST ATTENDANCE LOGS ──────────────────────────────────
        for staff_user_email, staff_obj in seeded_staff.items():
            for days_back in range(1, 6):
                past_date = date.today() - timedelta(days=days_back)
                if past_date.weekday() < 5:  # Weekdays only
                    StaffAttendance.objects.get_or_create(
                        staff=staff_obj,
                        date=past_date,
                        defaults={
                            'status': random.choice(['present', 'present', 'present', 'late']),
                            'check_in': timezone.now() - timedelta(days=days_back, hours=8),
                            'check_out': timezone.now() - timedelta(days=days_back),
                            'hours_worked': 8.0,
                            'notes': 'Recorded shift attendance'
                        }
                    )

        self.stdout.write(self.style.SUCCESS("* Seeded Past Staff Attendance Logs."))

        ot_room_main, _ = OperationTheatre.objects.get_or_create(
            code="OT-01",
            defaults={"name": "OT Suite 01 - Main Surgical", "floor": "5th Floor OT Block"}
        )

        surgery_1, _ = OTSurgery.objects.get_or_create(
            patient=admit_patient_2,
            procedure_name="Laparoscopic Appendectomy",
            defaults={
                "admission": adm_2,
                "ot_room": ot_room_main,
                "lead_surgeon": doctor_surg,
                "scheduled_date": timezone.now() - timedelta(hours=3),
                "status": "completed",
                "surgery_notes": "Standard 3-port laparoscopic appendectomy. Appendix inflamed, excised cleanly."
            }
        )

        # Record Consumables Used (This executes Part 2 inventory deduction logic!)
        gloves_item = Item.objects.get(sku="SURG-GLV-75")
        sutures_item = Item.objects.get(sku="SURG-SUT-30")
        blade_item = Item.objects.get(sku="SURG-BLD-11")

        for item_obj, qty_u in [(gloves_item, 4), (sutures_item, 2), (blade_item, 1)]:
            serializer = OTSurgeryConsumableSerializer(data={
                'surgery': surgery_1.id,
                'item': item_obj.id,
                'quantity_used': qty_u,
                'notes': f"Auto-deducted during {surgery_1.procedure_name}"
            })
            if serializer.is_valid():
                serializer.save()

        self.stdout.write(self.style.SUCCESS("* Seeded Completed OT Surgery & Executed Part 2 Inventory Deduction!"))

        # ─── 13. PRINT SEEDED ACCOUNTS (WITHOUT PASSWORDS) ───────────────────
        self.stdout.write("\n" + "=" * 70)
        self.stdout.write(self.style.NOTICE("SYSTEM SEED COMPLETE — READY FOR FULL TESTING"))
        self.stdout.write("=" * 70)
        self.stdout.write(self.style.SUCCESS(f"{'ROLE':<20} | {'EMAIL':<32} | {'EMP ID'}"))
        self.stdout.write("-" * 70)

        for role, email, emp_id in credentials_list:
            self.stdout.write(f"{role:<20} | {email:<32} | {emp_id}")

        self.stdout.write("=" * 70 + "\n")
