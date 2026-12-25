require('dotenv').config();
const app = require('./app');
const connectDB = require('./config/db');

const { MONGO_URI, JWT_SECRET, PORT = 5000 } = process.env;

if (!JWT_SECRET || JWT_SECRET === 'CHANGE_ME_JWT_SECRET') {
  console.error('JWT_SECRET is missing or still the placeholder. Run setup.bat or edit server/.env');
  process.exit(1);
}
if (!MONGO_URI) {
  console.error('MONGO_URI is missing in server/.env');
  process.exit(1);
}

connectDB(MONGO_URI)
  .then(() => app.listen(PORT, () => console.log(`API running on http://localhost:${PORT}`)))
  .catch((err) => {
    console.error('Could not connect to MongoDB. Is it running? ->', err.message);
    process.exit(1);
  });
