const axios = require('axios');
const cron = require('node-cron');
const dns = require('dns').promises;
const net = require('net');
const ApiEndpoint = require('../models/ApiEndpoint');
const MonitoringHistory = require('../models/MonitoringHistory');

/**
 * Check whether an IPv4 address belongs to a private, loopback, or reserved range.
 */
const isPrivateIPv4 = (ip) => {
  const parts = ip.split('.').map(Number);
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
    return true;
  }

  const [a, b] = parts;
  if (a === 0) return true; // 0.0.0.0/8
  if (a === 10) return true; // 10.0.0.0/8
  if (a === 127) return true; // 127.0.0.0/8 (loopback)
  if (a === 169 && b === 254) return true; // 169.254.0.0/16 (link-local / metadata)
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
  if (a === 192 && b === 168) return true; // 192.168.0.0/16
  if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 (CGNAT)
  if (a >= 224) return true; // Multicast & reserved

  return false;
};

/**
 * Check whether an IPv6 address belongs to a loopback, link-local, or private range.
 */
const isPrivateIPv6 = (ip) => {
  const normalized = ip.toLowerCase();

  if (normalized === '::' || normalized === '::1') {
    return true;
  }

  // IPv4-mapped IPv6 addresses like ::ffff:127.0.0.1
  if (normalized.startsWith('::ffff:')) {
    const mappedIpv4 = normalized.replace('::ffff:', '');
    if (net.isIPv4(mappedIpv4)) {
      return isPrivateIPv4(mappedIpv4);
    }
  }

  // Unique local addresses (fc00::/7) and link-local (fe80::/10)
  if (
    normalized.startsWith('fc') ||
    normalized.startsWith('fd') ||
    normalized.startsWith('fe8') ||
    normalized.startsWith('fe9') ||
    normalized.startsWith('fea') ||
    normalized.startsWith('feb')
  ) {
    return true;
  }

  return false;
};

/**
 * Check whether an IP address (v4 or v6) is private or internal.
 */
const isPrivateIp = (ip) => {
  const version = net.isIP(ip);
  if (version === 4) return isPrivateIPv4(ip);
  if (version === 6) return isPrivateIPv6(ip);
  return true;
};

/**
 * Validate URL format and block localhost / private / internal IPs (SSRF protection).
 */
const validatePublicUrl = async (rawUrl) => {
  let parsedUrl;
  try {
    parsedUrl = new URL(rawUrl);
  } catch {
    throw new Error('Please provide a valid URL including http:// or https://.');
  }

  if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
    throw new Error('Only HTTP and HTTPS protocols are allowed.');
  }

  const hostname = parsedUrl.hostname.toLowerCase();

  if (
    hostname === 'localhost' ||
    hostname.endsWith('.localhost') ||
    hostname.endsWith('.local') ||
    hostname.endsWith('.internal')
  ) {
    throw new Error('Monitoring localhost or internal hostnames is not allowed.');
  }

  // If hostname is a raw IP address, validate it directly
  if (net.isIP(hostname)) {
    if (isPrivateIp(hostname)) {
      throw new Error('Monitoring private or internal IP addresses is not allowed.');
    }
    return parsedUrl.toString();
  }

  // Resolve hostname and verify none of its IP addresses are private
  try {
    const records = await dns.lookup(hostname, { all: true });
    if (!records || records.length === 0) {
      throw new Error('Unable to resolve hostname.');
    }

    for (const record of records) {
      if (isPrivateIp(record.address)) {
        throw new Error('URL resolves to a private or internal IP address.');
      }
    }
  } catch (err) {
    if (err.message.includes('private') || err.message.includes('resolve')) {
      throw err;
    }
    throw new Error(`DNS resolution failed for ${hostname}.`);
  }

  return parsedUrl.toString();
};

/**
 * Perform a real HTTP check against an ApiEndpoint document,
 * update its latest state, and record history only when status changes.
 */
const checkApiEndpoint = async (apiDoc) => {
  const checkedAt = new Date();
  const previousStatus = apiDoc.status;

  let status = 'FAILURE';
  let result = 'FAILURE';
  let statusCode = null;
  let errorMessage = '';
  let responseTime = 0;

  const startTime = process.hrtime.bigint();

  try {
    // Re-validate URL before each request to prevent DNS rebinding SSRF
    await validatePublicUrl(apiDoc.url);

    const response = await axios.get(apiDoc.url, {
      timeout: 10000,
      maxRedirects: 3,
      maxContentLength: 2 * 1024 * 1024,
      maxBodyLength: 2 * 1024 * 1024,
      validateStatus: () => true,
      headers: {
        'User-Agent': 'APIWatch-Monitor/1.0',
      },
    });

    const endTime = process.hrtime.bigint();
    responseTime = Math.max(1, Math.round(Number(endTime - startTime) / 1e6));
    statusCode = response.status;

    if (statusCode >= 200 && statusCode < 400) {
      status = 'SUCCESS';
      result = 'SUCCESS';
      errorMessage = '';
    } else {
      status = 'FAILURE';
      result = 'FAILURE';
      errorMessage = `HTTP ${statusCode} ${response.statusText || 'Error'}`.trim();
    }
  } catch (error) {
    const endTime = process.hrtime.bigint();
    responseTime = Math.max(1, Math.round(Number(endTime - startTime) / 1e6));
    status = 'FAILURE';
    result = 'FAILURE';
    statusCode = null;

    if (error.code === 'ECONNABORTED') {
      errorMessage = 'Request timed out after 10000ms';
    } else if (error.code === 'ERR_FR_MAX_BODY_LENGTH_EXCEEDED' || error.message.includes('maxContentLength')) {
      errorMessage = 'Response exceeded 2MB size limit';
    } else {
      errorMessage = error.message || 'Network request failed';
    }
  }

  // Update latest status and metrics on the API document
  apiDoc.status = status;
  apiDoc.result = result;
  apiDoc.lastStatusCode = statusCode;
  apiDoc.lastResponseTime = responseTime;
  apiDoc.lastErrorMessage = errorMessage;
  apiDoc.lastCheckedAt = checkedAt;

  // Keep up to 20 recent response samples for charts
  const updatedSamples = [
    ...(apiDoc.recentResponseTimes || []),
    { responseTime, status, statusCode, checkedAt },
  ].slice(-20);
  apiDoc.recentResponseTimes = updatedSamples;

  await apiDoc.save();

  // Save history ONLY on initial check or when SUCCESS/FAILURE status changes
  const isInitialCheck = previousStatus === 'PENDING';
  const hasStatusChanged = previousStatus !== status;
  let historySaved = false;

  if (isInitialCheck || hasStatusChanged) {
    await MonitoringHistory.create({
      api: apiDoc._id,
      user: apiDoc.user,
      previousStatus: isInitialCheck ? 'INITIAL' : previousStatus,
      status,
      result,
      statusCode,
      responseTime,
      errorMessage,
      checkedAt,
    });
    historySaved = true;
  }

  return {
    api: apiDoc,
    historySaved,
    checkResult: {
      status,
      result,
      statusCode,
      responseTime,
      errorMessage,
      checkedAt,
    },
  };
};

/**
 * Run monitoring checks for all registered APIs in small batches.
 */
const runAllApiChecks = async () => {
  try {
    const apis = await ApiEndpoint.find();
    if (apis.length === 0) return;

    const batchSize = 5;
    for (let i = 0; i < apis.length; i += batchSize) {
      const batch = apis.slice(i, i + batchSize);
      await Promise.allSettled(batch.map((api) => checkApiEndpoint(api)));
    }

    console.log(`[Cron] Completed scheduled check for ${apis.length} API(s).`);
  } catch (error) {
    console.error(`[Cron] Scheduled monitoring error: ${error.message}`);
  }
};

/**
 * Start the automatic 5-minute monitoring cron job.
 */
const startMonitoringCron = () => {
  const task = cron.schedule('*/5 * * * *', () => {
    runAllApiChecks();
  });

  console.log('Automatic API monitoring cron scheduled (every 5 minutes).');
  return task;
};

module.exports = {
  validatePublicUrl,
  checkApiEndpoint,
  runAllApiChecks,
  startMonitoringCron,
};
