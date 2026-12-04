const ApiEndpoint = require('../models/ApiEndpoint');
const MonitoringHistory = require('../models/MonitoringHistory');

/**
 * @desc    Get dashboard summary statistics and recent status changes for the user
 * @route   GET /api/dashboard
 * @access  Private
 */
const getDashboardData = async (req, res, next) => {
  try {
    const userId = req.user._id;

    const apis = await ApiEndpoint.find({ user: userId }).lean();

    const totalApis = apis.length;
    const successApis = apis.filter((api) => api.status === 'SUCCESS').length;
    const failureApis = apis.filter((api) => api.status === 'FAILURE').length;
    const pendingApis = apis.filter((api) => api.status === 'PENDING').length;

    const checkedApis = apis.filter(
      (api) => typeof api.lastResponseTime === 'number' && api.lastResponseTime >= 0
    );

    const avgResponseTime =
      checkedApis.length > 0
        ? Math.round(
            checkedApis.reduce((sum, api) => sum + api.lastResponseTime, 0) /
              checkedApis.length
          )
        : 0;

    const recentChanges = await MonitoringHistory.find({ user: userId })
      .populate('api', 'name url')
      .sort({ checkedAt: -1 })
      .limit(10)
      .lean();

    res.status(200).json({
      success: true,
      stats: {
        totalApis,
        successApis,
        failureApis,
        pendingApis,
        avgResponseTime,
      },
      recentChanges,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getDashboardData,
};
