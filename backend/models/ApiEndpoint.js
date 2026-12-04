const mongoose = require('mongoose');

const responseSampleSchema = new mongoose.Schema(
  {
    responseTime: {
      type: Number,
      required: true,
    },
    status: {
      type: String,
      enum: ['SUCCESS', 'FAILURE'],
      required: true,
    },
    statusCode: {
      type: Number,
      default: null,
    },
    checkedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const apiEndpointSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'API name is required'],
      trim: true,
      minlength: [2, 'API name must be at least 2 characters'],
      maxlength: [80, 'API name cannot exceed 80 characters'],
    },
    url: {
      type: String,
      required: [true, 'API URL is required'],
      trim: true,
    },
    status: {
      type: String,
      enum: ['PENDING', 'SUCCESS', 'FAILURE'],
      default: 'PENDING',
    },
    result: {
      type: String,
      enum: ['PENDING', 'SUCCESS', 'FAILURE'],
      default: 'PENDING',
    },
    lastStatusCode: {
      type: Number,
      default: null,
    },
    lastResponseTime: {
      type: Number,
      default: null,
    },
    lastErrorMessage: {
      type: String,
      default: '',
    },
    lastCheckedAt: {
      type: Date,
      default: null,
    },
    // Stores the latest 20 checks for response-time visualization
    recentResponseTimes: {
      type: [responseSampleSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('ApiEndpoint', apiEndpointSchema);
