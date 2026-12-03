import { removeFile } from './upload.js';

// Small helpers to build errors. Use them like:  return next(notFound('Product'));
const makeError = (status, message, errors) => Object.assign(new Error(message), { status, errors });

export const badRequest = (message, errors) => makeError(400, message, errors);
export const unauthorized = (message) => makeError(401, message);
export const forbidden = (message) => makeError(403, message);
export const notFound = (what) => makeError(404, `${what} not found`);
export const conflict = (message) => makeError(409, message);
// Runs when no route matched
export const routeNotFound = (req, res) => {
  res.status(404).json({ status: false, message: `Route not found: ${req.method} ${req.originalUrl}` });
};

// Turns database / upload errors into a clean { status, message } answer
const translate = (err) => {
  if (err.name === 'SequelizeUniqueConstraintError') return { status: 409, message: 'That value is already in use' };
  if (err.name === 'SequelizeForeignKeyConstraintError') return { status: 409, message: 'This record is still used by other records' };
  if (err.name === 'SequelizeValidationError') return { status: 400, message: err.errors[0]?.message || 'Validation failed' };
  if (err.name === 'MulterError') {
    return err.code === 'LIMIT_FILE_SIZE'
      ? { status: 413, message: 'Image is too large (max 5 MB)' }
      : { status: 400, message: 'Upload the image in the "imageFile" field' };
  }
  if (err.type === 'entity.parse.failed') return { status: 400, message: 'Malformed JSON body' };
  if (err.status) return { status: err.status, message: err.message, errors: err.errors };
  return { status: 500, message: 'Server error' };
};

// Every error from every route ends up here (this must be the last app.use in server.js)
export const errorHandler = async (err, req, res, next) => {
  // The request failed, so throw away the image multer already saved
  if (req.file) await removeFile(req.file.path);

  const { status, message, errors } = translate(err);
  if (status === 500) console.error(err);

  res.status(status).json({ status: false, message, ...(errors && { errors }) });
};
