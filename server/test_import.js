import { query } from './db.js';
import fs from 'fs';

async function test() {
  try {
    const scripts = await query("SELECT COUNT(*) as count FROM scripts");
    console.log(scripts);
    fs.writeFileSync('./db_stats.txt', JSON.stringify(scripts));
  } catch (err) {
    fs.writeFileSync('./db_stats.txt', err.message);
  }
}

test();
