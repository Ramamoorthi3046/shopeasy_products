const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_PATTERN = /^(?=.*\d)(?=.*[a-z])(?=.*[A-Z]).{8,}$/;

// Each validator returns an error message, or '' when the payload is valid.
export const signupValidation = ({ name, email, password, confirm }) => {
  if (!name?.trim()) return 'Name is required';
  if (!email) return 'Email is required';
  if (!EMAIL_PATTERN.test(email)) return 'Valid email is required';
  if (!password) return 'Password is required';
  if (!PASSWORD_PATTERN.test(password)) return 'Password must be 8+ chars with uppercase, lowercase, and a number.';
  if (!confirm) return 'Confirm password is required';
  if (password !== confirm) return 'Passwords do not match';
  return '';
};

// Password strength is only enforced at signup; login just needs a value.
export const signinValidation = ({ email, password }) => {
  if (!email) return 'Email is required';
  if (!EMAIL_PATTERN.test(email)) return 'Valid email is required';
  if (!password) return 'Password is required';
  return '';
};

// Returns { field: message } - empty object when valid.
export const productValidation = ({ name, description, price, stock, brand_id: brandId, category_id: categoryId }) => {
  const errors = {};
  if (!name?.trim() || name.trim().length < 2) errors.name = 'Name must be at least 2 characters';
  if (!description?.trim()) errors.description = 'Description is required';
  if (!brandId) errors.brand_id = 'Select a brand';
  if (!categoryId) errors.category_id = 'Select a category';
  if (price === '' || !/^(\d{1,8}(\.\d{1,2})?|\.\d{1,2})$/.test(String(price))) errors.price = 'Enter a price of 0 or more (max 2 decimals)';
  if (stock !== '' && !/^\d+$/.test(String(stock))) errors.stock = 'Stock must be a whole number of 0 or more';
  return errors;
};
