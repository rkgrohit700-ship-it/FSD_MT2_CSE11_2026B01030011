/**
 * Map Mongoose validation, cast, and duplicate key errors to clean HTTP responses.
 */
const handleControllerError = (res, error, duplicateMessage = 'Duplicate value already exists') => {
  if (error.code === 11000) {
    return res.status(409).json({
      success: false,
      message: duplicateMessage,
    });
  }

  if (error.name === 'ValidationError') {
    const errors = Object.values(error.errors).map((err) => err.message);
    return res.status(400).json({
      success: false,
      message: errors[0] || 'Validation error',
      errors,
    });
  }

  if (error.name === 'CastError') {
    return res.status(400).json({
      success: false,
      message: `Invalid value for ${error.path}`,
    });
  }

  console.error(error);
  return res.status(500).json({
    success: false,
    message: 'Internal server error',
  });
};

module.exports = handleControllerError;
