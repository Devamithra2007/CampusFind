const pool = require('../config/db');
const fs = require('fs');
const path = require('path');

/**
 * Create a new Found Item report
 * POST /api/found-items
 */
const createFoundItem = async (req, res, next) => {
  try {
    const {
      item_name,
      itemName,
      category,
      itemCategory,
      date_found,
      itemDate,
      time_found,
      itemTime,
      location,
      itemLocation,
      location_other,
      itemLocationOther,
      description,
      itemDescription,
      identifying_details,
      itemIdentifying,
      current_location,
      itemStorage,
      contact_method,
      contactMethod
    } = req.body;

    const name = (item_name || itemName || '').trim();
    const cat = (category || itemCategory || '').trim();
    const date = (date_found || itemDate || '').trim();
    const time = (time_found || itemTime || null);
    let loc = (location || itemLocation || '').trim();
    const locOther = (location_other || itemLocationOther || '').trim();
    const desc = (description || itemDescription || '').trim();
    const identifying = (identifying_details || itemIdentifying || '').trim();
    const storage = (current_location || itemStorage || 'Campus Security Main Desk').trim();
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
        message: 'Please provide the date when the item was found.'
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
        message: 'Date found cannot be in the future.'
      });
    }

    if (!loc) {
      return res.status(400).json({
        success: false,
        message: 'Please specify where the item was found.'
      });
    }

    if (!desc || desc.length < 10) {
      return res.status(400).json({
        success: false,
        message: 'Description must be at least 10 characters long.'
      });
    }

    // Image path from multer or body
    let imagePath = null;
    if (req.file) {
      imagePath = 'uploads/' + req.file.filename;
    } else if (req.body.image_path) {
      imagePath = req.body.image_path;
    }

    const userId = req.user ? req.user.id : null;

    const [result] = await pool.query(
      `INSERT INTO found_items (
        user_id, item_name, category, date_found, time_found, location,
        description, identifying_details, current_location, contact_method,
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
        storage,
        contact,
        imagePath
      ]
    );

    const ticketId = `CF-2026-F${1000 + result.insertId}`;

    return res.status(201).json({
      success: true,
      message: 'Found item reported successfully',
      ticketId,
      itemId: result.insertId,
      item: {
        id: result.insertId,
        user_id: userId,
        item_name: name,
        category: cat,
        date_found: date,
        time_found: time,
        location: loc,
        description: desc,
        identifying_details: identifying,
        current_location: storage,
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
 * Get all Found Items with search, filter, and pagination support
 * GET /api/found-items
 */
const getFoundItems = async (req, res, next) => {
  try {
    const { search, category, location, status, my } = req.query;

    let query = `
      SELECT 
        f.*,
        u.full_name AS finder_name,
        u.email AS finder_email,
        u.role AS finder_role
      FROM found_items f
      LEFT JOIN users u ON f.user_id = u.id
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
      query += ' AND f.user_id = ?';
      params.push(req.user.id);
    }

    // Filter by status if provided
    if (status && status !== 'All') {
      query += ' AND f.status = ?';
      params.push(status);
    }

    // Filter by category
    if (category && category !== 'All') {
      query += ' AND LOWER(f.category) = LOWER(?)';
      params.push(category);
    }

    // Filter by location
    if (location && location !== 'All') {
      query += ' AND LOWER(f.location) LIKE LOWER(?)';
      params.push(`%${location}%`);
    }

    // Keyword search
    if (search && search.trim() !== '') {
      const term = `%${search.trim()}%`;
      query += ` AND (
        f.item_name LIKE ? OR
        f.description LIKE ? OR
        f.location LIKE ? OR
        f.category LIKE ? OR
        f.current_location LIKE ?
      )`;
      params.push(term, term, term, term, term);
    }

    query += ' ORDER BY f.created_at DESC';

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
 * Get Single Found Item by ID
 * GET /api/found-items/:id
 */
const getFoundItemById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const [rows] = await pool.query(
      `SELECT 
        f.*,
        u.full_name AS finder_name,
        u.email AS finder_email,
        u.role AS finder_role
      FROM found_items f
      LEFT JOIN users u ON f.user_id = u.id
      WHERE f.id = ?`,
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Found item not found.'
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
 * Update Found Item
 * PUT /api/found-items/:id
 */
const updateFoundItem = async (req, res, next) => {
  try {
    const { id } = req.params;

    const [existing] = await pool.query(
      'SELECT * FROM found_items WHERE id = ?',
      [id]
    );

    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Found item not found.'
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
      date_found,
      time_found,
      location,
      description,
      identifying_details,
      current_location,
      contact_method,
      status
    } = req.body;

    const updatedName = item_name !== undefined ? item_name : item.item_name;
    const updatedCategory = category !== undefined ? category : item.category;
    const updatedDate = date_found !== undefined ? date_found : item.date_found;
    const updatedTime = time_found !== undefined ? time_found : item.time_found;
    const updatedLocation = location !== undefined ? location : item.location;
    const updatedDesc = description !== undefined ? description : item.description;
    const updatedIdentifying = identifying_details !== undefined ? identifying_details : item.identifying_details;
    const updatedStorage = current_location !== undefined ? current_location : item.current_location;
    const updatedContact = contact_method !== undefined ? contact_method : item.contact_method;
    const updatedStatus = status !== undefined ? status : item.status;

    const allowedStatuses = ['active', 'matched', 'claimed', 'returned', 'closed'];
    if (!allowedStatuses.includes(updatedStatus)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status. Allowed values: ${allowedStatuses.join(', ')}.`
      });
    }

    if (date_found !== undefined && isNaN(new Date(date_found).getTime())) {
      return res.status(400).json({
        success: false,
        message: 'Invalid date_found format.'
      });
    }

    let updatedImagePath = item.image_path;
    if (req.file) {
      updatedImagePath = 'uploads/' + req.file.filename;
    }

    await pool.query(
      `UPDATE found_items SET
        item_name = ?,
        category = ?,
        date_found = ?,
        time_found = ?,
        location = ?,
        description = ?,
        identifying_details = ?,
        current_location = ?,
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
        updatedStorage,
        updatedContact,
        updatedImagePath,
        updatedStatus,
        id
      ]
    );

    const [updatedRow] = await pool.query(
      'SELECT * FROM found_items WHERE id = ?',
      [id]
    );

    return res.status(200).json({
      success: true,
      message: 'Found item updated successfully',
      item: updatedRow[0]
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Delete Found Item
 * DELETE /api/found-items/:id
 */
const deleteFoundItem = async (req, res, next) => {
  try {
    const { id } = req.params;

    const [existing] = await pool.query(
      'SELECT * FROM found_items WHERE id = ?',
      [id]
    );

    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Found item not found.'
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

    // Remove file if local
    if (item.image_path && item.image_path.startsWith('uploads/')) {
      const fullPath = path.join(__dirname, '..', item.image_path);
      if (fs.existsSync(fullPath)) {
        fs.unlinkSync(fullPath);
      }
    }

    await pool.query('DELETE FROM found_items WHERE id = ?', [id]);

    return res.status(200).json({
      success: true,
      message: 'Found item deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createFoundItem,
  getFoundItems,
  getFoundItemById,
  updateFoundItem,
  deleteFoundItem
};
