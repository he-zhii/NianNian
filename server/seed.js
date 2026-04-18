import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import sqlite3 from 'sqlite3';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dbPath = path.resolve(__dirname, 'database.sqlite');
const db = new sqlite3.Database(dbPath);

const NAMES_FILE = path.resolve(__dirname, '../12位教练的名字.txt');
const JSON_FILE = path.resolve(__dirname, '../word.json');

const query = (sql, params = []) => new Promise((res, rej) => db.all(sql, params, (err, rows) => err ? rej(err) : res(rows)));
const run = (sql, params = []) => new Promise((res, rej) => db.run(sql, params, function(err) { err ? rej(err) : res(this) }));

async function seed() {
  try {
    // 0. Drop and recreate tables to apply schema explicitly
    await run('DROP TABLE IF EXISTS users');
    await run('DROP TABLE IF EXISTS scripts');
    
    await run(`
      CREATE TABLE users (
        id TEXT PRIMARY KEY,
        name TEXT,
        role TEXT NOT NULL
      )
    `);
    
    await run(`
      CREATE TABLE scripts (
        id TEXT PRIMARY KEY,
        title TEXT,
        content TEXT,
        owner_id TEXT NOT NULL,
        createdAt INTEGER,
        updatedAt INTEGER,
        FOREIGN KEY(owner_id) REFERENCES users(id)
      )
    `);
    
    // Seed admin
    await run(`INSERT INTO users (id, name, role) VALUES ('000', '超级管理员', 'admin')`);

    // 1. Read coaches
    const nameData = fs.readFileSync(NAMES_FILE, 'utf-8');
    const nameLines = nameData.split('\n').filter(l => l.trim().length > 0);
    const coaches = [];
    
    let idCounter = 1;
    for (const line of nameLines) {
      const match = line.match(/\d+\.?\s*(.+)/);
      if (match && idCounter <= 12) {
        coaches.push({
          id: idCounter.toString().padStart(3, '0'),
          name: match[1].trim()
        });
        idCounter++;
      }
    }

    // Insert DB users
    for (const coach of coaches) {
      await run('INSERT INTO users (id, name, role) VALUES (?, ?, ?)', [coach.id, coach.name, 'coach']);
    }
    console.log('Coaches initialized:', coaches.length);

    // 2. Read scripts JSON
    const scriptData = JSON.parse(fs.readFileSync(JSON_FILE, 'utf-8'));
    
    // 3. Purge existing scripts just in case
    await run('DELETE FROM scripts');

    // 4. Distribute: each coach gets 1 script from each direction (4 total)
    // Surplus scripts (direction with >12 items) stay with admin '000'
    const directions = ['方向一', '方向二', '方向三', '方向四'];
    
    let globalId = 1;

    for (const dir of directions) {
      const articles = scriptData[dir];
      if (!articles) continue;

      for (let i = 0; i < articles.length; i++) {
        const article = articles[i];
        const newId = `script-${Date.now()}-${globalId++}`;
        const title = `[${dir}] ${article["标题"] || ''}`;

        // Assign to coach if index < 12, otherwise keep with admin
        let ownerId;
        let coachName = '';
        if (i < coaches.length) {
          ownerId = coaches[i].id;
          coachName = coaches[i].name;
        } else {
          ownerId = '000'; // surplus → unassigned, visible to admin
        }

        // Replace XXX placeholder with coach name (or keep XXX for unassigned)
        let content = article["正文"] || '';
        if (coachName) {
          content = content.replace(/XXX/g, coachName);
        }

        await run(
          'INSERT INTO scripts (id, title, content, owner_id, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?)',
          [newId, title, content, ownerId, Date.now(), Date.now()]
        );
      }
    }

    console.log('Scripts successfully seeded!');
  } catch (err) {
    console.error('Seeding failed:', err);
  } finally {
    db.close();
  }
}

seed();
