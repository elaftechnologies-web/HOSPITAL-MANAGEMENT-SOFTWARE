import urllib.request
import json
import traceback

auth_url = 'http://127.0.0.1:8000/api/v1/auth/login/'
login_data = json.dumps({'email': 'superadmin@medcare.com', 'password': 'password123'}).encode('utf-8')
req = urllib.request.Request(auth_url, data=login_data, headers={'Content-Type': 'application/json'})

try:
    with urllib.request.urlopen(req) as response:
        res_body = json.loads(response.read().decode('utf-8'))
        token = res_body['access']
        print("Login Success!")

        # Call GET /api/v1/auth/manage-users/
        url = 'http://127.0.0.1:8000/api/v1/auth/manage-users/'
        m_req = urllib.request.Request(url, headers={'Authorization': f'Bearer {token}'})
        try:
            with urllib.request.urlopen(m_req) as m_res:
                data = json.loads(m_res.read().decode('utf-8'))
                print("Status: 200 OK")
                print("Response data keys:", data.keys() if isinstance(data, dict) else len(data))
                if isinstance(data, dict):
                    print("Count:", data.get('count'))
                    print("Results len:", len(data.get('results', [])))
        except urllib.error.HTTPError as he:
            print("HTTPError Status:", he.code)
            print("HTTPError Body:", he.read().decode('utf-8'))

except Exception as e:
    traceback.print_exc()
