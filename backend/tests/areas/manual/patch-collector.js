const http = require('http');

const options = {
  hostname: 'localhost',
  port: 3000,
  path: '/api/areas/684c09ae-d143-4d77-a7a5-dfacde824306/collector',
  method: 'PATCH',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VyX2lkIjoiNGQ0ZTBmMDgtY2NhZi00NWRlLTg5ZmYtOTI5ZjA5Y2IwY2UwIiwicm9sZSI6IHNhbXB1RW5jb3JlIl19.MagneC3Gj7aLlVXJ5yfsR9BBrLX3FEzKAUCt2Wuvq76'
  }
};

const req = http.request(options, (res) => {
  let data = '';
  res.on('data', (chunk) => data += chunk);
  res.on('end', () => {
    console.log('Status:', res.statusCode);
    console.log('Body:', data);
  });
});

req.on('error', (e) => console.error('Error:', e));
req.write(JSON.stringify({ collector_id: '38bdabde-4446-49b1-bd34-b8d905ff187e' }));
req.end();