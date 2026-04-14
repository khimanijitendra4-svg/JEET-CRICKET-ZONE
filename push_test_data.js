const http = require('http');

const data = JSON.stringify({
  "score": "156/7",
  "overs": "18.0",
  "batsman": {
    "name": "D Karthik",
    "runs": 2,
    "balls": 2
  },
  "bat2": {
    "name": "L Ferguson",
    "runs": 0,
    "balls": 1
  },
  "bowler": {
    "name": "S Sharma",
    "wickets": 1,
    "runs": 15,
    "overs": "2.0"
  },
  "lastBalls": ["1", "0", "6", "2", "W", "0"],
  "commentary": "Sharma to Ferguson. Dot ball! Brilliant yorker to finish a game-changing 18th over. Royal Challengers Bengaluru now need 59 runs from the final 12 balls."
});

const options = {
  hostname: 'localhost',
  port: 3000,
  path: '/api/admin/sync',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Content-Length': data.length
  }
};

const req = http.request(options, res => {
  console.log(`Status: ${res.statusCode}`);
  res.on('data', chunk => {
    console.log(`Response: ${chunk}`);
  });
});

req.on('error', error => {
  console.error('Error pushing data:', error);
});

req.write(data);
req.end();
