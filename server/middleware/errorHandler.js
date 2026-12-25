exports.notFound = (req, res) => res.status(404).json({ message: 'Route not found' });

// Central error handler. Internal details are logged, never sent to the client.
exports.errorHandler = (err, req, res, next) => { // eslint-disable-line no-unused-vars
  let status = err.status || 500;
  let message = err.message;
  if (err.name === 'ValidationError' && err.errors) {
    status = 400;
    message = Object.values(err.errors).map((e) => e.message).join('. ');
  } else if (err.name === 'CastError') {
    status = 400;
    message = `Invalid value for ${err.path}`;
  } else if (err.code === 11000) {
    status = 409;
    message = 'This record already exists';
  } else if (err.code === 'LIMIT_FILE_SIZE') {
    status = 400;
    message = `File too large (max ${process.env.MAX_FILE_MB || 5} MB)`;
  } else if (err.name === 'MulterError') {
    status = 400;
  } else if (err.type === 'entity.parse.failed') {
    status = 400;
    message = 'Invalid JSON body';
  }
  if (status >= 500) {
    console.error(err);
    message = 'Something went wrong on the server';
  }
  res.status(status).json({ message, details: err.details });
};
