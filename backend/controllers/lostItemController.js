const pool = require('../config/db');
const fs = require('fs');
const path = require('path');

/**
 * Create a new Lost Item report
 * POST /api/lost-items
 */
const createLostItem = async (req, res, next) => {
  try {
    const {
      item_name,
      itemName,
      category,
      itemCategory,
      date_lost,
      itemDate,
      time_lost,
      itemTime,
      location,
      itemLocation,
      location_other,
      itemLocationOther,
      description,
      itemDescription,
      identifying_details,
      itemIdentifying,
      approximate_value,
      itemValue,
      contact_method,
      contactMethod
    } = req.body;

    const name = (item_name || itemName || '').trim();
    const cat = (category || itemCategory || '').trim();
    const date = (date_lost || itemDate || '').trim();
    const time = (time_lost || itemTime || null);
    let loc = (location || itemLocation || '').trim();
    const locOther = (location_other || itemLocationOther || '').trim();
    const desc = (description || itemDescription || '').trim();
    const identifying = (identifying_details || itemIdentifying || '').trim();
    const value = (approximate_value || itemValue || '').trim();
    const contact = (contact_method || contactMethod || 'Email').trim();

    // If location is "Other" and extra details provided
    if (loc.toLowerCase() === 'other' && locOther) {
      loc = `Other: ${locOther}`;
    }

    // Validation
    if (!name || name.length < 3) {
      return res.status(400).json({
        success: false,
        message: 'Item name is required and must be at least 3 characters long.'
      });
    }

    if (!cat) {
      return res.status(400).json({
        success: false,
        message: 'Please specify an item category.'
      });
    }

    if (!date) {
      return res.status(400).json({
        success: false,
        message: 'Please provide the date when the item was lost.'
      });
    }

    // Check valid and non-future date
    const selectedDate = new Date(date);
    if (isNaN(selectedDate.getTime())) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid date (YYYY-MM-DD).'
      });
    }
    const today = new Date();
    today.setHours(23, 59, 59, 999);
    if (selectedDate > today) {
      return res.status(400).json({
        success: false,
        message: 'Date lost cannot be in the future.'
      });
    }

    if (!loc) {
      return res.status(400).json({
        success: false,
        message: 'Please specify the campus location where the item was lost.'
      });
    }

    if (!desc || desc.length < 10) {
      return res.status(400).json({
        success: false,
        message: 'Description must be at least 10 characters long.'
      });
    }

    // Image path from multer if uploaded
    let imagePath = null;
    if (req.file) {
      imagePath = 'uploads/' + req.file.filename;
    } else if (req.body.image_path) {
      imagePath = req.body.image_path;
    }

    const userId = req.user ? req.user.id : null;

    const [result] = await pool.query(
      `INSERT INTO lost_items (
        user_id, item_name, category, date_lost, time_lost, location,
        description, identifying_details, approximate_value, contact_method,
        image_path, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active')`,
      [
        userId,
        name,
        cat,
        date,
        time || null,
        loc,
        desc,
        identifying || null,
        value || null,
        contact,
        imagePath
      ]
    );

    const ticketId = `CF-2026-L${1000 + result.insertId}`;

    return res.status(201).json({
      success: true,
      message: 'Lost item reported successfully',
      ticketId,
      itemId: result.insertId,
      item: {
        id: result.insertId,
        user_id: userId,
        item_name: name,
        category: cat,
        date_lost: date,
        time_lost: time,
        location: loc,
        description: desc,
        identifying_details: identifying,
        approximate_value: value,
        contact_method: contact,
        image_path: imagePath,
        status: 'active'
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get all Lost Items with search, filter, and pagination support
 * GET /api/lost-items
 */
const getLostItems = async (req, res, next) => {
  try {
    const { search, category, location, status, my } = req.query;

    let query = `
      SELECT 
        l.*,
        u.full_name AS reporter_name,
        u.email AS reporter_email,
        u.role AS reporter_role
      FROM lost_items l
      LEFT JOIN users u ON l.user_id = u.id
      WHERE 1=1
    `;
    const params = [];

    // Filter by user's own items
    if (my === 'true') {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          message: 'Authentication required to view your items.'
        });
      }
      query += ' AND l.user_id = ?';
      params.push(req.user.id);
    }

    // Filter by status if provided
    if (status && status !== 'All') {
      query += ' AND l.status = ?';
      params.push(status);
    }

    // Filter by category
    if (category && category !== 'All') {
      query += ' AND LOWER(l.category) = LOWER(?)';
      params.push(category);
    }

    // Filter by location
    if (location && location !== 'All') {
      query += ' AND LOWER(l.location) LIKE LOWER(?)';
      params.push(`%${location}%`);
    }

    // Keyword search
    if (search && search.trim() !== '') {
      const term = `%${search.trim()}%`;
      query += ` AND (
        l.item_name LIKE ? OR
        l.description LIKE ? OR
        l.location LIKE ? OR
        l.category LIKE ?
      )`;
      params.push(term, term, term, term);
    }

    query += ' ORDER BY l.created_at DESC';

    const [rows] = await pool.query(query, params);

    return res.status(200).json({
      success: true,
      count: rows.length,
      items: rows
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get Single Lost Item by ID
 * GET /api/lost-items/:id
 */
const getLostItemById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const [rows] = await pool.query(
      `SELECT 
        l.*,
        u.full_name AS reporter_name,
        u.email AS reporter_email,
        u.role AS reporter_role
      FROM lost_items l
      LEFT JOIN users u ON l.user_id = u.id
      WHERE l.id = ?`,
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Lost item not found.'
      });
    }

    return res.status(200).json({
      success: true,
      item: rows[0]
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Update Lost Item
 * PUT /api/lost-items/:id
 */
const updateLostItem = async (req, res, next) => {
  try {
    const { id } = req.params;

    // Check item exists
    const [existing] = await pool.query(
      'SELECT * FROM lost_items WHERE id = ?',
      [id]
    );

    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Lost item not found.'
      });
    }

    const item = existing[0];

    // Authorization: Owner or Admin/Staff
    const isOwner = req.user && req.user.id === item.user_id;
    const isStaffOrAdmin = req.user && (req.user.role === 'admin' || req.user.role === 'staff');

    if (!isOwner && !isStaffOrAdmin) {
      return res.status(403).json({
        success: false,
        message: 'Unauthorized. You do not have permission to modify this item.'
      });
    }

    const {
      item_name,
      category,
      date_lost,
      time_lost,
      location,
      description,
      identifying_details,
      approximate_value,
      contact_method,
      status
    } = req.body;

    const updatedName = item_name !== undefined ? item_name : item.item_name;
    const updatedCategory = category !== undefined ? category : item.category;
    const updatedDate = date_lost !== undefined ? date_lost : item.date_lost;
    const updatedTime = time_lost !== undefined ? time_lost : item.time_lost;
    const updatedLocation = location !== undefined ? location : item.location;
    const updatedDesc = description !== undefined ? description : item.description;
    const updatedIdentifying = identifying_details !== undefined ? identifying_details : item.identifying_details;
    const updatedValue = approximate_value !== undefined ? approximate_value : item.approximate_value;
    const updatedContact = contact_method !== undefined ? contact_method : item.contact_method;
    const updatedStatus = status !== undefined ? status : item.status;

    const allowedStatuses = ['active', 'matched', 'claimed', 'returned', 'closed'];
    if (!allowedStatuses.includes(updatedStatus)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status. Allowed values: ${allowedStatuses.join(', ')}.`
      });
    }

    if (date_lost !== undefined && isNaN(new Date(date_lost).getTime())) {
      return res.status(400).json({
        success: false,
        message: 'Invalid date_lost format.'
      });
    }

    let updatedImagePath = item.image_path;
    if (req.file) {
      updatedImagePath = 'uploads/' + req.file.filename;
    }

    await pool.query(
      `UPDATE lost_items SET
        item_name = ?,
        category = ?,
        date_lost = ?,
        time_lost = ?,
        location = ?,
        description = ?,
        identifying_details = ?,
        approximate_value = ?,
        contact_method = ?,
        image_path = ?,
        status = ?
      WHERE id = ?`,
      [
        updatedName,
        updatedCategory,
        updatedDate,
        updatedTime,
        updatedLocation,
        updatedDesc,
        updatedIdentifying,
        updatedValue,
        updatedContact,
        updatedImagePath,
        updatedStatus,
        id
      ]
    );

    const [updatedRow] = await pool.query(
      'SELECT * FROM lost_items WHERE id = ?',
      [id]
    );

    return res.status(200).json({
      success: true,
      message: 'Lost item updated successfully',
      item: updatedRow[0]
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Delete Lost Item
 * DELETE /api/lost-items/:id
 */
const deleteLostItem = async (req, res, next) => {
  try {
    const { id } = req.params;

    const [existing] = await pool.query(
      'SELECT * FROM lost_items WHERE id = ?',
      [id]
    );

    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Lost item not found.'
      });
    }

    const item = existing[0];
    const isOwner = req.user && req.user.id === item.user_id;
    const isAdmin = req.user && req.user.role === 'admin';

    if (!isOwner && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: 'Unauthorized. You do not have permission to delete this item.'
      });
    }

    // Optional: remove image file if it exists locally in uploads
    if (item.image_path && item.image_path.startsWith('uploads/')) {
      const fullPath = path.join(__dirname, '..', item.image_path);
      if (fs.existsSync(fullPath)) {
        fs.unlinkSync(fullPath);
      }
    }

    await pool.query('DELETE FROM lost_items WHERE id = ?', [id]);

    return res.status(200).json({
      success: true,
      message: 'Lost item deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createLostItem,
  getLostItems,
  getLostItemById,
  updateLostItem,
  deleteLostItem
};
