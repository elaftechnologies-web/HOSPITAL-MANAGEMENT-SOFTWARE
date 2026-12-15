"""
Management command to seed realistic dummy staff, doctors, nurses, pharmacists, lab techs, and HR personnel into the Hospital Management System.

Usage:
    python manage.py seed_dummy_staff
"""
import os
import uuid
import random
from datetime import date, timedelta
from django.conf import settings
from django.core.management.base import BaseCommand, CommandError
from django.utils import timezone

from apps.authentication.models import User, Role, UserRole
from apps.staff.models import Department, Specialization, Staff, DoctorFee, Shift, StaffAttendance


class Command(BaseCommand):
    help = 'Seeds realistic dummy staff members across all medical and administrative departments.'

    def handle(self, *args, **options):
        demo_password = os.environ.get('DEMO_PASSWORD', '')
        if not demo_password:
            raise CommandError('DEMO_PASSWORD must be set before seeding dummy staff.')
        self.stdout.write(self.style.NOTICE("Starting dummy staff seeding..."))

        # 1. Seed or Get Departments
        dept_data = [
            {'code': 'CARD', 'name': 'Cardiology', 'floor': '3rd Floor', 'phone_extension': '301'},
            {'code': 'NEUR', 'name': 'Neurology', 'floor': '4th Floor', 'phone_extension': '401'},
            {'code': 'ORTH', 'name': 'Orthopedics', 'floor': '2nd Floor', 'phone_extension': '201'},
            {'code': 'PEDS', 'name': 'Pediatrics', 'floor': '1st Floor', 'phone_extension': '101'},
            {'code': 'SURG', 'name': 'General Surgery', 'floor': '5th Floor', 'phone_extension': '501'},
            {'code': 'OBGY', 'name': 'Obstetrics & Gynecology', 'floor': '2nd Floor', 'phone_extension': '202'},
            {'code': 'ICU',  'name': 'Intensive Care Unit (ICU)', 'floor': '3rd Floor ICU', 'phone_extension': '330'},
            {'code': 'ER',   'name': 'Emergency Department', 'floor': 'Ground Floor ER', 'phone_extension': '100'},
            {'code': 'LAB',  'name': 'Pathology & Diagnostics Lab', 'floor': 'Basement Lab', 'phone_extension': '050'},
            {'code': 'PHARM','name': 'Pharmacy', 'floor': 'Ground Floor', 'phone_extension': '020'},
            {'code': 'RAD',  'name': 'Radiology & Imaging', 'floor': 'Ground Floor Rad', 'phone_extension': '040'},
            {'code': 'NURS', 'name': 'Nursing Services', 'floor': 'All Wards', 'phone_extension': '220'},
            {'code': 'FD',   'name': 'Front Desk & Reception', 'floor': 'Main Entrance', 'phone_extension': '001'},
            {'code': 'HR',   'name': 'Human Resources & Admin', 'floor': '6th Floor', 'phone_extension': '601'},
            {'code': 'FIN',  'name': 'Finance & Billing', 'floor': 'Ground Floor', 'phone_extension': '010'},
        ]

        departments = {}
        for d in dept_data:
            dept_obj, _ = Department.objects.get_or_create(
                code=d['code'],
                defaults={
                    'name': d['name'],
                    'floor': d['floor'],
                    'phone_extension': d['phone_extension'],
                    'description': f"{d['name']} department of {settings.APP_NAME}."
                }
            )
            departments[d['code']] = dept_obj

        self.stdout.write(self.style.SUCCESS(f"* Checked/Created {len(departments)} departments."))

        # 2. Seed Specializations
        spec_data = [
            ('Interventional Cardiology', departments['CARD']),
            ('Electrophysiology', departments['CARD']),
            ('Pediatric Neurology', departments['NEUR']),
            ('Neurosurgery', departments['NEUR']),
            ('Joint Replacement & Arthroscopy', departments['ORTH']),
            ('Trauma & Fracture Surgery', departments['ORTH']),
            ('Pediatric Surgery', departments['PEDS']),
            ('Laparoscopic General Surgery', departments['SURG']),
            ('High-Risk Obstetrics', departments['OBGY']),
            ('Critical Care Specialist', departments['ICU']),
            ('Emergency Medicine Specialist', departments['ER']),
            ('Clinical Pathology', departments['LAB']),
            ('Diagnostic Radiology', departments['RAD']),
            ('Clinical Pharmacy', departments['PHARM']),
        ]

        specializations = {}
        for name, dept in spec_data:
            spec_obj, _ = Specialization.objects.get_or_create(
                name=name,
                defaults={'department': dept}
            )
            specializations[name] = spec_obj

        # 3. Staff List to Seed
        dummy_staff_list = [
            # Doctors / Consultants
            {
                'email': 'sarah.jenkins@medcare.com',
                'first_name': 'Sarah',
                'last_name': 'Jenkins',
                'phone': '+923001112201',
                'role': Role.DOCTOR,
                'emp_id': 'EMP-1001',
                'dept': departments['CARD'],
                'designation': 'consultant',
                'spec': specializations.get('Interventional Cardiology'),
                'qual': 'MBBS, FCPS (Cardiology), FACC',
                'exp': 14,
                'pmdc': '14205-P',
                'fee': 2500,
                'blood': 'A+'
            },
            {
                'email': 'bilal.chaudhry@medcare.com',
                'first_name': 'Bilal',
                'last_name': 'Chaudhry',
                'phone': '+923001112202',
                'role': Role.DOCTOR,
                'emp_id': 'EMP-1002',
                'dept': departments['CARD'],
                'designation': 'specialist',
                'spec': specializations.get('Electrophysiology'),
                'qual': 'MBBS, MD Cardiology',
                'exp': 8,
                'pmdc': '18492-P',
                'fee': 2000,
                'blood': 'B+'
            },
            {
                'email': 'tariq.mahmood@medcare.com',
                'first_name': 'Tariq',
                'last_name': 'Mahmood',
                'phone': '+923001112203',
                'role': Role.DOCTOR,
                'emp_id': 'EMP-1003',
                'dept': departments['NEUR'],
                'designation': 'consultant',
                'spec': specializations.get('Neurosurgery'),
                'qual': 'MBBS, FRCS (Neuro), Fellowship USA',
                'exp': 18,
                'pmdc': '09812-P',
                'fee': 3000,
                'blood': 'O+'
            },
            {
                'email': 'ayesha.siddiqui@medcare.com',
                'first_name': 'Ayesha',
                'last_name': 'Siddiqui',
                'phone': '+923001112204',
                'role': Role.DOCTOR,
                'emp_id': 'EMP-1004',
                'dept': departments['NEUR'],
                'designation': 'specialist',
                'spec': specializations.get('Pediatric Neurology'),
                'qual': 'MBBS, FCPS Neurology',
                'exp': 9,
                'pmdc': '21094-P',
                'fee': 2200,
                'blood': 'AB+'
            },
            {
                'email': 'hamza.farooq@medcare.com',
                'first_name': 'Hamza',
                'last_name': 'Farooq',
                'phone': '+923001112205',
                'role': Role.DOCTOR,
                'emp_id': 'EMP-1005',
                'dept': departments['ORTH'],
                'designation': 'consultant',
                'spec': specializations.get('Joint Replacement & Arthroscopy'),
                'qual': 'MBBS, MS Orthopedics, Fellowship UK',
                'exp': 15,
                'pmdc': '11054-P',
                'fee': 2800,
                'blood': 'B-'
            },
            {
                'email': 'zainab.malik@medcare.com',
                'first_name': 'Zainab',
                'last_name': 'Malik',
                'phone': '+923001112206',
                'role': Role.DOCTOR,
                'emp_id': 'EMP-1006',
                'dept': departments['PEDS'],
                'designation': 'consultant',
                'spec': specializations.get('Pediatric Surgery'),
                'qual': 'MBBS, DCH, FCPS Pediatrics',
                'exp': 12,
                'pmdc': '16402-P',
                'fee': 2000,
                'blood': 'O-'
            },
            {
                'email': 'kamran.ahmed@medcare.com',
                'first_name': 'Kamran',
                'last_name': 'Ahmed',
                'phone': '+923001112207',
                'role': Role.DOCTOR,
                'emp_id': 'EMP-1007',
                'dept': departments['SURG'],
                'designation': 'consultant',
                'spec': specializations.get('Laparoscopic General Surgery'),
                'qual': 'MBBS, FRCS (Edin), FACS',
                'exp': 16,
                'pmdc': '10942-P',
                'fee': 2500,
                'blood': 'A+'
            },
            {
                'email': 'rabia.basri@medcare.com',
                'first_name': 'Rabia',
                'last_name': 'Basri',
                'phone': '+923001112208',
                'role': Role.DOCTOR,
                'emp_id': 'EMP-1008',
                'dept': departments['OBGY'],
                'designation': 'consultant',
                'spec': specializations.get('High-Risk Obstetrics'),
                'qual': 'MBBS, MRCOG (UK), FCPS',
                'exp': 13,
                'pmdc': '15982-P',
                'fee': 2400,
                'blood': 'B+'
            },
            {
                'email': 'salman.raza@medcare.com',
                'first_name': 'Salman',
                'last_name': 'Raza',
                'phone': '+923001112209',
                'role': Role.DOCTOR,
                'emp_id': 'EMP-1009',
                'dept': departments['ICU'],
                'designation': 'specialist',
                'spec': specializations.get('Critical Care Specialist'),
                'qual': 'MBBS, EDIC (Europe), Critical Care Cert',
                'exp': 10,
                'pmdc': '19842-P',
                'fee': 3000,
                'blood': 'A-'
            },
            {
                'email': 'asad.khan@medcare.com',
                'first_name': 'Asad',
                'last_name': 'Khan',
                'phone': '+923001112210',
                'role': Role.DOCTOR,
                'emp_id': 'EMP-1010',
                'dept': departments['ER'],
                'designation': 'specialist',
                'spec': specializations.get('Emergency Medicine Specialist'),
                'qual': 'MBBS, MCEM (UK), Trauma Specialist',
                'exp': 11,
                'pmdc': '17654-P',
                'fee': 2000,
                'blood': 'O+'
            },
            {
                'email': 'mansoor.radiology@medcare.com',
                'first_name': 'Mansoor',
                'last_name': 'Ahmed',
                'phone': '+923001112211',
                'role': Role.DOCTOR,
                'emp_id': 'EMP-1011',
                'dept': departments['RAD'],
                'designation': 'radiologist',
                'spec': specializations.get('Diagnostic Radiology'),
                'qual': 'MBBS, DMRD, FCPS Radiology',
                'exp': 12,
                'pmdc': '13890-P',
                'fee': 1800,
                'blood': 'AB-'
            },

            # Nursing Staff
            {
                'email': 'emily.watson@medcare.com',
                'first_name': 'Emily',
                'last_name': 'Watson',
                'phone': '+923001112212',
                'role': Role.NURSE,
                'emp_id': 'EMP-2001',
                'dept': departments['NURS'],
                'designation': 'head_nurse',
                'qual': 'BSc Nursing, MSN Leadership',
                'exp': 11,
                'blood': 'A+'
            },
            {
                'email': 'saira.bano@medcare.com',
                'first_name': 'Saira',
                'last_name': 'Bano',
                'phone': '+923001112213',
                'role': Role.NURSE,
                'emp_id': 'EMP-2002',
                'dept': departments['ER'],
                'designation': 'nurse',
                'qual': 'General Nursing & Midwifery, ACLS Certified',
                'exp': 6,
                'blood': 'O+'
            },
            {
                'email': 'hina.shah@medcare.com',
                'first_name': 'Hina',
                'last_name': 'Shah',
                'phone': '+923001112214',
                'role': Role.NURSE,
                'emp_id': 'EMP-2003',
                'dept': departments['ICU'],
                'designation': 'nurse',
                'qual': 'BSc Nursing, Critical Care Cert',
                'exp': 7,
                'blood': 'B+'
            },

            # Pharmacists
            {
                'email': 'david.miller@medcare.com',
                'first_name': 'David',
                'last_name': 'Miller',
                'phone': '+923001112215',
                'role': Role.PHARMACIST,
                'emp_id': 'EMP-3001',
                'dept': departments['PHARM'],
                'designation': 'pharmacist',
                'qual': 'Pharm.D, Registered Pharmacist',
                'exp': 9,
                'blood': 'A+'
            },
            {
                'email': 'sana.tariq@medcare.com',
                'first_name': 'Sana',
                'last_name': 'Tariq',
                'phone': '+923001112216',
                'role': Role.PHARMACIST,
                'emp_id': 'EMP-3002',
                'dept': departments['PHARM'],
                'designation': 'pharmacist',
                'qual': 'Pharm.D, M.Phil Pharmacology',
                'exp': 5,
                'blood': 'O+'
            },

            # Lab Technicians
            {
                'email': 'muhammad.ali.lab@medcare.com',
                'first_name': 'Muhammad',
                'last_name': 'Ali',
                'phone': '+923001112217',
                'role': Role.LAB_TECHNICIAN,
                'emp_id': 'EMP-4001',
                'dept': departments['LAB'],
                'designation': 'lab_tech',
                'qual': 'BS Medical Lab Technology (MLT)',
                'exp': 8,
                'blood': 'B+'
            },
            {
                'email': 'nida.khan.lab@medcare.com',
                'first_name': 'Nida',
                'last_name': 'Khan',
                'phone': '+923001112218',
                'role': Role.LAB_TECHNICIAN,
                'emp_id': 'EMP-4002',
                'dept': departments['LAB'],
                'designation': 'lab_tech',
                'qual': 'BS Hematology & Blood Transfusion',
                'exp': 4,
                'blood': 'A-'
            },

            # Reception & Front Desk
            {
                'email': 'robert.vance@medcare.com',
                'first_name': 'Robert',
                'last_name': 'Vance',
                'phone': '+923001112219',
                'role': Role.RECEPTIONIST,
                'emp_id': 'EMP-5001',
                'dept': departments['FD'],
                'designation': 'receptionist',
                'qual': 'BS Public Administration',
                'exp': 6,
                'blood': 'O+'
            },
            {
                'email': 'sadia.parveen@medcare.com',
                'first_name': 'Sadia',
                'last_name': 'Parveen',
                'phone': '+923001112220',
                'role': Role.RECEPTIONIST,
                'emp_id': 'EMP-5002',
                'dept': departments['FD'],
                'designation': 'receptionist',
                'qual': 'BA Healthcare Frontline Support',
                'exp': 4,
                'blood': 'A+'
            },

            # HR & Finance
            {
                'email': 'farhan.hr@medcare.com',
                'first_name': 'Farhan',
                'last_name': 'Qureshi',
                'phone': '+923001112221',
                'role': Role.HR_OFFICER,
                'emp_id': 'EMP-6001',
                'dept': departments['HR'],
                'designation': 'hr',
                'qual': 'MBA Human Resource Management',
                'exp': 10,
                'blood': 'B+'
            },
            {
                'email': 'zohaib.fin@medcare.com',
                'first_name': 'Zohaib',
                'last_name': 'Hassan',
                'phone': '+923001112222',
                'role': Role.ACCOUNTANT,
                'emp_id': 'EMP-6002',
                'dept': departments['FIN'],
                'designation': 'accountant',
                'qual': 'ACCA, M.Com Finance',
                'exp': 9,
                'blood': 'O+'
            },
        ]

        created_count = 0
        updated_count = 0

        for s in dummy_staff_list:
            user, created = User.objects.get_or_create(
                email=s['email'],
                defaults={
                    'first_name': s['first_name'],
                    'last_name': s['last_name'],
                    'phone': s['phone'],
                    'is_staff': True,
                    'is_active': True,
                }
            )
            if created:
                user.set_password(demo_password)
                user.save()
                created_count += 1
            else:
                user.is_staff = True
                user.save()
                updated_count += 1

            # Role assignment
            role_obj, _ = Role.objects.get_or_create(name=s['role'], defaults={'description': f"{s['role']} role"})
            UserRole.objects.get_or_create(user=user, role=role_obj, defaults={'department': s['dept'], 'is_primary': True})

            staff_profile, _ = Staff.objects.get_or_create(
                user=user,
                defaults={
                    'employee_id': s['emp_id'],
                    'department': s['dept'],
                    'designation': s['designation'],
                    'specialization': s.get('spec'),
                    'qualification': s['qual'],
                    'experience_years': s['exp'],
                    'pmdc_no': s.get('pmdc', ''),
                    'license_no': f"LIC-{s['emp_id']}",
                    'joining_date': date.today() - timedelta(days=365 * s['exp']),
                    'office_phone': s['phone'],
                    'blood_group': s['blood'],
                }
            )

            # Doctor Fee
            if s['role'] == Role.DOCTOR and 'fee' in s:
                DoctorFee.objects.get_or_create(
                    doctor=staff_profile,
                    defaults={
                        'consultation_fee': s['fee'],
                        'followup_fee': round(s['fee'] * 0.6),
                        'emergency_fee': round(s['fee'] * 1.5),
                    }
                )

        # 4. Seed Today's Staff Attendance Logs
        today = timezone.now().date()
        all_staff = Staff.objects.select_related('user').all()
        attendance_count = 0

        for staff in all_staff:
            try:
                if not StaffAttendance.objects.filter(staff=staff, date=today).exists():
                    StaffAttendance.objects.create(
                        staff=staff,
                        date=today,
                        status=random.choice(['present', 'present', 'present', 'late', 'on_leave']),
                        check_in=timezone.now() - timedelta(hours=random.randint(4, 8)),
                        check_out=timezone.now() if random.random() > 0.4 else None,
                        hours_worked=8.0,
                        notes='Automated shift logging'
                    )
                    attendance_count += 1
            except Exception:
                pass

        self.stdout.write(self.style.SUCCESS(f"\nSuccessfully seeded staff database!"))
        self.stdout.write(self.style.SUCCESS(f"  * {created_count} User accounts created ({updated_count} existing verified)"))
        self.stdout.write(self.style.SUCCESS(f"  * {all_staff.count()} Staff profiles active across 15 Departments"))
        self.stdout.write(self.style.SUCCESS(f"  * {attendance_count} Staff Attendance logs recorded for today."))
