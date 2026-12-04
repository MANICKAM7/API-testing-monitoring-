const express = require('express');
const {
  getApis,
  addApi,
  getApiDetails,
  checkApi,
  deleteApi,
} = require('../controllers/apiController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.route('/').get(getApis).post(addApi);
router.route('/:id').get(getApiDetails).delete(deleteApi);
router.post('/:id/check', checkApi);

module.exports = router;
