"""
Default Report Format Configurations & Available Schema Fields
for every printable report document in HMS System.
"""

REPORT_TYPES = [
    ('LAB_REPORT', 'Lab / Blood Test Report'),
    ('BLOOD_BANK_REPORT', 'Blood Bank Issue / Donation Report'),
    ('RADIOLOGY_REPORT', 'Radiology & Imaging Report'),
    ('DISCHARGE_SUMMARY', 'Discharge Summary'),
    ('INVOICE', 'Billing Invoice / Receipt'),
    ('PHARMACY_SALE_RECEIPT', 'Pharmacy POS Sale Receipt'),
    ('PRESCRIPTION', 'OPD Prescription Slip'),
    ('PATIENT_SLIP', 'Patient Final Slip (OPD)'),
    ('STAFF_ID_CARD', 'Staff Official ID Card'),
    ('OPD_TOKEN_RECEIPT', 'OPD Token & Fee Receipt'),
]

DEFAULT_HEADER = {
    'show_header': True,
    'hospital_name': 'HMS System',
    'tagline': 'Excellence in Healthcare & Diagnostics',
    'address': 'Main Boulevard, Healthcare District, Medical City',
    'phone': '+92 (042) 111-MEDCARE / +92 300 1234567',
    'email': 'info@medcarehospital.com | www.medcarehospital.com',
    'logo_url': 'https://images.unsplash.com/photo-1516549655169-df83a0774514?w=200&auto=format&fit=crop&q=80',
    'logo_position': 'left',  # 'left' | 'center' | 'right'
    'logo_width': 70,         # px / pt width
    'border_color': '#1e40af',
    'border_style': 'solid',   # 'solid' | 'double' | 'none'
}

DEFAULT_BARCODE = {
    'enabled': True,
    'type': 'code128',        # 'code128' | 'qr'
    'position': 'top_right',   # 'top_right' | 'top_left' | 'bottom_right' | 'bottom_left'
    'data_field': 'report_id', # 'report_id' | 'sample_id' | 'patient_id' | 'verification_url'
}

DEFAULT_FOOTER = {
    'custom_text': 'For online verification and electronic reports, scan QR code or visit portal.',
    'disclaimer_text': 'This is a computer-generated diagnostic report verified by authorized medical professionals. No manual signature required if digitally validated.',
    'show_signatures': True,
    'signature_blocks': [
        {'id': 'tech', 'label': 'Prepared By (Technician)', 'enabled': True},
        {'id': 'pathologist', 'label': 'Verified By (Pathologist / Radiologist)', 'enabled': True},
        {'id': 'consultant', 'label': 'Attending Consultant / Specialist', 'enabled': True},
    ]
}

DEFAULT_STYLING = {
    'primary_color': '#1e40af',  # Navy Deep Blue
    'accent_color': '#0284c7',   # Cerulean Blue
    'text_color': '#0f172a',     # Dark Slate Text
    'header_font': 'Helvetica-Bold',
    'body_font': 'Helvetica',
    'font_size': 10,
    'page_orientation': 'portrait',
    'paper_size': 'A4',
}

# Available schema fields for each report type
REPORT_FIELDS_SCHEMA = {
    'LAB_REPORT': [
        {'key': 'patient_name', 'label': 'Patient Name', 'visible': True, 'order': 1},
        {'key': 'patient_id', 'label': 'Patient MRN / ID', 'visible': True, 'order': 2},
        {'key': 'age_gender', 'label': 'Age / Gender', 'visible': True, 'order': 3},
        {'key': 'sample_id', 'label': 'Sample / Specimen Barcode', 'visible': True, 'order': 4},
        {'key': 'sample_type', 'label': 'Sample Type / Matrix', 'visible': True, 'order': 5},
        {'key': 'collection_time', 'label': 'Sample Collection Date & Time', 'visible': True, 'order': 6},
        {'key': 'reporting_time', 'label': 'Reported Date & Time', 'visible': True, 'order': 7},
        {'key': 'referred_by', 'label': 'Referred Doctor / Consultant', 'visible': True, 'order': 8},
        {'key': 'test_name', 'label': 'Diagnostic Test Name', 'visible': True, 'order': 9},
        {'key': 'test_category', 'label': 'Department / Category', 'visible': True, 'order': 10},
        {'key': 'result_value', 'label': 'Observed Result Value', 'visible': True, 'order': 11},
        {'key': 'unit', 'label': 'Measurement Unit', 'visible': True, 'order': 12},
        {'key': 'reference_range', 'label': 'Reference Normal Range', 'visible': True, 'order': 13},
        {'key': 'status_flag', 'label': 'Abnormal Flag (HIGH/LOW/NORMAL)', 'visible': True, 'order': 14},
        {'key': 'clinical_notes', 'label': 'Clinical Notes & Observations', 'visible': True, 'order': 15},
    ],
    'BLOOD_BANK_REPORT': [
        {'key': 'patient_name', 'label': 'Recipient / Donor Name', 'visible': True, 'order': 1},
        {'key': 'patient_id', 'label': 'MRN / Registration ID', 'visible': True, 'order': 2},
        {'key': 'blood_group', 'label': 'ABO & Rh Blood Group', 'visible': True, 'order': 3},
        {'key': 'bag_number', 'label': 'Blood Bag / Unit Number', 'visible': True, 'order': 4},
        {'key': 'component_type', 'label': 'Component Type (PRBC/FFP/Platelets)', 'visible': True, 'order': 5},
        {'key': 'crossmatch_result', 'label': 'Compatibility / Crossmatch Result', 'visible': True, 'order': 6},
        {'key': 'expiry_date', 'label': 'Unit Expiry Date', 'visible': True, 'order': 7},
        {'key': 'issue_date', 'label': 'Issue Date & Time', 'visible': True, 'order': 8},
        {'key': 'issued_by', 'label': 'Issued By (Blood Bank Officer)', 'visible': True, 'order': 9},
    ],
    'RADIOLOGY_REPORT': [
        {'key': 'patient_name', 'label': 'Patient Name', 'visible': True, 'order': 1},
        {'key': 'patient_id', 'label': 'Patient MRN / ID', 'visible': True, 'order': 2},
        {'key': 'study_name', 'label': 'Modality & Examination (X-Ray/MRI/CT)', 'visible': True, 'order': 3},
        {'key': 'study_date', 'label': 'Examination Date', 'visible': True, 'order': 4},
        {'key': 'radiologist', 'label': 'Consultant Radiologist', 'visible': True, 'order': 5},
        {'key': 'clinical_history', 'label': 'Clinical Indication / History', 'visible': True, 'order': 6},
        {'key': 'technique', 'label': 'Imaging Technique / Views', 'visible': True, 'order': 7},
        {'key': 'findings', 'label': 'Detailed Radiological Findings', 'visible': True, 'order': 8},
        {'key': 'impression', 'label': 'Final Impression / Diagnosis', 'visible': True, 'order': 9},
    ],
    'DISCHARGE_SUMMARY': [
        {'key': 'patient_name', 'label': 'Patient Full Name', 'visible': True, 'order': 1},
        {'key': 'patient_id', 'label': 'MRN / Admission ID', 'visible': True, 'order': 2},
        {'key': 'admission_date', 'label': 'Admission Date', 'visible': True, 'order': 3},
        {'key': 'discharge_date', 'label': 'Discharge Date', 'visible': True, 'order': 4},
        {'key': 'attending_doctor', 'label': 'Attending Consultant / Department', 'visible': True, 'order': 5},
        {'key': 'final_diagnosis', 'label': 'Final Diagnosis', 'visible': True, 'order': 6},
        {'key': 'treatment_given', 'label': 'Summary of Hospital Treatment', 'visible': True, 'order': 7},
        {'key': 'condition_on_discharge', 'label': 'Condition on Discharge', 'visible': True, 'order': 8},
        {'key': 'discharge_medications', 'label': 'Discharge Medications & Dosage', 'visible': True, 'order': 9},
        {'key': 'followup_instructions', 'label': 'Follow-up Advice & Emergency Warnings', 'visible': True, 'order': 10},
    ],
    'INVOICE': [
        {'key': 'patient_name', 'label': 'Billed To (Patient Name)', 'visible': True, 'order': 1},
        {'key': 'invoice_number', 'label': 'Invoice / Bill Number', 'visible': True, 'order': 2},
        {'key': 'invoice_date', 'label': 'Invoice Date & Time', 'visible': True, 'order': 3},
        {'key': 'patient_id', 'label': 'Patient MRN', 'visible': True, 'order': 4},
        {'key': 'doctor_name', 'label': 'Attending Doctor / Department', 'visible': True, 'order': 5},
        {'key': 'line_items', 'label': 'Categorized Services & Charges Table', 'visible': True, 'order': 6},
        {'key': 'subtotal', 'label': 'Subtotal Amount', 'visible': True, 'order': 7},
        {'key': 'discount', 'label': 'Concession / Discount Applied', 'visible': True, 'order': 8},
        {'key': 'tax', 'label': 'Tax Amount', 'visible': True, 'order': 9},
        {'key': 'total_amount', 'label': 'Total Grand Bill Amount', 'visible': True, 'order': 10},
        {'key': 'payment_mode', 'label': 'Payment Method (Cash/Card/Insurance)', 'visible': True, 'order': 11},
        {'key': 'payment_status', 'label': 'Payment Status (Paid/Partial/Pending)', 'visible': True, 'order': 12},
        {'key': 'paid_amount', 'label': 'Paid Amount', 'visible': True, 'order': 13},
        {'key': 'balance_due', 'label': 'Outstanding Balance Due', 'visible': True, 'order': 14},
    ],
    'PHARMACY_SALE_RECEIPT': [
        {'key': 'patient_name', 'label': 'Customer / Patient Name', 'visible': True, 'order': 1},
        {'key': 'receipt_number', 'label': 'POS Receipt Number', 'visible': True, 'order': 2},
        {'key': 'sale_date', 'label': 'Sale Date & Time', 'visible': True, 'order': 3},
        {'key': 'pharmacist_name', 'label': 'Dispensed By (Pharmacist)', 'visible': True, 'order': 4},
        {'key': 'medicine_items', 'label': 'Sold Medicines Table', 'visible': True, 'order': 5},
        {'key': 'total_amount', 'label': 'Total Net Bill', 'visible': True, 'order': 6},
        {'key': 'payment_mode', 'label': 'Payment Method', 'visible': True, 'order': 7},
    ],
    'PRESCRIPTION': [
        {'key': 'patient_name', 'label': 'Patient Name & Gender/Age', 'visible': True, 'order': 1},
        {'key': 'doctor_name', 'label': 'Doctor Name & Qualifications', 'visible': True, 'order': 2},
        {'key': 'vitals', 'label': 'Patient Vitals (BP, HR, Temp, Weight)', 'visible': True, 'order': 3},
        {'key': 'chief_complaints', 'label': 'Chief Complaints & History', 'visible': True, 'order': 4},
        {'key': 'diagnosis', 'label': 'Provisional / Clinical Diagnosis', 'visible': True, 'order': 5},
        {'key': 'medication_table', 'label': 'Rx Medications, Dosage, Frequency & Duration', 'visible': True, 'order': 6},
        {'key': 'lab_investigations', 'label': 'Advised Lab / Radiology Tests', 'visible': True, 'order': 7},
        {'key': 'special_instructions', 'label': 'Dietary & Care Instructions', 'visible': True, 'order': 8},
        {'key': 'next_visit', 'label': 'Follow-up Visit Date', 'visible': True, 'order': 9},
    ],
    'PATIENT_SLIP': [
        {'key': 'patient_name', 'label': 'Patient Name', 'visible': True, 'order': 1},
        {'key': 'token_number', 'label': 'OPD Queue Token Number', 'visible': True, 'order': 2},
        {'key': 'department_room', 'label': 'Consultation Department & Room #', 'visible': True, 'order': 3},
        {'key': 'assigned_doctor', 'label': 'Assigned Doctor Name', 'visible': True, 'order': 4},
        {'key': 'registration_fee', 'label': 'Registration / OPD Fee Paid', 'visible': True, 'order': 5},
        {'key': 'visit_date', 'label': 'Visit Date & Timestamp', 'visible': True, 'order': 6},
    ],
    'STAFF_ID_CARD': [
        {'key': 'staff_name', 'label': 'Employee Full Name', 'visible': True, 'order': 1},
        {'key': 'employee_id', 'label': 'Employee Code / ID', 'visible': True, 'order': 2},
        {'key': 'designation', 'label': 'Designation & Role', 'visible': True, 'order': 3},
        {'key': 'department', 'label': 'Assigned Department', 'visible': True, 'order': 4},
        {'key': 'blood_group', 'label': 'Staff Blood Group', 'visible': True, 'order': 5},
        {'key': 'contact_number', 'label': 'Office Contact Number', 'visible': True, 'order': 6},
        {'key': 'emergency_contact', 'label': 'Emergency Contact Number', 'visible': True, 'order': 7},
        {'key': 'validity_period', 'label': 'Card Validity Period', 'visible': True, 'order': 8},
        {'key': 'return_address', 'label': 'Return Address Notice', 'visible': True, 'order': 9},
    ],
    'OPD_TOKEN_RECEIPT': [
        # --- Identifiers ---
        {'key': 'token_number',    'label': 'OPD Queue Token Number',          'visible': True,  'order': 1},
        {'key': 'receipt_number',  'label': 'Fee Receipt Number',               'visible': True,  'order': 2},
        # --- Patient Info ---
        {'key': 'patient_name',    'label': 'Patient Full Name',                'visible': True,  'order': 3},
        {'key': 'patient_id',      'label': 'Patient MRN / Registration ID',    'visible': True,  'order': 4},
        {'key': 'age_gender',      'label': 'Age & Gender',                     'visible': True,  'order': 5},
        # --- Appointment Info ---
        {'key': 'appointment_date','label': 'Appointment Date',                 'visible': True,  'order': 6},
        {'key': 'slot_time',       'label': 'Appointment Time Slot',            'visible': True,  'order': 7},
        {'key': 'doctor_name',     'label': 'Consulting Doctor Name',           'visible': True,  'order': 8},
        {'key': 'doctor_reg_number','label': 'Doctor PMDC / Registration No.',  'visible': True,  'order': 9},
        {'key': 'department_name', 'label': 'OPD Department / Specialization',  'visible': True,  'order': 10},
        # --- Fee Info ---
        {'key': 'fee_amount',      'label': 'Consultation Fee (Rs.)',           'visible': True,  'order': 11},
        {'key': 'payment_method',  'label': 'Payment Method',                   'visible': True,  'order': 12},
        {'key': 'amount_in_words', 'label': 'Amount in Words',                  'visible': True,  'order': 13},
        # --- Operational ---
        {'key': 'operator_name',   'label': 'Issued By (Receptionist)',         'visible': True,  'order': 14},
        # --- Toggleable options ---
        {'key': 'show_qr_code',    'label': 'Show QR Code (bottom of slip)',    'visible': True,  'order': 15, 'type': 'toggle'},
    ],
}

OPD_TOKEN_RECEIPT_FOOTER = {
    'custom_text': 'Please arrive 10 minutes before your scheduled token time.',
    'disclaimer_text': 'This is your OPD fee receipt. Please keep it safe and present it at the doctor\'s desk.',
    'show_signatures': False,
    'signature_blocks': [],
}

OPD_TOKEN_RECEIPT_STYLING = {
    'primary_color': '#0f4c81',
    'accent_color': '#0284c7',
    'text_color': '#0f172a',
    'header_font': 'Helvetica-Bold',
    'body_font': 'Helvetica',
    'font_size': 9,
    'page_orientation': 'portrait',
    'paper_size': 'A5',      # ← A5 = 148mm × 210mm for OPD token slips
}

def get_default_config(report_type):
    fields = REPORT_FIELDS_SCHEMA.get(report_type, [])
    styling = dict(DEFAULT_STYLING)
    footer = dict(DEFAULT_FOOTER)
    if report_type == 'OPD_TOKEN_RECEIPT':
        styling = dict(OPD_TOKEN_RECEIPT_STYLING)
        footer = dict(OPD_TOKEN_RECEIPT_FOOTER)
    return {
        'header': dict(DEFAULT_HEADER),
        'barcode': dict(DEFAULT_BARCODE),
        'footer': footer,
        'styling': styling,
        'fields': list(fields)
    }
