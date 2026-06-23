const express = require('express');
const { updateProfile, getProfileStats } = require('../controllers/userController');
const { protect } = require('../middlewares/authMiddleware');

const router = express.Router();

router.use(protect);
router.get('/profile/stats', getProfileStats);
router.put('/profile', updateProfile);

module.exports = router;
