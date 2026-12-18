const API_ROOT = 'http://localhost:5000';
const ROOMS_API = `${API_ROOT}/api/rooms`;
const CUSTOMERS_API = `${API_ROOT}/api/customers`;
const BOOKINGS_API = `${API_ROOT}/api/bookings`;

const apiStatusEl = document.getElementById('api-status');
const tabButtons = document.querySelectorAll('.tab-btn');
const tabSections = {
  rooms: document.getElementById('tab-rooms'),
  customers: document.getElementById('tab-customers'),
  bookings: document.getElementById('tab-bookings'),
};

const escapeHtml = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const showToast = (element, message, type = 'success') => {
  element.textContent = message;
  element.className = `toast ${type}`;
  setTimeout(() => {
    element.classList.add('hidden');
  }, 4000);
};

const checkHealth = async () => {
  try {
    const res = await fetch(`${API_ROOT}/`);
    if (res.ok) {
      apiStatusEl.textContent = 'API Connected';
      apiStatusEl.className = 'status-pill online';
      return;
    }
  } catch {
    // Handled below
  }
  apiStatusEl.textContent = 'API Offline';
  apiStatusEl.className = 'status-pill offline';
};

tabButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    const target = btn.dataset.tab;
    tabButtons.forEach((b) => b.classList.toggle('active', b === btn));
    Object.entries(tabSections).forEach(([key, section]) => {
      section.classList.toggle('hidden', key !== target);
    });
  });
});

// ======================== MODULE 1: ROOMS ========================
const roomForm = document.getElementById('room-form');
const roomFormTitle = document.getElementById('form-title');
const roomSubmitBtn = document.getElementById('submit-btn');
const roomCancelBtn = document.getElementById('cancel-edit-btn');
const roomIdInput = document.getElementById('room-id');
const roomsContainer = document.getElementById('rooms-container');
const roomCountEl = document.getElementById('room-count');
const roomToast = document.getElementById('toast');

const filterSearch = document.getElementById('filter-search');
const filterType = document.getElementById('filter-type');
const filterStatus = document.getElementById('filter-status');
const refreshBtn = document.getElementById('refresh-btn');
const roomDetailPanel = document.getElementById('room-detail-panel');
const roomDetailTitle = document.getElementById('detail-title');
const roomDetailJson = document.getElementById('detail-json');
const closeRoomDetailBtn = document.getElementById('close-detail-btn');

const resetRoomForm = () => {
  roomForm.reset();
  roomIdInput.value = '';
  roomFormTitle.textContent = 'Add New Room';
  roomSubmitBtn.textContent = 'Create Room';
  roomCancelBtn.classList.add('hidden');
};

const renderRooms = (rooms) => {
  if (typeof syncBookingRoomOptions === 'function') syncBookingRoomOptions(rooms);
  roomCountEl.textContent = rooms.length;
  if (!rooms.length) {
    roomsContainer.innerHTML =
      '<p class="empty-state">No rooms found. Add a room using the form.</p>';
    return;
  }

  roomsContainer.innerHTML = rooms
    .map((room) => {
      const createdDate = room.createdAt
        ? new Date(room.createdAt).toLocaleDateString()
        : '-';
      const amenitiesHtml = (room.amenities || [])
        .map((a) => `<span class="amenity-chip">${escapeHtml(a)}</span>`)
        .join('');

      return `
        <article class="room-item">
          <div>
            <div class="room-title">
              <span class="room-number">Room ${escapeHtml(room.roomNumber)}</span>
              <span class="badge badge-type">${escapeHtml(room.roomType)}</span>
              <span class="badge badge-${escapeHtml(room.status)}">${escapeHtml(room.status)}</span>
            </div>
            <div class="room-meta">
              ₹${Number(room.pricePerNight).toLocaleString()} / night &bull;
              Capacity: ${room.capacity} guest(s) &bull;
              Created: ${createdDate}
            </div>
            <div class="amenities-wrap">
              ${amenitiesHtml || '<span class="amenity-chip">No amenities listed</span>'}
            </div>
          </div>
          <div class="room-actions">
            <button type="button" class="btn btn-secondary" data-action="view" data-id="${escapeHtml(room._id)}">View</button>
            <button type="button" class="btn btn-secondary" data-action="edit" data-id="${escapeHtml(room._id)}">Edit</button>
            <button type="button" class="btn btn-danger" data-action="delete" data-id="${escapeHtml(room._id)}" data-label="${escapeHtml(room.roomNumber)}">Delete</button>
          </div>
        </article>
      `;
    })
    .join('');
};

const loadRooms = async () => {
  const params = new URLSearchParams();
  if (filterSearch.value.trim()) params.set('search', filterSearch.value.trim());
  if (filterType.value) params.set('roomType', filterType.value);
  if (filterStatus.value) params.set('status', filterStatus.value);

  const query = params.toString() ? `?${params.toString()}` : '';
  try {
    const res = await fetch(`${ROOMS_API}${query}`);
    const payload = await res.json();
    if (!res.ok) throw new Error(payload.message || 'Failed to load rooms');
    renderRooms(payload.data || []);
  } catch (error) {
    roomsContainer.innerHTML = `<p class="empty-state">Unable to load rooms: ${escapeHtml(error.message)}</p>`;
  }
};

const viewRoom = async (id) => {
  try {
    const res = await fetch(`${ROOMS_API}/${id}`);
    const payload = await res.json();
    if (!res.ok) throw new Error(payload.message || 'Failed to fetch room');
    roomDetailTitle.textContent = `Room ${payload.data.roomNumber} Details (GET /api/rooms/${id})`;
    roomDetailJson.textContent = JSON.stringify(payload.data, null, 2);
    roomDetailPanel.classList.remove('hidden');
  } catch (error) {
    showToast(roomToast, error.message, 'error');
  }
};

const startEditRoom = async (id) => {
  try {
    const res = await fetch(`${ROOMS_API}/${id}`);
    const payload = await res.json();
    if (!res.ok) throw new Error(payload.message || 'Failed to fetch room');
    const room = payload.data;
    roomIdInput.value = room._id;
    document.getElementById('roomNumber').value = room.roomNumber;
    document.getElementById('roomType').value = room.roomType;
    document.getElementById('pricePerNight').value = room.pricePerNight;
    document.getElementById('capacity').value = room.capacity;
    document.getElementById('amenities').value = (room.amenities || []).join(', ');
    document.getElementById('status').value = room.status;
    roomFormTitle.textContent = `Edit Room ${room.roomNumber}`;
    roomSubmitBtn.textContent = 'Update Room';
    roomCancelBtn.classList.remove('hidden');
  } catch (error) {
    showToast(roomToast, error.message, 'error');
  }
};

const deleteRoom = async (id, roomNumber) => {
  if (!confirm(`Delete Room ${roomNumber}?`)) return;
  try {
    const res = await fetch(`${ROOMS_API}/${id}`, { method: 'DELETE' });
    const payload = await res.json();
    if (!res.ok) throw new Error(payload.message || 'Delete failed');
    showToast(roomToast, `Room ${roomNumber} deleted`);
    if (roomIdInput.value === id) resetRoomForm();
    loadRooms();
  } catch (error) {
    showToast(roomToast, error.message, 'error');
  }
};

roomForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const id = roomIdInput.value;
  const body = {
    roomNumber: document.getElementById('roomNumber').value.trim(),
    roomType: document.getElementById('roomType').value,
    pricePerNight: Number(document.getElementById('pricePerNight').value),
    capacity: Number(document.getElementById('capacity').value),
    amenities: document
      .getElementById('amenities')
      .value.split(',')
      .map((item) => item.trim())
      .filter(Boolean),
    status: document.getElementById('status').value,
  };

  try {
    const res = await fetch(id ? `${ROOMS_API}/${id}` : ROOMS_API, {
      method: id ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const payload = await res.json();
    if (!res.ok) throw new Error(payload.message || 'Request failed');
    showToast(roomToast, payload.message || (id ? 'Room updated' : 'Room created'));
    resetRoomForm();
    loadRooms();
  } catch (error) {
    showToast(roomToast, error.message, 'error');
  }
});

roomsContainer.addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-action]');
  if (!btn) return;
  const { action, id, label } = btn.dataset;
  if (action === 'view') viewRoom(id);
  if (action === 'edit') startEditRoom(id);
  if (action === 'delete') deleteRoom(id, label);
});

closeRoomDetailBtn.addEventListener('click', () => roomDetailPanel.classList.add('hidden'));
roomCancelBtn.addEventListener('click', resetRoomForm);
refreshBtn.addEventListener('click', () => {
  checkHealth();
  loadRooms();
});
filterSearch.addEventListener('input', loadRooms);
filterType.addEventListener('change', loadRooms);
filterStatus.addEventListener('change', loadRooms);

// ======================== MODULE 2: CUSTOMERS ========================
const customerForm = document.getElementById('customer-form');
const custFormTitle = document.getElementById('cust-form-title');
const custSubmitBtn = document.getElementById('cust-submit-btn');
const custCancelBtn = document.getElementById('cust-cancel-edit-btn');
const customerIdInput = document.getElementById('customer-id');
const customersContainer = document.getElementById('customers-container');
const customerCountEl = document.getElementById('customer-count');
const custToast = document.getElementById('cust-toast');

const custFilterSearch = document.getElementById('cust-filter-search');
const custFilterIdProof = document.getElementById('cust-filter-idproof');
const custRefreshBtn = document.getElementById('cust-refresh-btn');
const custDetailPanel = document.getElementById('customer-detail-panel');
const custDetailTitle = document.getElementById('cust-detail-title');
const custDetailJson = document.getElementById('cust-detail-json');
const custCloseDetailBtn = document.getElementById('cust-close-detail-btn');

const resetCustomerForm = () => {
  customerForm.reset();
  customerIdInput.value = '';
  custFormTitle.textContent = 'Register Customer';
  custSubmitBtn.textContent = 'Register Customer';
  custCancelBtn.classList.add('hidden');
};

const renderCustomers = (customers) => {
  if (typeof syncBookingCustomerOptions === 'function') syncBookingCustomerOptions(customers);
  customerCountEl.textContent = customers.length;
  if (!customers.length) {
    customersContainer.innerHTML =
      '<p class="empty-state">No customers found. Register a customer using the form.</p>';
    return;
  }

  customersContainer.innerHTML = customers
    .map((cust) => {
      const createdDate = cust.createdAt
        ? new Date(cust.createdAt).toLocaleDateString()
        : '-';
      return `
        <article class="room-item">
          <div>
            <div class="room-title">
              <span class="room-number">${escapeHtml(cust.customerName)}</span>
              <span class="badge badge-type">${escapeHtml(cust.idProofType)}</span>
            </div>
            <div class="room-meta">
              ${escapeHtml(cust.email)} &bull;
              ${escapeHtml(cust.phone)} &bull;
              Registered: ${createdDate}
            </div>
            <div class="amenities-wrap">
              <span class="amenity-chip">${escapeHtml(cust.address)}</span>
            </div>
          </div>
          <div class="room-actions">
            <button type="button" class="btn btn-secondary" data-action="view" data-id="${escapeHtml(cust._id)}">View</button>
            <button type="button" class="btn btn-secondary" data-action="edit" data-id="${escapeHtml(cust._id)}">Edit</button>
            <button type="button" class="btn btn-danger" data-action="delete" data-id="${escapeHtml(cust._id)}" data-label="${escapeHtml(cust.customerName)}">Delete</button>
          </div>
        </article>
      `;
    })
    .join('');
};

const loadCustomers = async () => {
  const params = new URLSearchParams();
  if (custFilterSearch.value.trim()) params.set('search', custFilterSearch.value.trim());
  if (custFilterIdProof.value) params.set('idProofType', custFilterIdProof.value);

  const query = params.toString() ? `?${params.toString()}` : '';
  try {
    const res = await fetch(`${CUSTOMERS_API}${query}`);
    const payload = await res.json();
    if (!res.ok) throw new Error(payload.message || 'Failed to load customers');
    renderCustomers(payload.data || []);
  } catch (error) {
    customersContainer.innerHTML = `<p class="empty-state">Unable to load customers: ${escapeHtml(error.message)}</p>`;
  }
};

const viewCustomer = async (id) => {
  try {
    const res = await fetch(`${CUSTOMERS_API}/${id}`);
    const payload = await res.json();
    if (!res.ok) throw new Error(payload.message || 'Failed to fetch customer');
    custDetailTitle.textContent = `${payload.data.customerName} (GET /api/customers/${id})`;
    custDetailJson.textContent = JSON.stringify(payload.data, null, 2);
    custDetailPanel.classList.remove('hidden');
  } catch (error) {
    showToast(custToast, error.message, 'error');
  }
};

const startEditCustomer = async (id) => {
  try {
    const res = await fetch(`${CUSTOMERS_API}/${id}`);
    const payload = await res.json();
    if (!res.ok) throw new Error(payload.message || 'Failed to fetch customer');
    const cust = payload.data;
    customerIdInput.value = cust._id;
    document.getElementById('customerName').value = cust.customerName;
    document.getElementById('email').value = cust.email;
    document.getElementById('phone').value = cust.phone;
    document.getElementById('address').value = cust.address;
    document.getElementById('idProofType').value = cust.idProofType;
    custFormTitle.textContent = `Edit ${cust.customerName}`;
    custSubmitBtn.textContent = 'Update Customer';
    custCancelBtn.classList.remove('hidden');
  } catch (error) {
    showToast(custToast, error.message, 'error');
  }
};

const deleteCustomer = async (id, name) => {
  if (!confirm(`Delete customer ${name}?`)) return;
  try {
    const res = await fetch(`${CUSTOMERS_API}/${id}`, { method: 'DELETE' });
    const payload = await res.json();
    if (!res.ok) throw new Error(payload.message || 'Delete failed');
    showToast(custToast, `Customer ${name} deleted`);
    if (customerIdInput.value === id) resetCustomerForm();
    loadCustomers();
  } catch (error) {
    showToast(custToast, error.message, 'error');
  }
};

customerForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const id = customerIdInput.value;
  const body = {
    customerName: document.getElementById('customerName').value.trim(),
    email: document.getElementById('email').value.trim(),
    phone: document.getElementById('phone').value.trim(),
    address: document.getElementById('address').value.trim(),
    idProofType: document.getElementById('idProofType').value,
  };

  try {
    const res = await fetch(id ? `${CUSTOMERS_API}/${id}` : CUSTOMERS_API, {
      method: id ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const payload = await res.json();
    if (!res.ok) throw new Error(payload.message || 'Request failed');
    showToast(custToast, payload.message || (id ? 'Customer updated' : 'Customer registered'));
    resetCustomerForm();
    loadCustomers();
  } catch (error) {
    showToast(custToast, error.message, 'error');
  }
});

customersContainer.addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-action]');
  if (!btn) return;
  const { action, id, label } = btn.dataset;
  if (action === 'view') viewCustomer(id);
  if (action === 'edit') startEditCustomer(id);
  if (action === 'delete') deleteCustomer(id, label);
});

custCloseDetailBtn.addEventListener('click', () => custDetailPanel.classList.add('hidden'));
custCancelBtn.addEventListener('click', resetCustomerForm);
custRefreshBtn.addEventListener('click', () => {
  checkHealth();
  loadCustomers();
});
custFilterSearch.addEventListener('input', loadCustomers);
custFilterIdProof.addEventListener('change', loadCustomers);

// ======================== MODULE 3: BOOKINGS ========================
const bookingForm = document.getElementById('booking-form');
const bookingCustomerSelect = document.getElementById('booking-customerId');
const bookingRoomSelect = document.getElementById('booking-roomId');
const checkInInput = document.getElementById('checkInDate');
const checkOutInput = document.getElementById('checkOutDate');
const guestsInput = document.getElementById('numberOfGuests');
const totalAmountInput = document.getElementById('totalAmount');
const bookingToast = document.getElementById('booking-toast');
const bookingsContainer = document.getElementById('bookings-container');
const bookingCountEl = document.getElementById('booking-count');
const bookingFilterCustomer = document.getElementById('booking-filter-customer');
const bookingFilterStatus = document.getElementById('booking-filter-status');
const bookingRefreshBtn = document.getElementById('booking-refresh-btn');
const bookingDetailPanel = document.getElementById('booking-detail-panel');
const bookingDetailTitle = document.getElementById('booking-detail-title');
const bookingDetailJson = document.getElementById('booking-detail-json');
const bookingCloseDetailBtn = document.getElementById('booking-close-detail-btn');

let cachedRooms = [];

const syncBookingCustomerOptions = (customers) => {
  const prevFormVal = bookingCustomerSelect.value;
  const prevFilterVal = bookingFilterCustomer.value;

  const opts = customers
    .map(
      (c) =>
        `<option value="${escapeHtml(c._id)}">${escapeHtml(c.customerName)} (${escapeHtml(c.email)})</option>`
    )
    .join('');

  bookingCustomerSelect.innerHTML = `<option value="">Select a customer...</option>${opts}`;
  bookingFilterCustomer.innerHTML = `<option value="">All Customers</option>${opts}`;

  if (prevFormVal) bookingCustomerSelect.value = prevFormVal;
  if (prevFilterVal) bookingFilterCustomer.value = prevFilterVal;
};

const syncBookingRoomOptions = (rooms) => {
  cachedRooms = rooms;
  const prevVal = bookingRoomSelect.value;
  const opts = rooms
    .map(
      (r) =>
        `<option value="${escapeHtml(r._id)}">Room ${escapeHtml(r.roomNumber)} (${escapeHtml(r.roomType)}, ₹${r.pricePerNight}/night, max ${r.capacity}, ${escapeHtml(r.status)})</option>`
    )
    .join('');
  bookingRoomSelect.innerHTML = `<option value="">Select a room...</option>${opts}`;
  if (prevVal) bookingRoomSelect.value = prevVal;
};

const updateEstimatedTotal = () => {
  const room = cachedRooms.find((r) => r._id === bookingRoomSelect.value);
  const checkIn = new Date(checkInInput.value);
  const checkOut = new Date(checkOutInput.value);
  if (!room || Number.isNaN(checkIn.getTime()) || Number.isNaN(checkOut.getTime()) || checkOut <= checkIn) {
    return;
  }
  const nights = Math.ceil((checkOut - checkIn) / (1000 * 60 * 60 * 24));
  totalAmountInput.value = (nights * room.pricePerNight).toFixed(2);
};

const renderBookings = (bookings) => {
  bookingCountEl.textContent = bookings.length;
  if (!bookings.length) {
    bookingsContainer.innerHTML =
      '<p class="empty-state">No bookings found. Create a room booking using the form.</p>';
    return;
  }

  bookingsContainer.innerHTML = bookings
    .map((b) => {
      const custName = b.customerId?.customerName || b.customerId || 'Unknown Customer';
      const roomLabel = b.roomId?.roomNumber
        ? `Room ${b.roomId.roomNumber} (${b.roomId.roomType})`
        : b.roomId || 'Unknown Room';
      const checkIn = b.checkInDate ? new Date(b.checkInDate).toLocaleDateString() : '-';
      const checkOut = b.checkOutDate ? new Date(b.checkOutDate).toLocaleDateString() : '-';
      const bookedOn = b.bookingDate ? new Date(b.bookingDate).toLocaleDateString() : '-';
      const cancelBtn =
        b.bookingStatus === 'confirmed'
          ? `<button type="button" class="btn btn-danger" data-action="cancel" data-id="${escapeHtml(b._id)}">Cancel</button>`
          : '';

      return `
        <article class="room-item">
          <div>
            <div class="room-title">
              <span class="room-number">${escapeHtml(custName)} &rarr; ${escapeHtml(roomLabel)}</span>
              <span class="badge badge-${escapeHtml(b.bookingStatus)}">${escapeHtml(b.bookingStatus)}</span>
            </div>
            <div class="room-meta">
              ${checkIn} to ${checkOut} &bull;
              ${b.numberOfGuests} guest(s) &bull;
              Total: ₹${Number(b.totalAmount).toLocaleString()} &bull;
              Booked: ${bookedOn}
            </div>
          </div>
          <div class="room-actions">
            <button type="button" class="btn btn-secondary" data-action="view" data-id="${escapeHtml(b._id)}">View</button>
            ${cancelBtn}
          </div>
        </article>
      `;
    })
    .join('');
};

const loadBookings = async () => {
  const customerId = bookingFilterCustomer.value;
  const status = bookingFilterStatus.value;

  let url = BOOKINGS_API;
  if (customerId) {
    url = `${BOOKINGS_API}/customer/${encodeURIComponent(customerId)}`;
  } else if (status) {
    url = `${BOOKINGS_API}?bookingStatus=${encodeURIComponent(status)}`;
  }

  try {
    const res = await fetch(url);
    const payload = await res.json();
    if (!res.ok) throw new Error(payload.message || 'Failed to load bookings');
    let data = payload.data || [];
    if (customerId && status) {
      data = data.filter((b) => b.bookingStatus === status);
    }
    renderBookings(data);
  } catch (error) {
    bookingsContainer.innerHTML = `<p class="empty-state">Unable to load bookings: ${escapeHtml(error.message)}</p>`;
  }
};

const viewBooking = async (id) => {
  try {
    const res = await fetch(`${BOOKINGS_API}/${id}`);
    const payload = await res.json();
    if (!res.ok) throw new Error(payload.message || 'Failed to fetch booking');
    bookingDetailTitle.textContent = `Booking Details (GET /api/bookings/${id})`;
    bookingDetailJson.textContent = JSON.stringify(payload.data, null, 2);
    bookingDetailPanel.classList.remove('hidden');
  } catch (error) {
    showToast(bookingToast, error.message, 'error');
  }
};

const cancelBookingById = async (id) => {
  if (!confirm('Cancel this booking?')) return;
  try {
    const res = await fetch(`${BOOKINGS_API}/${id}/cancel`, { method: 'PUT' });
    const payload = await res.json();
    if (!res.ok) throw new Error(payload.message || 'Cancel failed');
    showToast(bookingToast, payload.message || 'Booking cancelled');
    loadBookings();
  } catch (error) {
    showToast(bookingToast, error.message, 'error');
  }
};

bookingForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const body = {
    customerId: bookingCustomerSelect.value,
    roomId: bookingRoomSelect.value,
    checkInDate: checkInInput.value,
    checkOutDate: checkOutInput.value,
    numberOfGuests: Number(guestsInput.value),
    totalAmount: Number(totalAmountInput.value),
  };

  try {
    const res = await fetch(BOOKINGS_API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const payload = await res.json();
    if (!res.ok) throw new Error(payload.message || 'Booking failed');
    showToast(bookingToast, payload.message || 'Booking created');
    bookingForm.reset();
    loadBookings();
  } catch (error) {
    showToast(bookingToast, error.message, 'error');
  }
});

bookingsContainer.addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-action]');
  if (!btn) return;
  const { action, id } = btn.dataset;
  if (action === 'view') viewBooking(id);
  if (action === 'cancel') cancelBookingById(id);
});

bookingCloseDetailBtn.addEventListener('click', () => bookingDetailPanel.classList.add('hidden'));
bookingRoomSelect.addEventListener('change', updateEstimatedTotal);
checkInInput.addEventListener('change', updateEstimatedTotal);
checkOutInput.addEventListener('change', updateEstimatedTotal);
bookingRefreshBtn.addEventListener('click', () => {
  checkHealth();
  loadRooms();
  loadCustomers();
  loadBookings();
});
bookingFilterCustomer.addEventListener('change', loadBookings);
bookingFilterStatus.addEventListener('change', loadBookings);

checkHealth();
loadRooms();
loadCustomers();
loadBookings();
