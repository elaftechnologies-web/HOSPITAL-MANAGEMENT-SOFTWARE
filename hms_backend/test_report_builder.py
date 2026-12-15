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

        # 2. Get Templates List
        t_req = urllib.request.Request('http://127.0.0.1:8000/api/v1/reports/templates/', headers=headers)
        with urllib.request.urlopen(t_req) as t_res:
            templates = json.loads(t_res.read().decode('utf-8'))
            print("2. Report Templates fetched successfully! Total templates count:", templates.get('count'))

        # 3. Save Custom Draft for LAB_REPORT
        lab_template_req = urllib.request.Request('http://127.0.0.1:8000/api/v1/reports/templates/LAB_REPORT/', headers=headers)
        with urllib.request.urlopen(lab_template_req) as lab_res:
            lab_template = json.loads(lab_res.read().decode('utf-8'))
            print("3. LAB_REPORT current template version:", lab_template.get('version'), "status:", lab_template.get('status'))

            draft_cfg = lab_template.get('layout_config')
            draft_cfg['header']['hospital_name'] = 'MEDCARE SPECIALIST HOSPITAL & DIAGNOSTICS'
            draft_cfg['header']['border_color'] = '#1e40af'
            draft_cfg['barcode']['enabled'] = True
            draft_cfg['barcode']['type'] = 'qr'
            draft_cfg['barcode']['position'] = 'top_right'
            draft_cfg['styling']['primary_color'] = '#1e40af'
            draft_cfg['footer']['disclaimer_text'] = 'This is an official computer-generated diagnostic report validated by MedCare Super Admin layout engine.'

            save_draft_req = urllib.request.Request(
                'http://127.0.0.1:8000/api/v1/reports/templates/LAB_REPORT/save-draft/',
                data=json.dumps({'draft_config': draft_cfg}).encode('utf-8'),
                headers=headers
            )
            with urllib.request.urlopen(save_draft_req) as draft_res:
                draft_data = json.loads(draft_res.read().decode('utf-8'))
                print("4. Draft saved successfully! Message:", draft_data.get('message'))

        # 5. Publish Template
        pub_req = urllib.request.Request(
            'http://127.0.0.1:8000/api/v1/reports/templates/LAB_REPORT/publish/',
            data=json.dumps({'notes': 'Published new custom branding layout'}).encode('utf-8'),
            headers=headers
        )
        with urllib.request.urlopen(pub_req) as pub_res:
            pub_data = json.loads(pub_res.read().decode('utf-8'))
            published_t = pub_data.get('template')
            print("5. Published Template successfully! New version:", published_t.get('version'), "status:", published_t.get('status'))

        # 6. Test Actual PDF Export
        pdf_req = urllib.request.Request('http://127.0.0.1:8000/api/v1/reports/lab/demo/pdf/', headers=headers)
        with urllib.request.urlopen(pdf_req) as pdf_res:
            pdf_content = pdf_res.read()
            print("6. Actual Printable PDF Report generated! Size:", len(pdf_content), "bytes. Content-Type:", pdf_res.headers.get('Content-Type'))

        print("\nALL VERIFICATION TESTS PASSED SUCCESSFULLY!")

except Exception as e:
    traceback.print_exc()
