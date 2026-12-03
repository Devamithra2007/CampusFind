const express = require('express');
const router = express.Router();
const {
  createLostItem,
  getLostItems,
  getLostItemById,
  updateLostItem,
  deleteLostItem
} = require('../controllers/lostItemController');
const { authenticate, optionalAuth } = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');

router.post('/', optionalAuth, upload.single('image'), createLostItem);
router.get('/', optionalAuth, getLostItems);
router.get('/:id', getLostItemById);
router.put('/:id', authenticate, upload.single('image'), updateLostItem);
router.delete('/:id', authenticate, deleteLostItem);

module.exports = router;
