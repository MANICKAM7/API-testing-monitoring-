const ApiEndpoint = require('../models/ApiEndpoint');
const MonitoringHistory = require('../models/MonitoringHistory');
const { validatePublicUrl, checkApiEndpoint } = require('../services/monitorService');

/**
 * @desc    Get all APIs belonging to the authenticated user (with search & status filter)
 * @route   GET /api/apis
 * @access  Private
 */
const getApis = async (req, res, next) => {
  try {
    const { search = '', status = 'ALL' } = req.query;

    const query = { user: req.user._id };

    if (status && ['SUCCESS', 'FAILURE', 'PENDING'].includes(status.toUpperCase())) {
      query.status = status.toUpperCase();
    }

    if (search.trim()) {
      const escapedSearch = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escapedSearch, 'i');
      query.$or = [{ name: regex }, { url: regex }];
    }

    const apis = await ApiEndpoint.find(query).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: apis.length,
      apis,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Add a new API endpoint and run an initial monitoring check
 * @route   POST /api/apis
 * @access  Private
 */
const addApi = async (req, res, next) => {
  try {
    const { name, url } = req.body;

    if (!name || !url) {
      return res.status(400).json({
        success: false,
        message: 'API name and API URL are required.',
      });
    }

    // Validate URL format and block private/internal targets (SSRF protection)
    let validatedUrl;
    try {
      validatedUrl = await validatePublicUrl(url.trim());
    } catch (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError.message,
      });
    }

    const api = await ApiEndpoint.create({
      user: req.user._id,
      name: name.trim(),
      url: validatedUrl,
    });

    // Perform initial check so status and initial history are recorded immediately
    const { api: checkedApi } = await checkApiEndpoint(api);

    res.status(201).json({
      success: true,
      message: 'API added and initial check completed.',
      api: checkedApi,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single API details and its status-change history
 * @route   GET /api/apis/:id
 * @access  Private
 */
const getApiDetails = async (req, res, next) => {
  try {
    const api = await ApiEndpoint.findOne({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!api) {
      return res.status(404).json({
        success: false,
        message: 'API endpoint not found.',
      });
    }

    const history = await MonitoringHistory.find({
      api: api._id,
      user: req.user._id,
    }).sort({ checkedAt: -1 });

    res.status(200).json({
      success: true,
      api,
      history,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Manually trigger a monitoring check for an API
 * @route   POST /api/apis/:id/check
 * @access  Private
 */
const checkApi = async (req, res, next) => {
  try {
    const api = await ApiEndpoint.findOne({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!api) {
      return res.status(404).json({
        success: false,
        message: 'API endpoint not found.',
      });
    }

    const { api: updatedApi, historySaved, checkResult } = await checkApiEndpoint(api);

    res.status(200).json({
      success: true,
      message: 'Manual API check completed.',
      api: updatedApi,
      historySaved,
      checkResult,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete an API endpoint and its monitoring history
 * @route   DELETE /api/apis/:id
 * @access  Private
 */
const deleteApi = async (req, res, next) => {
  try {
    const api = await ApiEndpoint.findOne({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!api) {
      return res.status(404).json({
        success: false,
        message: 'API endpoint not found.',
      });
    }

    await MonitoringHistory.deleteMany({ api: api._id, user: req.user._id });
    await api.deleteOne();

    res.status(200).json({
      success: true,
      message: 'API deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getApis,
  addApi,
  getApiDetails,
  checkApi,
  deleteApi,
};
