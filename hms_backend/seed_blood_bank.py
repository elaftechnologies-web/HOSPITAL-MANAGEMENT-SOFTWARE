import os
import django
from datetime import timedelta
from django.utils import timezone

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings.development')
django.setup()

from apps.blood_bank.models import BloodDonor, BloodBag, BloodIssueRequest, BloodIssue
from apps.patients.models import Patient
from apps.authentication.models import User

def seed_blood_bank():
    print("Seeding Blood Bank data...")

    # Fetch admin user
    superadmin = User.objects.filter(email='superadmin@medcare.com').first()

    # 1. Seed Donors
    donors_data = [
        {'full_name': 'Usman Farooq', 'age': 31, 'gender': 'Male', 'cnic': '35202-1234567-1', 'phone': '+923001112233', 'blood_group': 'O+', 'hemoglobin_level': 14.5, 'last_donation_date': timezone.now().date() - timedelta(days=120)},
        {'full_name': 'Kamran Ali', 'age': 28, 'gender': 'Male', 'cnic': '35202-9876543-2', 'phone': '+923004445566', 'blood_group': 'B+', 'hemoglobin_level': 13.8, 'last_donation_date': timezone.now().date() - timedelta(days=95)},
        {'full_name': 'Dr. Tariq Doctor', 'age': 45, 'gender': 'Male', 'cnic': '35201-5554433-3', 'phone': '+923007778899', 'blood_group': 'A+', 'hemoglobin_level': 15.2, 'last_donation_date': timezone.now().date() - timedelta(days=40)}, # Recent donor!
        {'full_name': 'Fatima Zehra', 'age': 26, 'gender': 'Female', 'cnic': '35202-6667788-4', 'phone': '+923002223344', 'blood_group': 'AB+', 'hemoglobin_level': 12.8, 'last_donation_date': timezone.now().date() - timedelta(days=150)},
        {'full_name': 'Bilal Ahmed', 'age': 34, 'gender': 'Male', 'cnic': '35202-1112233-5', 'phone': '+923003334455', 'blood_group': 'O-', 'hemoglobin_level': 14.1, 'last_donation_date': timezone.now().date() - timedelta(days=110)},
        {'full_name': 'Zubair Raza', 'age': 29, 'gender': 'Male', 'cnic': '35202-4445566-6', 'phone': '+923005556677', 'blood_group': 'A-', 'hemoglobin_level': 13.9, 'last_donation_date': timezone.now().date() - timedelta(days=180)},
        {'full_name': 'Ayesha Malik', 'age': 24, 'gender': 'Female', 'cnic': '35202-7778899-7', 'phone': '+923008889900', 'blood_group': 'B-', 'hemoglobin_level': 13.1, 'last_donation_date': timezone.now().date() - timedelta(days=100)},
        {'full_name': 'Hassan Shah', 'age': 38, 'gender': 'Male', 'cnic': '35202-8889911-8', 'phone': '+923009990011', 'blood_group': 'AB-', 'hemoglobin_level': 14.8, 'last_donation_date': timezone.now().date() - timedelta(days=200)},
    ]

    donors = []
    for d in donors_data:
        donor, created = BloodDonor.objects.get_or_create(
            phone=d['phone'],
            defaults={**d, 'created_by': superadmin}
        )
        donors.append(donor)
    print(f"Total Donors created/verified: {len(donors)}")

    # 2. Seed Blood Bags
    component_types = ['PACKED_RED_CELLS', 'WHOLE_BLOOD', 'FRESH_FROZEN_PLASMA', 'PLATELETS']
    blood_groups = ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-']

    bag_count = 0
    for donor in donors:
        # Create 2-3 bags for each donor
        for comp in ['PACKED_RED_CELLS', 'WHOLE_BLOOD']:
            coll_dt = timezone.now() - timedelta(days=int(donor.id) * 3)
            bag = BloodBag.objects.create(
                donor=donor,
                blood_group=donor.blood_group,
                component_type=comp,
                collection_date=coll_dt,
                hiv_status='NEGATIVE',
                hepatitis_b_status='NEGATIVE',
                hepatitis_c_status='NEGATIVE',
                syphilis_status='NEGATIVE',
                status='AVAILABLE',
                collected_by=superadmin
            )
            bag_count += 1

    # Add extra bags for rare groups to ensure stock grid is full
    for bg in blood_groups:
        bag = BloodBag.objects.create(
            donor=donors[0],
            blood_group=bg,
            component_type='PACKED_RED_CELLS',
            collection_date=timezone.now() - timedelta(days=2),
            hiv_status='NEGATIVE',
            hepatitis_b_status='NEGATIVE',
            hepatitis_c_status='NEGATIVE',
            syphilis_status='NEGATIVE',
            status='AVAILABLE',
            collected_by=superadmin
        )
        bag_count += 1

    # Add one pending screening bag
    pending_bag = BloodBag.objects.create(
        donor=donors[1],
        blood_group='O+',
        component_type='WHOLE_BLOOD',
        collection_date=timezone.now(),
        hiv_status='PENDING',
        hepatitis_b_status='PENDING',
        hepatitis_c_status='PENDING',
        syphilis_status='PENDING',
        status='PENDING_SCREENING',
        collected_by=superadmin
    )
    bag_count += 1

    print(f"Total Blood Bags created: {bag_count}")

    # 3. Seed Blood Issue Requests
    patients = Patient.objects.all()[:5]
    if patients:
        p1 = patients[0]
        p2 = patients[1] if len(patients) > 1 else p1

        req1, _ = BloodIssueRequest.objects.get_or_create(
            patient=p1,
            defaults={
                'patient_blood_group': p1.blood_group or 'O+',
                'ward_bed': 'Ward A / Bed 104',
                'referring_doctor_name': 'Dr. Sarah Khan (Consultant Hematologist)',
                'diagnosis_reason': 'Severe anemia post elective surgery requiring immediate blood transfusion',
                'component_type_needed': 'PACKED_RED_CELLS',
                'quantity_needed': 1,
                'urgency_level': 'EMERGENCY',
                'status': 'REQUESTED',
                'requested_by': superadmin
            }
        )

        req2, _ = BloodIssueRequest.objects.get_or_create(
            patient=p2,
            defaults={
                'patient_blood_group': p2.blood_group or 'B+',
                'ward_bed': 'ICU / Bed 02',
                'referring_doctor_name': 'Dr. Tariq Physician (Internal Medicine)',
                'diagnosis_reason': 'Trauma blood loss management',
                'component_type_needed': 'WHOLE_BLOOD',
                'quantity_needed': 2,
                'urgency_level': 'ROUTINE',
                'status': 'REQUESTED',
                'requested_by': superadmin
            }
        )
        print("Blood Issue Requests seeded successfully!")

        # 4. Process one Issue for testing
        avail_bag = BloodBag.objects.filter(blood_group=req2.patient_blood_group, status='AVAILABLE').first()
        if avail_bag:
            issue = BloodIssue.objects.create(
                issue_request=req2,
                blood_bag=avail_bag,
                crossmatch_result='COMPATIBLE',
                crossmatched_by=superadmin,
                crossmatch_datetime=timezone.now(),
                quantity_issued=1,
                issued_by=superadmin
            )
            print(f"Sample Blood Issue processed: Bag {avail_bag.bag_id} -> Patient {req2.patient.full_name}")

    print("Blood Bank seeding complete!")

if __name__ == '__main__':
    seed_blood_bank()
