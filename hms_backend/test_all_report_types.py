import urllib.request
import json
import traceback

auth_url = 'http://127.0.0.1:8000/api/v1/auth/login/'
login_data = json.dumps({'email': 'superadmin@medcare.com', 'password': 'Admin@12345'}).encode('utf-8')
req = urllib.request.Request(auth_url, data=login_data, headers={'Content-Type': 'application/json'})

try:
    with urllib.request.urlopen(req) as response:
        res_body = json.loads(response.read().decode('utf-8'))
        token = res_body['access']
        print("1. Super Admin Login Success! Access Token length:", len(token))

        headers = {'Authorization': f'Bearer {token}', 'Content-Type': 'application/json'}

        # 2. Test PRESCRIPTION layout customization & publishing
        print("\n--- Testing PRESCRIPTION Format Customization & Publishing ---")
        rx_template_req = urllib.request.Request('http://127.0.0.1:8000/api/v1/reports/templates/PRESCRIPTION/', headers=headers)
        with urllib.request.urlopen(rx_template_req) as rx_res:
            rx_template = json.loads(rx_res.read().decode('utf-8'))
            print("Current Prescription Template version:", rx_template.get('version'), "status:", rx_template.get('status'))

            draft_cfg = rx_template.get('layout_config')
            draft_cfg['header']['hospital_name'] = 'MEDCARE MULTI-SPECIALTY CLINIC & PHARMACY'
            draft_cfg['styling']['primary_color'] = '#0284c7'
            draft_cfg['barcode']['enabled'] = True
            draft_cfg['barcode']['type'] = 'qr'
            draft_cfg['barcode']['position'] = 'top_right'
            draft_cfg['footer']['disclaimer_text'] = 'Official OPD Prescription Slip — Scan QR code at pharmacy counter for digital verification.'

            # Save Draft
            save_draft_req = urllib.request.Request(
                'http://127.0.0.1:8000/api/v1/reports/templates/PRESCRIPTION/save-draft/',
                data=json.dumps({'draft_config': draft_cfg}).encode('utf-8'),
                headers=headers
            )
            with urllib.request.urlopen(save_draft_req) as draft_res:
                print("Draft saved for PRESCRIPTION format!")

            # Publish
            pub_req = urllib.request.Request(
                'http://127.0.0.1:8000/api/v1/reports/templates/PRESCRIPTION/publish/',
                data=json.dumps({'notes': 'Published new Prescription branding and QR layout'}).encode('utf-8'),
                headers=headers
            )
            with urllib.request.urlopen(pub_req) as pub_res:
                pub_data = json.loads(pub_res.read().decode('utf-8'))
                print("Published PRESCRIPTION format v2 successfully!")

        # 3. Test Prescription PDF Generation
        print("\n--- Testing Prescription PDF Export Endpoint ---")
        pdf_rx_req = urllib.request.Request('http://127.0.0.1:8000/api/v1/reports/prescription/demo/pdf/', headers=headers)
        with urllib.request.urlopen(pdf_rx_req) as pdf_res:
            pdf_rx_bytes = pdf_res.read()
            print(f"Generated Prescription PDF successfully! Size: {len(pdf_rx_bytes)} bytes. Content-Type: {pdf_res.headers.get('Content-Type')}")

        # 4. Test Universal PDF Generation across ALL 8 Report Types
        print("\n--- Testing Universal PDF Generation across ALL 8 Report Types ---")
        all_types = [
            'PRESCRIPTION', 'LAB_REPORT', 'BLOOD_BANK_REPORT', 'RADIOLOGY_REPORT',
            'DISCHARGE_SUMMARY', 'INVOICE', 'PHARMACY_SALE_RECEIPT', 'PATIENT_SLIP', 'STAFF_ID_CARD'
        ]

        for r_type in all_types:
            gen_req = urllib.request.Request(
                'http://127.0.0.1:8000/api/v1/reports/generate-pdf/',
                data=json.dumps({'report_type': r_type, 'report_data': {'document_title': f'TEST {r_type}'}}).encode('utf-8'),
                headers=headers
            )
            with urllib.request.urlopen(gen_req) as gen_res:
                pdf_bytes = gen_res.read()
                print(f"[OK] [{r_type}] Dynamic PDF rendered successfully! Size: {len(pdf_bytes)} bytes")

        print("\n=======================================================")
        print("ALL VERIFICATION TESTS FOR UNIVERSAL REPORT BUILDER PASSED!")
        print("=======================================================")

except Exception as e:
    traceback.print_exc()
