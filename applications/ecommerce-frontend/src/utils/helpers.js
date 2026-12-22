export const getErrorMessage = (error) => {
  if (error.response?.data?.message) return error.response.data.message;
  if (error.request) return 'Cannot reach the server. Is the backend running?';
  return 'Something went wrong. Please try again.';
};

// en-IN gives lakh grouping (1,00,000), as used in Bangladesh
const formatter = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 });
export const formatPrice = (amount) => `৳ ${formatter.format(amount ?? 0)}`;

export const formatDate = (iso) =>
  new Date(iso).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' });