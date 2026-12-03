import { randomUUID } from 'node:crypto';
import { mkdir, open, unlink } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import multer from 'multer';

// 415 = "unsupported media type"; error.js sends it to the client as JSON
const unsupportedType = (message) => Object.assign(new Error(message), { status: 415 });

const uploadDirectory = fileURLToPath(new URL('../uploads/images/', import.meta.url));
const extensionsByMimeType = {
  'image/gif': '.gif',
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

const storage = multer.diskStorage({
  destination: async (req, file, callback) => {
    try {
      await mkdir(uploadDirectory, { recursive: true });
      callback(null, uploadDirectory);
    } catch (err) {
      callback(err);
    }
  },
  filename: (req, file, callback) => {
    callback(null, `${randomUUID()}${extensionsByMimeType[file.mimetype]}`);
  },
});

// Use in a route:  uploadImage.single('imageFile')  (reads one image from the form field "imageFile")
const uploadImage = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024, files: 1 }, // max 5 MB
  fileFilter: (req, file, callback) => {
    if (!extensionsByMimeType[file.mimetype]) return callback(unsupportedType('Only JPEG, PNG, GIF and WebP images are allowed'));
    callback(null, true);
  },
});

// The mimetype comes from the browser and can lie, so also look at the first bytes of the saved file.
const detectImageType = (head) => {
  if (head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff) return 'image/jpeg';
  if (head.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
  if (['GIF87a', 'GIF89a'].includes(head.subarray(0, 6).toString('latin1'))) return 'image/gif';
  if (head.subarray(0, 4).toString('latin1') === 'RIFF' && head.subarray(8, 12).toString('latin1') === 'WEBP') return 'image/webp';
  return null;
};

// Use in a route right after uploadImage.single(...)
export const checkImage = async (req, res, next) => {
  if (!req.file) return next();

  try {
    const file = await open(req.file.path, 'r');
    const head = Buffer.alloc(12);
    await file.read(head, 0, 12, 0);
    await file.close();

    if (detectImageType(head) !== req.file.mimetype) return next(unsupportedType('File content does not match an allowed image type'));
    next();
  } catch (err) {
    next(err);
  }
};

// Deletes a file from disk (ignores "file not found")
export const removeFile = async (filePath) => {
  try {
    await unlink(filePath);
  } catch (err) {
    if (err.code !== 'ENOENT') console.error('Could not delete file:', err.message);
  }
};

// Public URL path stored in the database, e.g. /uploads/images/<uuid>.jpg
export const toImagePath = (file) => `/uploads/images/${file.filename}`;

// Deletes an old image given the path stored in the database
export const removeImage = async (imagePath) => {
  if (imagePath?.startsWith('/uploads/images/')) await removeFile(path.join(uploadDirectory, path.basename(imagePath)));
};

export default uploadImage;
