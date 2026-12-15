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
        print("1. Super Admin Login Success!")

        headers = {'Authorization': f'Bearer {token}', 'Content-Type': 'application/json'}

        # Test Invoice PDF Export Endpoint
        pdf_inv_req = urllib.request.Request('http://127.0.0.1:8000/api/v1/reports/invoice/demo/pdf/', headers=headers)
        with urllib.request.urlopen(pdf_inv_req) as pdf_res:
            pdf_bytes = pdf_res.read()
            print(f"2. Invoice PDF Generated Successfully! Size: {len(pdf_bytes)} bytes. Content-Type: {pdf_res.headers.get('Content-Type')}")

        print("\nINVOICE PDF GENERATION VERIFIED SUCCESSFULLY!")

except Exception as e:
    traceback.print_exc()
