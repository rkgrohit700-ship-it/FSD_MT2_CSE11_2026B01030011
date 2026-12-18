const mongoose = require('mongoose');
const Room = require('../models/Room');
const handleControllerError = require('../utils/handleControllerError');

const DUPLICATE_ROOM_MSG = 'Room number already exists';

/**
 * Normalize incoming room payload so camelCase, snake_case, and comma-separated
 * amenities are all handled consistently.
 */
const extractRoomData = (body = {}) => {
  const payload = {};

  const roomNumber = body.roomNumber ?? body.room_number ?? body.roomnumber;
  if (roomNumber !== undefined) payload.roomNumber = String(roomNumber).trim();

  const roomType = body.roomType ?? body.room_type ?? body.roomtype;
  if (roomType !== undefined) payload.roomType = roomType;

  const pricePerNight = body.pricePerNight ?? body.price_per_night ?? body.pricepernight;
  if (pricePerNight !== undefined) payload.pricePerNight = Number(pricePerNight);

  const capacity = body.capacity;
  if (capacity !== undefined) payload.capacity = Number(capacity);

  if (body.amenities !== undefined) {
    if (Array.isArray(body.amenities)) {
      payload.amenities = body.amenities
        .map((item) => String(item).trim())
        .filter(Boolean);
    } else if (typeof body.amenities === 'string') {
      payload.amenities = body.amenities
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean);
    } else {
      payload.amenities = body.amenities;
    }
  }

  if (body.status !== undefined) payload.status = body.status;

  return payload;
};

const handleRoomError = (res, error) =>
  handleControllerError(res, error, DUPLICATE_ROOM_MSG);

// POST /api/rooms
const createRoom = async (req, res) => {
  try {
    const roomData = extractRoomData(req.body);
    const room = await Room.create(roomData);
    return res.status(201).json({
      success: true,
      message: 'Room created successfully',
      data: room,
    });
  } catch (error) {
    return handleRoomError(res, error);
  }
};

// GET /api/rooms
const getAllRooms = async (req, res) => {
  try {
    const { roomType, status, minPrice, maxPrice, capacity, search } = req.query;
    const filter = {};

    if (roomType) filter.roomType = String(roomType).trim().toLowerCase();
    if (status) {
      const normalized = String(status).trim().toLowerCase();
      filter.status = normalized === 'maintainance' ? 'maintenance' : normalized;
    }
    if (capacity !== undefined && capacity !== '') {
      filter.capacity = { $gte: Number(capacity) };
    }
    if (minPrice !== undefined || maxPrice !== undefined) {
      filter.pricePerNight = {};
      if (minPrice !== undefined && minPrice !== '') filter.pricePerNight.$gte = Number(minPrice);
      if (maxPrice !== undefined && maxPrice !== '') filter.pricePerNight.$lte = Number(maxPrice);
      if (Object.keys(filter.pricePerNight).length === 0) delete filter.pricePerNight;
    }
    if (search) {
      const regex = new RegExp(String(search).trim(), 'i');
      filter.$or = [{ roomNumber: regex }, { amenities: regex }];
    }

    const rooms = await Room.find(filter).sort({ createdAt: -1 });
    return res.status(200).json({
      success: true,
      count: rooms.length,
      data: rooms,
    });
  } catch (error) {
    return handleRoomError(res, error);
  }
};

// GET /api/rooms/:id
const getRoomById = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid room ID',
      });
    }

    const room = await Room.findById(id);
    if (!room) {
      return res.status(404).json({
        success: false,
        message: 'Room not found',
      });
    }

    return res.status(200).json({
      success: true,
      data: room,
    });
  } catch (error) {
    return handleRoomError(res, error);
  }
};

// PUT /api/rooms/:id
const updateRoom = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid room ID',
      });
    }

    const updates = extractRoomData(req.body);
    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No valid fields provided for update',
      });
    }

    const room = await Room.findByIdAndUpdate(id, updates, {
      returnDocument: 'after',
      runValidators: true,
    });

    if (!room) {
      return res.status(404).json({
        success: false,
        message: 'Room not found',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Room updated successfully',
      data: room,
    });
  } catch (error) {
    return handleRoomError(res, error);
  }
};

// DELETE /api/rooms/:id
const deleteRoom = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid room ID',
      });
    }

    const room = await Room.findByIdAndDelete(id);
    if (!room) {
      return res.status(404).json({
        success: false,
        message: 'Room not found',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Room deleted successfully',
      data: room,
    });
  } catch (error) {
    return handleRoomError(res, error);
  }
};

module.exports = {
  createRoom,
  getAllRooms,
  getRoomById,
  updateRoom,
  deleteRoom,
};
