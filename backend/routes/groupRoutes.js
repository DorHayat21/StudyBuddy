const express = require('express');
const {
  createGroup,
  getMyGroups,
  getGroups,
  searchGroups,
  getGroupById,
  getGroupStats,
  updateGroup,
  deleteGroup,
  joinGroup,
  approveMember,
} = require('../controllers/groupController');
const { protect } = require('../middlewares/authMiddleware');

const router = express.Router();

router.use(protect);

router.post('/', createGroup);
router.get('/mine', getMyGroups);
router.get('/search', searchGroups);
router.get('/', getGroups);
router.get('/:id/stats', getGroupStats);
router.get('/:id', getGroupById);
router.put('/:id', updateGroup);
router.delete('/:id', deleteGroup);
router.post('/:id/join', joinGroup);
router.post('/:id/approve', approveMember);

module.exports = router;
