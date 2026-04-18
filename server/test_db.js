const sqlite3 = require('sqlite3');
const fs = require('fs');
const db = new sqlite3.Database('server/database.sqlite');
db.get('SELECT COUNT(*) as count FROM scripts', (err, row) => {
  fs.writeFileSync('server/db_stats.txt', 'Scripts count: ' + row.count + '\n');
});
db.get('SELECT COUNT(*) as count FROM users', (err, row) => {
  fs.appendFileSync('server/db_stats.txt', 'Users count: ' + row.count + '\n');
});
