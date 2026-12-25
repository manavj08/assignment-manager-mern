const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const multer = require('multer');
const HttpError = require('../utils/httpError');

const UPLOAD_DIR = path.join(__dirname, '..', 'uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const ALLOWED = ['.pdf', '.doc', '.docx', '.zip'];

const upload = multer({
  storage: multer.diskStorage({
    destination: UPLOAD_DIR,
    // Random server-side name: user-supplied names never touch the file system.
    filename: (req, file, cb) =>
      cb(null, crypto.randomBytes(16).toString('hex') + path.extname(file.originalname).toLowerCase()),
  }),
  limits: { fileSize: (Number(process.env.MAX_FILE_MB) || 5) * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) => {
    if (ALLOWED.includes(path.extname(file.originalname).toLowerCase())) return cb(null, true);
    cb(new HttpError(400, 'Only PDF, DOC, DOCX or ZIP files are allowed'));
  },
});

const removeFile = (storedName) => {
  if (storedName) fs.unlink(path.join(UPLOAD_DIR, path.basename(storedName)), () => {});
};

module.exports = { upload, removeFile, UPLOAD_DIR };
