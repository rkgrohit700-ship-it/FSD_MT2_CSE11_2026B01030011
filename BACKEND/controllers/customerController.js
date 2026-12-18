const mongoose = require('mongoose');
const Customer = require('../models/Customer');
const handleControllerError = require('../utils/handleControllerError');

const DUPLICATE_EMAIL_MSG = 'Customer with this email already exists';

/**
 * Normalize incoming customer payload so camelCase, snake_case, and common
 * aliases (e.g. name/fullName, contactNo, idProof) are handled consistently.
 */
const extractCustomerData = (body = {}) => {
  const payload = {};

  const customerName =
    body.customerName ?? body.customer_name ?? body.customername ?? body.name ?? body.fullName;
  if (customerName !== undefined) payload.customerName = String(customerName).trim();

  if (body.email !== undefined) payload.email = String(body.email).trim().toLowerCase();

  const phone = body.phone ?? body.phoneNumber ?? body.phone_number ?? body.contactNo ?? body.contact;
  if (phone !== undefined) payload.phone = String(phone).trim();

  if (body.address !== undefined) payload.address = String(body.address).trim();

  const idProofType =
    body.idProofType ?? body.id_proof_type ?? body.idprooftype ?? body.idProof;
  if (idProofType !== undefined) payload.idProofType = idProofType;

  return payload;
};

// POST /api/customers
const createCustomer = async (req, res) => {
  try {
    const customerData = extractCustomerData(req.body);
    const customer = await Customer.create(customerData);
    return res.status(201).json({
      success: true,
      message: 'Customer registered successfully',
      data: customer,
    });
  } catch (error) {
    return handleControllerError(res, error, DUPLICATE_EMAIL_MSG);
  }
};

// GET /api/customers
const getAllCustomers = async (req, res) => {
  try {
    const { idProofType, search } = req.query;
    const filter = {};

    if (idProofType) {
      const normalized = String(idProofType).trim().toLowerCase().replace(/[_-]+/g, ' ');
      filter.idProofType = normalized === 'driving license' ? 'driving licence' : normalized;
    }

    if (search) {
      const regex = new RegExp(String(search).trim(), 'i');
      filter.$or = [
        { customerName: regex },
        { email: regex },
        { phone: regex },
        { address: regex },
      ];
    }

    const customers = await Customer.find(filter).sort({ createdAt: -1 });
    return res.status(200).json({
      success: true,
      count: customers.length,
      data: customers,
    });
  } catch (error) {
    return handleControllerError(res, error, DUPLICATE_EMAIL_MSG);
  }
};

// GET /api/customers/:id
const getCustomerById = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid customer ID',
      });
    }

    const customer = await Customer.findById(id);
    if (!customer) {
      return res.status(404).json({
        success: false,
        message: 'Customer not found',
      });
    }

    return res.status(200).json({
      success: true,
      data: customer,
    });
  } catch (error) {
    return handleControllerError(res, error, DUPLICATE_EMAIL_MSG);
  }
};

// PUT /api/customers/:id
const updateCustomer = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid customer ID',
      });
    }

    const updates = extractCustomerData(req.body);
    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No valid fields provided for update',
      });
    }

    const customer = await Customer.findByIdAndUpdate(id, updates, {
      returnDocument: 'after',
      runValidators: true,
    });

    if (!customer) {
      return res.status(404).json({
        success: false,
        message: 'Customer not found',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Customer updated successfully',
      data: customer,
    });
  } catch (error) {
    return handleControllerError(res, error, DUPLICATE_EMAIL_MSG);
  }
};

// DELETE /api/customers/:id
const deleteCustomer = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid customer ID',
      });
    }

    const customer = await Customer.findByIdAndDelete(id);
    if (!customer) {
      return res.status(404).json({
        success: false,
        message: 'Customer not found',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Customer deleted successfully',
      data: customer,
    });
  } catch (error) {
    return handleControllerError(res, error, DUPLICATE_EMAIL_MSG);
  }
};

module.exports = {
  createCustomer,
  getAllCustomers,
  getCustomerById,
  updateCustomer,
  deleteCustomer,
};
