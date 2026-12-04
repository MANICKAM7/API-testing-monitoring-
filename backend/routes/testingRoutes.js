const express = require('express');
const { runApiTest } = require('../controllers/testingController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/send', protect, runApiTest);

module.exports = router;
