const express = require('express');
const router = express.Router();
const {
  createClaim,
  getMyClaims,
  getAllClaims,
  approveClaim,
  rejectClaim
} = require('../controllers/claimController');
const {
  authenticate,
  authorizeStaffOrAdmin
} = require('../middleware/authMiddleware');

// User claim endpoints
router.post('/', authenticate, createClaim);
router.get('/my', authenticate, getMyClaims);

// Admin & Staff claim management endpoints
router.get('/', authenticate, authorizeStaffOrAdmin, getAllClaims);
router.put('/:id/approve', authenticate, authorizeStaffOrAdmin, approveClaim);
router.put('/:id/reject', authenticate, authorizeStaffOrAdmin, rejectClaim);

module.exports = router;
