import sqlite3 from 'sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dbPath = path.resolve(__dirname, 'database.sqlite');
const db = new sqlite3.Database(dbPath);

export function initDb() {
  return new Promise((resolve, reject) => {
    db.serialize(() => {
      // Create users table if it doesn't exist
      db.run(`
        CREATE TABLE IF NOT EXISTS users (
          id TEXT PRIMARY KEY,
          role TEXT NOT NULL
        )
      `, () => {
        // Attempt to add 'name' column in case it's an old schema
        db.run('ALTER TABLE users ADD COLUMN name TEXT', () => {
          // Ignore error if column already exists
          seedUsers();
        });
      });

      function seedUsers() {
        // Coach name mapping from 12位教练的名字.txt
        const coachNames = {
          '001': '周俊杰', '002': '冯忠成', '003': '安延鹏', '004': '赵金龙',
          '005': '刘慧新', '006': '高阳',   '007': '刘海龙', '008': '郑华',
          '009': '张倍倍', '010': '狄正兴', '011': '曹创',   '012': '卫星'
        };

        // Seed admin
        db.run(`INSERT INTO users (id, name, role) VALUES ('000', '超级管理员', 'admin')
                ON CONFLICT(id) DO UPDATE SET name=excluded.name, role=excluded.role`);
        
        // Seed coaches with real names
        for (let i = 1; i <= 12; i++) {
          const id = i.toString().padStart(3, '0');
          const name = coachNames[id] || '未知教练';
          db.run(`INSERT INTO users (id, name, role) VALUES (?, ?, 'coach')
                  ON CONFLICT(id) DO UPDATE SET name=excluded.name, role=excluded.role`, [id, name]);
        }
      }
      // Create scripts table
      db.run(`
        CREATE TABLE IF NOT EXISTS scripts (
          id TEXT PRIMARY KEY,
          title TEXT,
          content TEXT,
          owner_id TEXT,
          createdAt INTEGER,
          updatedAt INTEGER,
          FOREIGN KEY (owner_id) REFERENCES users (id)
        )
      `);

      // Create preferences table
      db.run(`
        CREATE TABLE IF NOT EXISTS preferences (
          user_id TEXT PRIMARY KEY,
          speed INTEGER,
          fontSize INTEGER,
          theme TEXT,
          mode TEXT,
          FOREIGN KEY (user_id) REFERENCES users (id)
        )
      `, (err) => {
        if (err) reject(err);
        else resolve();
      });
    });
  });
}

// Wrapper for sqlite3 to use Promises
export const query = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });
};

export const run = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function(err) {
      if (err) reject(err);
      else resolve(this);
    });
  });
};

export const getObj = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });
};
