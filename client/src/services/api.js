const API_BASE = '/api';
const TOKEN_KEY = 'communitycart_token';

const normalizeEntity = (item) => {
  if (!item || typeof item !== 'object') return item;
  return { ...item, id: item._id || item.id };
};

const normalizeList = (items) => (Array.isArray(items) ? items.map(normalizeEntity) : []);

const getAuthHeaders = (isFormData = false) => {
  const headers = {};
  if (!isFormData) {
    headers['Content-Type'] = 'application/json';
  }
  try {
    const token = localStorage.getItem(TOKEN_KEY);
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  } catch {
    // Ignore storage access failures
  }
  return headers;
};

const requestJson = async (path, options = {}) => {
  const { isFormData = false, headers: customHeaders = {}, ...rest } = options;
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      ...rest,
      headers: {
        ...getAuthHeaders(isFormData),
        ...customHeaders,
      },
    });

    const contentType = res.headers.get('content-type') || '';
    const data = contentType.includes('application/json') ? await res.json() : {};

    if (!res.ok) {
      return {
        success: false,
        status: res.status,
        message: data.message || `Request failed with status ${res.status}`,
        ...data,
      };
    }

    return {
      success: data.success !== undefined ? data.success : true,
      status: res.status,
      ...data,
    };
  } catch (err) {
    return {
      success: false,
      status: 0,
      message: err?.message || 'Unable to reach server. Please check your connection.',
    };
  }
};

// Stores & Products
export const fetchStores = async (category = 'all', village = '') => {
  const params = new URLSearchParams();
  if (category && category !== 'all') params.append('category', category);
  if (village) params.append('village', village);

  const query = params.toString();
  const res = await requestJson(`/stores${query ? `?${query}` : ''}`);
  return {
    success: res.success,
    stores: normalizeList(res.stores),
    message: res.message,
  };
};

export const fetchSearchSuggestionsApi = async (query = '') => {
  const params = new URLSearchParams();
  if (query) params.append('q', query);
  const qs = params.toString();

  const res = await requestJson(`/stores/search/suggestions${qs ? `?${qs}` : ''}`);
  return {
    success: res.success,
    popularSearches: Array.isArray(res.popularSearches) ? res.popularSearches : [],
    suggestions: Array.isArray(res.suggestions) ? res.suggestions : [],
    products: normalizeList(res.products),
    stores: normalizeList(res.stores),
    message: res.message,
  };
};

export const fetchProducts = async (category = 'all', search = '', storeName = '') => {
  const params = new URLSearchParams();
  if (category && category !== 'all') params.append('category', category);
  if (search) params.append('search', search);
  if (storeName) params.append('storeName', storeName);

  const qs = params.toString();
  const res = await requestJson(`/stores/products${qs ? `?${qs}` : ''}`);
  return {
    success: res.success,
    products: normalizeList(res.products),
    message: res.message,
  };
};

export const createProductApi = async (productData) => {
  const res = await requestJson('/stores/products', {
    method: 'POST',
    body: JSON.stringify(productData),
  });
  return {
    ...res,
    product: res.product ? normalizeEntity(res.product) : null,
  };
};

export const bulkImportProductsApi = async (products) => {
  return requestJson('/stores/products/bulk', {
    method: 'POST',
    body: JSON.stringify({ products }),
  });
};

export const toggleProductStockApi = async (id) => {
  const res = await requestJson(`/stores/products/${encodeURIComponent(id)}/toggle-stock`, {
    method: 'PATCH',
  });
  return {
    ...res,
    product: res.product ? normalizeEntity(res.product) : null,
  };
};

// Uploads
export const uploadPrescriptionApi = async (file) => {
  const formData = new FormData();
  formData.append('prescription', file);
  return requestJson('/upload/prescription', {
    method: 'POST',
    body: formData,
    isFormData: true,
  });
};

// Complaints / Civic Grievances
export const fetchComplaints = async (status = 'All', category = 'All', village = '') => {
  const params = new URLSearchParams();
  if (status && status !== 'All') params.append('status', status);
  if (category && category !== 'All') params.append('category', category);
  if (village) params.append('village', village);

  const qs = params.toString();
  const res = await requestJson(`/complaints${qs ? `?${qs}` : ''}`);
  return {
    success: res.success,
    complaints: normalizeList(res.complaints),
    message: res.message,
  };
};

export const postComplaint = async (complaintData) => {
  const res = await requestJson('/complaints', {
    method: 'POST',
    body: JSON.stringify(complaintData),
  });
  return {
    ...res,
    complaint: res.complaint ? normalizeEntity(res.complaint) : null,
  };
};

export const updateComplaintStatusApi = async (id, status) => {
  const res = await requestJson(`/complaints/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
  return {
    ...res,
    complaint: res.complaint ? normalizeEntity(res.complaint) : null,
  };
};

// Events & Camps
export const fetchEvents = async (village = '') => {
  const params = new URLSearchParams();
  if (village) params.append('village', village);
  const qs = params.toString();

  const res = await requestJson(`/events${qs ? `?${qs}` : ''}`);
  return {
    success: res.success,
    events: normalizeList(res.events),
    message: res.message,
  };
};

export const createEventApi = async (eventData) => {
  const res = await requestJson('/events', {
    method: 'POST',
    body: JSON.stringify(eventData),
  });
  return {
    ...res,
    event: res.event ? normalizeEntity(res.event) : null,
  };
};

export const registerForEventApi = async (eventId, attendee = {}) => {
  const res = await requestJson(`/events/${encodeURIComponent(eventId)}/register`, {
    method: 'POST',
    body: JSON.stringify(attendee),
  });
  return {
    ...res,
    event: res.event ? normalizeEntity(res.event) : null,
  };
};

export const unregisterForEventApi = async (eventId, email = '') => {
  const res = await requestJson(`/events/${encodeURIComponent(eventId)}/register`, {
    method: 'DELETE',
    body: JSON.stringify({ email }),
  });
  return {
    ...res,
    event: res.event ? normalizeEntity(res.event) : null,
  };
};

export const toggleEventRegistrationApi = async (eventId) => {
  const res = await requestJson(`/events/${encodeURIComponent(eventId)}/toggle-registration`, {
    method: 'PATCH',
  });
  return {
    ...res,
    event: res.event ? normalizeEntity(res.event) : null,
  };
};

export const fetchEventAttendeesApi = async (eventId) => {
  return requestJson(`/events/${encodeURIComponent(eventId)}/attendees`);
};

// Emergency
export const fetchEmergencyContacts = async (village = '') => {
  const params = new URLSearchParams();
  if (village) params.append('village', village);
  const qs = params.toString();

  const res = await requestJson(`/emergency${qs ? `?${qs}` : ''}`);
  return {
    success: res.success,
    contacts: normalizeList(res.contacts),
    message: res.message,
  };
};

export const triggerSOSApi = async (sosData) => {
  return requestJson('/emergency/sos', {
    method: 'POST',
    body: JSON.stringify(sosData),
  });
};

// Authentication & User Profile
export const loginApi = async (credentials) => {
  const res = await requestJson('/auth/login', {
    method: 'POST',
    body: JSON.stringify(credentials),
  });
  return {
    ...res,
    user: res.user ? normalizeEntity(res.user) : null,
  };
};

export const registerApi = async (userData) => {
  const res = await requestJson('/auth/register', {
    method: 'POST',
    body: JSON.stringify(userData),
  });
  return {
    ...res,
    user: res.user ? normalizeEntity(res.user) : null,
  };
};

export const updateProfileApi = async (profileData) => {
  const res = await requestJson('/auth/profile', {
    method: 'PATCH',
    body: JSON.stringify(profileData),
  });
  return {
    ...res,
    user: res.user ? normalizeEntity(res.user) : null,
  };
};

export const changePasswordApi = async (passwordData) => {
  return requestJson('/auth/change-password', {
    method: 'PATCH',
    body: JSON.stringify(passwordData),
  });
};

export const fetchPanchayatRequestsApi = async () => {
  const res = await requestJson('/auth/panchayat-requests');
  return {
    ...res,
    requests: normalizeList(res.requests),
  };
};

export const updatePanchayatRequestApi = async (id, action) => {
  const res = await requestJson(`/auth/panchayat-requests/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify({ action }),
  });
  return {
    ...res,
    user: res.user ? normalizeEntity(res.user) : null,
  };
};

// Orders
export const createOrderApi = async (orderData) => {
  const res = await requestJson('/orders', {
    method: 'POST',
    body: JSON.stringify(orderData),
  });
  return {
    ...res,
    order: res.order ? normalizeEntity(res.order) : null,
  };
};

export const fetchUserOrdersApi = async (email) => {
  if (!email) {
    return { success: true, orders: [] };
  }
  const res = await requestJson(`/orders/user/${encodeURIComponent(email)}`);
  return {
    success: res.success,
    orders: normalizeList(res.orders),
    message: res.message,
  };
};

export const fetchVendorOrdersApi = async (storeName) => {
  if (!storeName) {
    return { success: false, orders: [], message: 'No store assigned to this vendor account.' };
  }
  const res = await requestJson(`/orders/vendor/${encodeURIComponent(storeName)}`);
  return {
    success: res.success,
    orders: normalizeList(res.orders),
    message: res.message,
  };
};

export const fetchAllOrdersApi = async () => {
  const res = await requestJson('/orders');
  return {
    success: res.success,
    orders: normalizeList(res.orders),
    message: res.message,
  };
};

export const updateOrderStatusApi = async (id, status, note = '', riderName = '') => {
  const payload = { status };
  if (note) payload.note = note;
  if (riderName) payload.riderName = riderName;

  const res = await requestJson(`/orders/${encodeURIComponent(id)}/status`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
  return {
    ...res,
    order: res.order ? normalizeEntity(res.order) : null,
  };
};
