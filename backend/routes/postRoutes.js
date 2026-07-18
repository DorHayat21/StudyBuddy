const express = require('express');
const {
  createPost,
  getFeed,
  getMyPosts,
  searchPosts,
  getPostsByGroup,
  getPostById,
  updatePost,
  deletePost,
  addComment,
  toggleLike,
} = require('../controllers/postController');
const { protect } = require('../middlewares/authMiddleware');

const router = express.Router();

router.use(protect);

router.get('/feed', getFeed);
// Static routes must be registered before the dynamic '/:id' route
router.get('/mine', getMyPosts);
router.get('/search', searchPosts);
router.get('/group/:groupId', getPostsByGroup);
router.post('/', createPost);
router.post('/:id/comments', addComment);
router.post('/:id/like', toggleLike);
router.get('/:id', getPostById);
router.put('/:id', updatePost);
router.delete('/:id', deletePost);

module.exports = router;
