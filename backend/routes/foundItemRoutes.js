const express = require('express');
const router = express.Router();
const {
  createFoundItem,
  getFoundItems,
  getFoundItemById,
  updateFoundItem,
  deleteFoundItem
} = require('../controllers/foundItemController');
const { authenticate, optionalAuth } = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');

router.post('/', optionalAuth, upload.single('image'), createFoundItem);
router.get('/', optionalAuth, getFoundItems);
router.get('/:id', getFoundItemById);
router.put('/:id', authenticate, upload.single('image'), updateFoundItem);
router.delete('/:id', authenticate, deleteFoundItem);

module.exports = router;
