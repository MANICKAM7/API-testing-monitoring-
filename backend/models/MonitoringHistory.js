const mongoose = require('mongoose');

const monitoringHistorySchema = new mongoose.Schema(
  {
    api: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ApiEndpoint',
      required: true,
      index: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    previousStatus: {
      type: String,
      enum: ['INITIAL', 'SUCCESS', 'FAILURE'],
      default: 'INITIAL',
    },
    status: {
      type: String,
      enum: ['SUCCESS', 'FAILURE'],
      required: true,
    },
    result: {
      type: String,
      enum: ['SUCCESS', 'FAILURE'],
      required: true,
    },
    statusCode: {
      type: Number,
      default: null,
    },
    responseTime: {
      type: Number,
      required: true,
    },
    errorMessage: {
      type: String,
      default: '',
    },
    checkedAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('MonitoringHistory', monitoringHistorySchema);
