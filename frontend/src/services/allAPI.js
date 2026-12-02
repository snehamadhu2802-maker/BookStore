import apiService from "../api/apiService";

// ==================== AUTHENTICATION ====================

// Register new user
export const registerAPI = async (userData) => {
  return await apiService("POST", "/register", userData);
};

// Login with email & password
export const loginAPI = async (userData) => {
  return await apiService("POST", "/login", userData);
};

// Google OAuth login
export const googleLoginAPI = async (userData) => {
  return await apiService("POST", "/google-login", userData);
};

// ==================== USER PROFILE ====================
// Note: Endpoints below require corresponding backend routes if not yet implemented.

// Get logged-in user's profile
export const getUserProfileAPI = async () => {
  return await apiService("GET", "/user/profile");
};

// Update logged-in user's profile (supports FormData for profile picture)
export const updateUserProfileAPI = async (profileData, headers) => {
  return await apiService("PUT", "/user/profile", profileData, headers);
};

// ==================== BOOKS (PUBLIC & USER) ====================

// Get latest books for Home New Arrivals
export const getHomeBooksAPI = async () => {
  return await apiService("GET", "/home-books");
};

// Get all approved books (supports optional search & category query params)
export const getAllBooksAPI = async (search = "", category = "") => {
  const params = {};
  if (search) params.search = search;
  if (category && category !== "all") params.category = category;
  return await apiService("GET", "/all-books", undefined, undefined, params);
};

// Get single book details by ID
export const getBookByIdAPI = async (id) => {
  return await apiService("GET", `/books/${id}`);
};

// Upload a new book (FormData with cover/images)
export const addBookAPI = async (bookData, headers) => {
  return await apiService("POST", "/add-book", bookData, headers);
};

// Get books uploaded by the logged-in user
export const getUserBooksAPI = async () => {
  return await apiService("GET", "/user-books");
};

// Delete a book uploaded by the logged-in user
export const deleteUserBookAPI = async (id) => {
  return await apiService("DELETE", `/user-books/${id}`);
};

// Purchase a book by ID
export const buyBookAPI = async (id) => {
  return await apiService("POST", `/books/${id}/purchase`);
};

// Get purchase history of the logged-in user
export const getPurchaseHistoryAPI = async () => {
  return await apiService("GET", "/user-purchases");
};

// ==================== CONTACT ====================

// Submit contact inquiry
export const submitContactAPI = async (contactData) => {
  return await apiService("POST", "/contact", contactData);
};

// ==================== ADMIN ====================

// Get admin dashboard statistics
export const getAdminDashboardAPI = async () => {
  return await apiService("GET", "/admin/dashboard");
};

// Get all books for admin management
export const getAdminBooksAPI = async (search = "") => {
  const params = search ? { search } : undefined;
  return await apiService("GET", "/admin/books", undefined, undefined, params);
};

// Approve or reject a book
export const updateBookStatusAPI = async (id, status) => {
  return await apiService("PATCH", `/admin/books/${id}/status`, { status });
};

// Delete a book (admin)
export const deleteAdminBookAPI = async (id) => {
  return await apiService("DELETE", `/admin/books/${id}`);
};

// Get all registered users for admin management
export const getAdminUsersAPI = async (search = "") => {
  const params = search ? { search } : undefined;
  return await apiService("GET", "/admin/users", undefined, undefined, params);
};

// Update admin profile
export const updateAdminProfileAPI = async (adminData, headers) => {
  return await apiService("PUT", "/admin/profile", adminData, headers);
};
