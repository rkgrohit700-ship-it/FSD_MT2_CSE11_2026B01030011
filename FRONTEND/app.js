const API_BASE = 'http://localhost:5000/api/rooms';

const form = document.getElementById('room-form');
const formTitle = document.getElementById('form-title');
const submitBtn = document.getElementById('submit-btn');
const cancelEditBtn = document.getElementById('cancel-edit-btn');
const roomIdInput = document.getElementById('room-id');
const roomsContainer = document.getElementById('rooms-container');
const roomCountEl = document.getElementById('room-count');
const toastEl = document.getElementById('toast');
const apiStatusEl = document.getElementById('api-status');

const filterSearch = document.getElementById('filter-search');
const filterType = document.getElementById('filter-type');
const filterStatus = document.getElementById('filter-status');
const refreshBtn = document.getElementById('refresh-btn');
const detailPanel = document.getElementById('room-detail-panel');
const detailTitle = document.getElementById('detail-title');
const detailJson = document.getElementById('detail-json');
const closeDetailBtn = document.getElementById('close-detail-btn');

const showToast = (message, type = 'success') => {
  toastEl.textContent = message;
  toastEl.className = `toast ${type}`;
  setTimeout(() => {
    toastEl.classList.add('hidden');
  }, 4000);
};

const resetForm = () => {
  form.reset();
  roomIdInput.value = '';
  formTitle.textContent = 'Add New Room';
  submitBtn.textContent = 'Create Room';
  cancelEditBtn.classList.add('hidden');
};

const checkHealth = async () => {
  try {
    const res = await fetch('http://localhost:5000/');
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

const renderRooms = (rooms) => {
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
            <button type="button" class="btn btn-secondary" data-action="view" data-id="${escapeHtml(room._id)}">
              View
            </button>
            <button type="button" class="btn btn-secondary" data-action="edit" data-id="${escapeHtml(room._id)}">
              Edit
            </button>
            <button type="button" class="btn btn-danger" data-action="delete" data-id="${escapeHtml(room._id)}" data-room="${escapeHtml(room.roomNumber)}">
              Delete
            </button>
          </div>
        </article>
      `;
    })
    .join('');
};

const escapeHtml = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const loadRooms = async () => {
  const params = new URLSearchParams();
  if (filterSearch.value.trim()) params.set('search', filterSearch.value.trim());
  if (filterType.value) params.set('roomType', filterType.value);
  if (filterStatus.value) params.set('status', filterStatus.value);

  const query = params.toString() ? `?${params.toString()}` : '';

  try {
    const res = await fetch(`${API_BASE}${query}`);
    const payload = await res.json();
    if (!res.ok) throw new Error(payload.message || 'Failed to load rooms');
    renderRooms(payload.data || []);
  } catch (error) {
    roomsContainer.innerHTML = `<p class="empty-state">Unable to load rooms: ${escapeHtml(error.message)}</p>`;
  }
};

const viewRoom = async (id) => {
  try {
    const res = await fetch(`${API_BASE}/${id}`);
    const payload = await res.json();
    if (!res.ok) throw new Error(payload.message || 'Failed to fetch room');

    detailTitle.textContent = `Room ${payload.data.roomNumber} Details (GET /api/rooms/${id})`;
    detailJson.textContent = JSON.stringify(payload.data, null, 2);
    detailPanel.classList.remove('hidden');
  } catch (error) {
    showToast(error.message, 'error');
  }
};

const startEdit = async (id) => {
  try {
    const res = await fetch(`${API_BASE}/${id}`);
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

    formTitle.textContent = `Edit Room ${room.roomNumber}`;
    submitBtn.textContent = 'Update Room';
    cancelEditBtn.classList.remove('hidden');
  } catch (error) {
    showToast(error.message, 'error');
  }
};

const deleteRoom = async (id, roomNumber) => {
  if (!confirm(`Delete Room ${roomNumber}?`)) return;
  try {
    const res = await fetch(`${API_BASE}/${id}`, { method: 'DELETE' });
    const payload = await res.json();
    if (!res.ok) throw new Error(payload.message || 'Delete failed');
    showToast(`Room ${roomNumber} deleted`);
    if (roomIdInput.value === id) resetForm();
    loadRooms();
  } catch (error) {
    showToast(error.message, 'error');
  }
};

form.addEventListener('submit', async (e) => {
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
    const res = await fetch(id ? `${API_BASE}/${id}` : API_BASE, {
      method: id ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const payload = await res.json();
    if (!res.ok) throw new Error(payload.message || 'Request failed');

    showToast(payload.message || (id ? 'Room updated' : 'Room created'));
    resetForm();
    loadRooms();
  } catch (error) {
    showToast(error.message, 'error');
  }
});

roomsContainer.addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-action]');
  if (!btn) return;
  const { action, id, room } = btn.dataset;
  if (action === 'view') viewRoom(id);
  if (action === 'edit') startEdit(id);
  if (action === 'delete') deleteRoom(id, room);
});

closeDetailBtn.addEventListener('click', () => {
  detailPanel.classList.add('hidden');
});

cancelEditBtn.addEventListener('click', resetForm);
refreshBtn.addEventListener('click', () => {
  checkHealth();
  loadRooms();
});
filterSearch.addEventListener('input', loadRooms);
filterType.addEventListener('change', loadRooms);
filterStatus.addEventListener('change', loadRooms);

checkHealth();
loadRooms();
