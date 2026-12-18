const mongoose = require('mongoose');
const Booking = require('../models/Booking');
const Customer = require('../models/Customer');
const Room = require('../models/Room');
const handleControllerError = require('../utils/handleControllerError');

const MS_PER_DAY = 1000 * 60 * 60 * 24;

const extractBookingData = (body = {}) => ({
  customerId: body.customerId ?? body.customer_id ?? body.customerid,
  roomId: body.roomId ?? body.room_id ?? body.roomid,
  checkInDate: body.checkInDate ?? body.check_in_date ?? body.checkindate,
  checkOutDate: body.checkOutDate ?? body.check_out_date ?? body.checkoutdate,
  numberOfGuests: body.numberOfGuests ?? body.number_of_guests ?? body.numberofguests,
  totalAmount: body.totalAmount ?? body.total_amount ?? body.totalamount ?? body.totalAmounts,
  bookingStatus: body.bookingStatus ?? body.booking_status ?? body.bookingstatus,
});

// POST /api/bookings
const createBooking = async (req, res) => {
  try {
    const raw = extractBookingData(req.body);

    if (!mongoose.isValidObjectId(raw.customerId)) {
      return res.status(400).json({ success: false, message: 'Valid customerId is required' });
    }
    if (!mongoose.isValidObjectId(raw.roomId)) {
      return res.status(400).json({ success: false, message: 'Valid roomId is required' });
    }

    const checkIn = new Date(raw.checkInDate);
    const checkOut = new Date(raw.checkOutDate);
    if (Number.isNaN(checkIn.getTime()) || Number.isNaN(checkOut.getTime())) {
      return res.status(400).json({
        success: false,
        message: 'Valid checkInDate and checkOutDate are required',
      });
    }
    if (checkOut <= checkIn) {
      return res.status(400).json({
        success: false,
        message: 'Check-out date must be after check-in date',
      });
    }

    const guests = Number(raw.numberOfGuests);
    if (!Number.isInteger(guests) || guests < 1) {
      return res.status(400).json({
        success: false,
        message: 'numberOfGuests must be a positive whole number',
      });
    }

    const [customer, room] = await Promise.all([
      Customer.findById(raw.customerId),
      Room.findById(raw.roomId),
    ]);

    if (!customer) {
      return res.status(404).json({ success: false, message: 'Customer not found' });
    }
    if (!room) {
      return res.status(404).json({ success: false, message: 'Room not found' });
    }
    if (room.status === 'maintenance') {
      return res.status(400).json({
        success: false,
        message: `Room ${room.roomNumber} is currently under maintenance`,
      });
    }
    if (guests > room.capacity) {
      return res.status(400).json({
        success: false,
        message: `Number of guests (${guests}) exceeds room capacity (${room.capacity})`,
      });
    }

    const overlapping = await Booking.findOne({
      roomId: room._id,
      bookingStatus: 'confirmed',
      checkInDate: { $lt: checkOut },
      checkOutDate: { $gt: checkIn },
    });

    if (overlapping) {
      return res.status(409).json({
        success: false,
        message: `Room ${room.roomNumber} is already booked for the selected dates`,
      });
    }

    const nights = Math.ceil((checkOut - checkIn) / MS_PER_DAY);
    const totalAmount =
      raw.totalAmount !== undefined && raw.totalAmount !== ''
        ? Number(raw.totalAmount)
        : nights * room.pricePerNight;

    const booking = await Booking.create({
      customerId: customer._id,
      roomId: room._id,
      checkInDate: checkIn,
      checkOutDate: checkOut,
      numberOfGuests: guests,
      totalAmount,
      ...(raw.bookingStatus !== undefined && { bookingStatus: raw.bookingStatus }),
    });

    const populated = await booking.populate([
      { path: 'customerId', select: 'customerName email phone' },
      { path: 'roomId', select: 'roomNumber roomType pricePerNight capacity' },
    ]);

    return res.status(201).json({
      success: true,
      message: 'Booking created successfully',
      data: populated,
    });
  } catch (error) {
    return handleControllerError(res, error);
  }
};

// GET /api/bookings
const getAllBookings = async (req, res) => {
  try {
    const { bookingStatus, roomId, customerId } = req.query;
    const filter = {};

    if (bookingStatus) {
      const normalized = String(bookingStatus).trim().toLowerCase();
      filter.bookingStatus = normalized === 'canceled' ? 'cancelled' : normalized;
    }
    if (roomId) {
      if (!mongoose.isValidObjectId(roomId)) {
        return res.status(400).json({ success: false, message: 'Invalid roomId filter' });
      }
      filter.roomId = roomId;
    }
    if (customerId) {
      if (!mongoose.isValidObjectId(customerId)) {
        return res.status(400).json({ success: false, message: 'Invalid customerId filter' });
      }
      filter.customerId = customerId;
    }

    const bookings = await Booking.find(filter)
      .populate('customerId', 'customerName email phone')
      .populate('roomId', 'roomNumber roomType pricePerNight capacity')
      .sort({ bookingDate: -1 });

    return res.status(200).json({
      success: true,
      count: bookings.length,
      data: bookings,
    });
  } catch (error) {
    return handleControllerError(res, error);
  }
};

// GET /api/bookings/:id
const getBookingById = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid booking ID' });
    }

    const booking = await Booking.findById(id)
      .populate('customerId', 'customerName email phone address idProofType')
      .populate('roomId', 'roomNumber roomType pricePerNight capacity amenities status');

    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    return res.status(200).json({
      success: true,
      data: booking,
    });
  } catch (error) {
    return handleControllerError(res, error);
  }
};

// GET /api/bookings/customer/:customerId
const getBookingsByCustomer = async (req, res) => {
  try {
    const { customerId } = req.params;
    if (!mongoose.isValidObjectId(customerId)) {
      return res.status(400).json({ success: false, message: 'Invalid customer ID' });
    }

    const customer = await Customer.findById(customerId);
    if (!customer) {
      return res.status(404).json({ success: false, message: 'Customer not found' });
    }

    const bookings = await Booking.find({ customerId })
      .populate('customerId', 'customerName email phone')
      .populate('roomId', 'roomNumber roomType pricePerNight capacity')
      .sort({ bookingDate: -1 });

    return res.status(200).json({
      success: true,
      count: bookings.length,
      data: bookings,
    });
  } catch (error) {
    return handleControllerError(res, error);
  }
};

// PUT /api/bookings/:id/cancel
const cancelBooking = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid booking ID' });
    }

    const booking = await Booking.findById(id);
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    if (booking.bookingStatus === 'cancelled') {
      return res.status(400).json({
        success: false,
        message: 'Booking is already cancelled',
      });
    }

    booking.bookingStatus = 'cancelled';
    await booking.save();

    const populated = await booking.populate([
      { path: 'customerId', select: 'customerName email phone' },
      { path: 'roomId', select: 'roomNumber roomType pricePerNight capacity' },
    ]);

    return res.status(200).json({
      success: true,
      message: 'Booking cancelled successfully',
      data: populated,
    });
  } catch (error) {
    return handleControllerError(res, error);
  }
};

module.exports = {
  createBooking,
  getAllBookings,
  getBookingById,
  getBookingsByCustomer,
  cancelBooking,
};
