const { executeApiTest } = require('../services/testingService');

/**
 * @desc    Send a test HTTP request (GET, POST, PUT, DELETE) and return the real response
 * @route   POST /api/testing/send
 * @access  Private
 */
const runApiTest = async (req, res, next) => {
  try {
    const { method, url, headers, params, body } = req.body;

    if (!method || !url) {
      return res.status(400).json({
        success: false,
        message: 'HTTP method and API URL are required.',
      });
    }

    const upperMethod = String(method).toUpperCase();
    let parsedBody = undefined;

    // Validate JSON body for POST and PUT when provided
    if (upperMethod === 'POST' || upperMethod === 'PUT') {
      if (typeof body === 'string' && body.trim() !== '') {
        try {
          parsedBody = JSON.parse(body);
        } catch {
          return res.status(400).json({
            success: false,
            message: 'Invalid JSON in request body. Please fix JSON syntax.',
          });
        }
      } else if (body && typeof body === 'object') {
        parsedBody = body;
      }
    }

    let result;
    try {
      result = await executeApiTest({
        method: upperMethod,
        url,
        headers,
        params,
        body: parsedBody,
      });
    } catch (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError.message,
      });
    }

    res.status(200).json({
      success: true,
      result,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  runApiTest,
};
