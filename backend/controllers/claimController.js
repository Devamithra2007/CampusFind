const pool = require('../config/db');

/**
 * Submit an ownership claim for an item
 * POST /api/claims
 */
const createClaim = async (req, res, next) => {
  try {
    const { item_type, item_id, itemId, itemType, proof } = req.body;

    const actualItemType = (item_type || itemType || 'found').toLowerCase();
    const actualItemId = parseInt(item_id || itemId, 10);
    const actualProof = (proof || '').trim();

    if (!['lost', 'found'].includes(actualItemType)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid item_type. Must be "lost" or "found".'
      });
    }

    if (!actualItemId || isNaN(actualItemId)) {
      return res.status(400).json({
        success: false,
        message: 'A valid item_id is required.'
      });
    }

    if (!actualProof || actualProof.length < 5) {
      return res.status(400).json({
        success: false,
        message: 'Please provide detailed proof of ownership (at least 5 characters).'
      });
    }

    // Verify item exists
    const tableName = actualItemType === 'found' ? 'found_items' : 'lost_items';
    const [itemRows] = await pool.query(`SELECT id, item_name, status FROM ${tableName} WHERE id = ?`, [actualItemId]);

    if (itemRows.length === 0) {
      return res.status(404).json({
        success: false,
        message: `Item not found in ${actualItemType} items catalog.`
      });
    }

    const targetItem = itemRows[0];

    // Check if user already submitted a pending claim for this item
    const [existingClaims] = await pool.query(
      `SELECT id FROM claim_requests 
       WHERE item_type = ? AND item_id = ? AND claimant_id = ? AND status = 'pending'`,
      [actualItemType, actualItemId, req.user.id]
    );

    if (existingClaims.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'You already have a pending claim submitted for this item.'
      });
    }

    // Insert claim
    const [result] = await pool.query(
      `INSERT INTO claim_requests (item_type, item_id, claimant_id, proof, status)
       VALUES (?, ?, ?, ?, 'pending')`,
      [actualItemType, actualItemId, req.user.id, actualProof]
    );

    const ticketId = `CF-CLAIM-${result.insertId}`;

    return res.status(201).json({
      success: true,
      message: 'Claim submitted successfully. Campus administration has received your verification info.',
      ticketId,
      claim: {
        id: result.insertId,
        item_type: actualItemType,
        item_id: actualItemId,
        item_name: targetItem.item_name,
        claimant_id: req.user.id,
        claimant_name: req.user.full_name,
        proof: actualProof,
        status: 'pending'
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get claims submitted by the logged-in user
 * GET /api/claims/my
 */
const getMyClaims = async (req, res, next) => {
  try {
    const [claims] = await pool.query(
      `SELECT 
        c.*,
        CASE 
          WHEN c.item_type = 'found' THEN f.item_name
          WHEN c.item_type = 'lost' THEN l.item_name
          ELSE 'Unknown Item'
        END AS item_name,
        CASE 
          WHEN c.item_type = 'found' THEN f.category
          WHEN c.item_type = 'lost' THEN l.category
          ELSE NULL
        END AS item_category,
        CASE 
          WHEN c.item_type = 'found' THEN f.location
          WHEN c.item_type = 'lost' THEN l.location
          ELSE NULL
        END AS item_location
      FROM claim_requests c
      LEFT JOIN found_items f ON c.item_type = 'found' AND c.item_id = f.id
      LEFT JOIN lost_items l ON c.item_type = 'lost' AND c.item_id = l.id
      WHERE c.claimant_id = ?
      ORDER BY c.created_at DESC`,
      [req.user.id]
    );

    return res.status(200).json({
      success: true,
      count: claims.length,
      claims
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get all claims (Admin / Staff view)
 * GET /api/claims
 */
const getAllClaims = async (req, res, next) => {
  try {
    const { status } = req.query;

    let query = `
      SELECT 
        c.*,
        u.full_name AS claimant_name,
        u.student_staff_id AS claimant_campus_id,
        u.email AS claimant_email,
        u.role AS claimant_role,
        CASE 
          WHEN c.item_type = 'found' THEN f.item_name
          WHEN c.item_type = 'lost' THEN l.item_name
          ELSE 'Unknown Item'
        END AS item_name,
        CASE 
          WHEN c.item_type = 'found' THEN f.status
          WHEN c.item_type = 'lost' THEN l.status
          ELSE NULL
        END AS item_status
      FROM claim_requests c
      JOIN users u ON c.claimant_id = u.id
      LEFT JOIN found_items f ON c.item_type = 'found' AND c.item_id = f.id
      LEFT JOIN lost_items l ON c.item_type = 'lost' AND c.item_id = l.id
      WHERE 1=1
    `;
    const params = [];

    if (status && status !== 'All') {
      query += ' AND c.status = ?';
      params.push(status);
    }

    query += ' ORDER BY c.created_at DESC';

    const [claims] = await pool.query(query, params);

    return res.status(200).json({
      success: true,
      count: claims.length,
      claims
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Approve a Claim Request (Admin / Staff only)
 * PUT /api/claims/:id/approve
 */
const approveClaim = async (req, res, next) => {
  try {
    const { id } = req.params;

    const [existing] = await pool.query(
      'SELECT * FROM claim_requests WHERE id = ?',
      [id]
    );

    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Claim request not found.'
      });
    }

    const claim = existing[0];

    // Update claim status to approved
    await pool.query(
      "UPDATE claim_requests SET status = 'approved' WHERE id = ?",
      [id]
    );

    // Update corresponding item status to 'claimed'
    const tableName = claim.item_type === 'found' ? 'found_items' : 'lost_items';
    await pool.query(
      `UPDATE ${tableName} SET status = 'claimed' WHERE id = ?`,
      [claim.item_id]
    );

    return res.status(200).json({
      success: true,
      message: 'Claim has been approved successfully. Item status updated to claimed.'
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Reject a Claim Request (Admin / Staff only)
 * PUT /api/claims/:id/reject
 */
const rejectClaim = async (req, res, next) => {
  try {
    const { id } = req.params;

    const [existing] = await pool.query(
      'SELECT * FROM claim_requests WHERE id = ?',
      [id]
    );

    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Claim request not found.'
      });
    }

    // Update claim status to rejected
    await pool.query(
      "UPDATE claim_requests SET status = 'rejected' WHERE id = ?",
      [id]
    );

    return res.status(200).json({
      success: true,
      message: 'Claim has been rejected.'
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createClaim,
  getMyClaims,
  getAllClaims,
  approveClaim,
  rejectClaim
};
