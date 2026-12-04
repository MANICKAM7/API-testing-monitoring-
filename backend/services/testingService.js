const axios = require('axios');
const { validatePublicUrl } = require('./monitorService');

const ALLOWED_METHODS = ['GET', 'POST', 'PUT', 'DELETE'];

/**
 * Convert an array of { key, value } pairs into a plain object, ignoring empty keys.
 */
const toKeyValueObject = (items) => {
  if (!Array.isArray(items)) {
    return items && typeof items === 'object' ? items : {};
  }

  const result = {};
  for (const item of items) {
    if (item && typeof item.key === 'string' && item.key.trim()) {
      result[item.key.trim()] = item.value !== undefined ? String(item.value) : '';
    }
  }
  return result;
};

/**
 * Execute a real HTTP request using Axios, measure response time,
 * and return a standardized SUCCESS/FAILURE result.
 */
const executeApiTest = async ({ method, url, headers, params, body }) => {
  const upperMethod = String(method || '').toUpperCase();

  if (!ALLOWED_METHODS.includes(upperMethod)) {
    throw new Error('HTTP method must be GET, POST, PUT, or DELETE.');
  }

  // Validate URL and prevent SSRF (blocks localhost and private/internal IPs)
  const validatedUrl = await validatePublicUrl(String(url || '').trim());

  const requestHeaders = toKeyValueObject(headers);
  const requestParams = toKeyValueObject(params);

  const axiosConfig = {
    method: upperMethod,
    url: validatedUrl,
    headers: {
      'User-Agent': 'APIWatch-Tester/1.0',
      ...requestHeaders,
    },
    params: requestParams,
    timeout: 10000,
    maxRedirects: 3,
    maxContentLength: 2 * 1024 * 1024,
    maxBodyLength: 2 * 1024 * 1024,
    validateStatus: () => true,
  };

  // Send JSON body only for POST and PUT requests
  if ((upperMethod === 'POST' || upperMethod === 'PUT') && body !== undefined) {
    axiosConfig.data = body;
  }

  const startTime = process.hrtime.bigint();

  try {
    const response = await axios(axiosConfig);
    const endTime = process.hrtime.bigint();
    const responseTime = Math.max(1, Math.round(Number(endTime - startTime) / 1e6));
    const statusCode = response.status;

    const isSuccess = statusCode >= 200 && statusCode <= 299;

    return {
      status: isSuccess ? 'SUCCESS' : 'FAILURE',
      statusCode,
      responseTime,
      data: response.data,
      errorMessage: isSuccess
        ? ''
        : `Request failed with HTTP ${statusCode} ${response.statusText || ''}`.trim(),
    };
  } catch (error) {
    const endTime = process.hrtime.bigint();
    const responseTime = Math.max(1, Math.round(Number(endTime - startTime) / 1e6));

    let errorMessage = error.message || 'Network request failed.';
    if (error.code === 'ECONNABORTED') {
      errorMessage = 'Request timed out after 10000ms.';
    } else if (
      error.code === 'ERR_FR_MAX_BODY_LENGTH_EXCEEDED' ||
      errorMessage.includes('maxContentLength')
    ) {
      errorMessage = 'Response exceeded 2MB size limit.';
    }

    return {
      status: 'FAILURE',
      statusCode: null,
      responseTime,
      data: null,
      errorMessage,
    };
  }
};

module.exports = {
  executeApiTest,
};
