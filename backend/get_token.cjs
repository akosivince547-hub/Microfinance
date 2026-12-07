const http = require('http');

const options = {
  hostname: 'localhost',
  port: 3000,
  path: '/api/auth/login',
  method: 'POST',
  headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
};

const data = 'email=manager%40example.com&password=password123';

const req = http.request(options, (res) => {
  let body = '';
  res.on('data', (chunk) => body += chunk);
  res.on('end', () => {
    console.log('Status:', res.statusCode);
    const parsed = JSON.parse(body);
    console.log('Response:', JSON.stringify(parsed, null, 2));
    if (parsed.session?.access_token) {
      console.log('\n=== COPY THIS TOKEN ===');
      console.log('const TOKEN = "' + parsed.session.access_token + '";');
    } else {
      console.log('\n❌ Login failed - check credentials');
    }
  });
});

req.on('error', (e) => console.error('Error:', e));
req.write(data);
req.end();