const bcrypt = require('bcrypt');
const db = require('./db');

(async () => {
  const hashed = await bcrypt.hash('Admin@12345', 10);
  await db.query(
    `INSERT INTO users (full_name, email, password, role, agreed_terms_at)
     VALUES ('Shelter Admin', 'admin@meowvement.com', ?, 'admin', NOW())`,
    [hashed]
  );
  console.log('Admin created: admin@meowvement.com / Admin@12345');
  process.exit();
})();