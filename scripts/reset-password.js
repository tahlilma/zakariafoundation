// Usage: npm run admin:reset-password -- someone@example.com "new password"
// Creates the admin account if it does not exist.
import { db, now, uid } from '../src/db.js';
import { setPassword } from '../src/auth.js';
import bcrypt from 'bcryptjs';

const [email, password] = process.argv.slice(2);
if (!email || !password || password.length < 10) {
  console.error('Usage: npm run admin:reset-password -- email@example.com "new password (10+ characters)"');
  process.exit(1);
}
const user = db.prepare('SELECT id FROM users WHERE email = ?').get(email.toLowerCase());
if (user) {
  setPassword(user.id, password);
  db.prepare('DELETE FROM sessions WHERE user_id = ?').run(user.id);
  console.log(`Password changed for ${email}. All devices were signed out.`);
} else {
  db.prepare('INSERT INTO users (id, email, name, password_hash, created_at) VALUES (?, ?, ?, ?, ?)').run(uid(), email.toLowerCase(), 'Administrator', bcrypt.hashSync(password, 12), now());
  console.log(`Admin account created for ${email}.`);
}
