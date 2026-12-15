"""
Management command: seed_dummy_doctors
Usage: python manage.py seed_dummy_doctors
Creates 5 realistic doctor accounts with Staff profiles, DoctorFee, and weekly schedules.
"""
from django.core.management.base import BaseCommand
from django.db import transaction
import datetime

DOCTORS = [
    {
        "first_name": "Ayesha", "last_name": "Siddiqui",
        "email": "ayesha.siddiqui@medcare.pk",
        "password": "Doctor@1234", "employee_id": "EMP-DOC-001",
        "designation": "consultant", "employment_type": "full_time",
        "qualification": "MBBS, FCPS (Gynecology)", "experience_years": 12,
        "pmdc_no": "PMDC-78234", "blood_group": "B+", "joining_date": "2018-03-15",
        "bio": "Senior Consultant Gynecologist with 12 years of clinical experience in obstetrics and women health.",
        "department_name": "Gynecology & Obstetrics", "specialization_name": "Gynecology",
        "consultation_fee": 1500, "followup_fee": 800,
        "schedule_days": [0, 1, 2, 3, 4], "start_time": "09:00", "end_time": "14:00",
    },
    {
        "first_name": "Kamran", "last_name": "Akhtar",
        "email": "kamran.akhtar@medcare.pk",
        "password": "Doctor@1234", "employee_id": "EMP-DOC-002",
        "designation": "specialist", "employment_type": "full_time",
        "qualification": "MBBS, MD (Cardiology)", "experience_years": 18,
        "pmdc_no": "PMDC-45120", "blood_group": "O+", "joining_date": "2015-07-01",
        "bio": "Interventional Cardiologist specializing in coronary artery disease and heart failure.",
        "department_name": "Cardiology", "specialization_name": "Cardiology",
        "consultation_fee": 2500, "followup_fee": 1200,
        "schedule_days": [0, 2, 4], "start_time": "10:00", "end_time": "15:00",
    },
    {
        "first_name": "Bilal", "last_name": "Hussain",
        "email": "bilal.hussain@medcare.pk",
        "password": "Doctor@1234", "employee_id": "EMP-DOC-003",
        "designation": "consultant", "employment_type": "full_time",
        "qualification": "MBBS, FCPS (Internal Medicine)", "experience_years": 9,
        "pmdc_no": "PMDC-61045", "blood_group": "A+", "joining_date": "2020-01-10",
        "bio": "General Physician with expertise in diabetes management and hypertension.",
        "department_name": "General Medicine", "specialization_name": "General Medicine",
        "consultation_fee": 1000, "followup_fee": 500,
        "schedule_days": [0, 1, 2, 3, 4, 5], "start_time": "08:00", "end_time": "13:00",
    },
    {
        "first_name": "Fatima", "last_name": "Malik",
        "email": "fatima.malik@medcare.pk",
        "password": "Doctor@1234", "employee_id": "EMP-DOC-004",
        "designation": "specialist", "employment_type": "full_time",
        "qualification": "MBBS, FCPS (Pediatrics)", "experience_years": 7,
        "pmdc_no": "PMDC-90234", "blood_group": "AB+", "joining_date": "2021-06-01",
        "bio": "Pediatric specialist focusing on child development, vaccinations, and neonatal care.",
        "department_name": "Pediatrics", "specialization_name": "Pediatrics",
        "consultation_fee": 1200, "followup_fee": 600,
        "schedule_days": [0, 1, 3, 4], "start_time": "09:30", "end_time": "14:30",
    },
    {
        "first_name": "Usman", "last_name": "Farooq",
        "email": "usman.farooq@medcare.pk",
        "password": "Doctor@1234", "employee_id": "EMP-DOC-005",
        "designation": "consultant", "employment_type": "full_time",
        "qualification": "MBBS, MS (Orthopedics)", "experience_years": 15,
        "pmdc_no": "PMDC-33871", "blood_group": "O-", "joining_date": "2016-09-20",
        "bio": "Orthopedic surgeon specializing in joint replacement, sports injuries, and spine disorders.",
        "department_name": "Orthopedics", "specialization_name": "Orthopedics",
        "consultation_fee": 2000, "followup_fee": 1000,
        "schedule_days": [1, 2, 3, 4], "start_time": "11:00", "end_time": "16:00",
    },
]


class Command(BaseCommand):
    help = "Seeds 5 realistic dummy doctor accounts with Staff profiles, fees, and schedules."

    def handle(self, *args, **options):
        from apps.authentication.models import User, Role, UserRole
        from apps.staff.models import Staff, Department, Specialization, DoctorFee, DoctorSchedule

        # Get or create the DOCTOR role
        doctor_role, _ = Role.objects.get_or_create(
            name="DOCTOR",
            defaults={"description": "Attending Doctor / Consultant"}
        )

        created_count = 0
        skipped_count = 0

        with transaction.atomic():
            for doc in DOCTORS:
                self.stdout.write(f"  Processing Dr. {doc['first_name']} {doc['last_name']}...")

                # 1. Department
                dept_code_base = doc["department_name"].replace(" ", "").replace("&", "")[:6].upper()
                dept_code = dept_code_base + str(Department.objects.count() + 1)
                dept, dept_created = Department.objects.get_or_create(
                    name=doc["department_name"],
                    defaults={"code": dept_code, "description": f"{doc['department_name']} OPD", "is_active": True},
                )
                if dept_created:
                    self.stdout.write(self.style.SUCCESS(f"    Created department: {dept.name}"))

                # 2. Specialization
                spec, _ = Specialization.objects.get_or_create(
                    name=doc["specialization_name"],
                    defaults={"department": dept}
                )

                # 3. User — email is the unique identifier
                if User.objects.filter(email=doc["email"]).exists():
                    self.stdout.write(self.style.WARNING(f"    Skipping {doc['email']} -- already exists"))
                    skipped_count += 1
                    continue

                user = User.objects.create_user(
                    email=doc["email"],
                    password=doc["password"],
                    first_name=doc["first_name"],
                    last_name=doc["last_name"],
                    is_active=True,
                )

                # 4. Assign DOCTOR role via UserRole
                UserRole.objects.get_or_create(user=user, role=doctor_role, defaults={"is_primary": True})

                # 5. Staff profile
                staff = Staff.objects.create(
                    user=user,
                    employee_id=doc["employee_id"],
                    department=dept,
                    specialization=spec,
                    designation=doc["designation"],
                    qualification=doc["qualification"],
                    experience_years=doc["experience_years"],
                    pmdc_no=doc["pmdc_no"],
                    employment_type=doc["employment_type"],
                    joining_date=datetime.date.fromisoformat(doc["joining_date"]),
                    blood_group=doc["blood_group"],
                    bio=doc["bio"],
                    is_active=True,
                )

                # 6. DoctorFee
                DoctorFee.objects.create(
                    doctor=staff,
                    consultation_fee=doc["consultation_fee"],
                    followup_fee=doc["followup_fee"],
                    emergency_fee=doc["consultation_fee"] * 2,
                )

                # 7. DoctorSchedule
                sh, sm = [int(x) for x in doc["start_time"].split(":")]
                eh, em = [int(x) for x in doc["end_time"].split(":")]
                for day in doc["schedule_days"]:
                    DoctorSchedule.objects.get_or_create(
                        doctor=staff, day_of_week=day,
                        defaults={
                            "start_time": datetime.time(sh, sm),
                            "end_time": datetime.time(eh, em),
                            "slot_duration_mins": 15,
                            "max_patients": 20,
                            "is_active": True,
                        }
                    )

                self.stdout.write(self.style.SUCCESS(
                    f"    Created Dr. {doc['first_name']} {doc['last_name']} "
                    f"({dept.name}) -- fee Rs.{doc['consultation_fee']}"
                ))
                created_count += 1

        self.stdout.write("")
        self.stdout.write(self.style.SUCCESS(
            f"Done! {created_count} doctor(s) created, {skipped_count} skipped."
        ))
        self.stdout.write("")
        self.stdout.write("Login credentials (all use email as username):")
        self.stdout.write("  Password for all: Doctor@1234")
        self.stdout.write("")
        for doc in DOCTORS:
            self.stdout.write(f"  {doc['email']:35s}  Dr. {doc['first_name']} {doc['last_name']} ({doc['department_name']})")
