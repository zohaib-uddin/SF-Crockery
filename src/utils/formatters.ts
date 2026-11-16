/**
 * Utility functions for currency formatting and discount calculation
 * SM Crockery e-commerce application
 */

export const formatPrice = (amount: number): string => {
  return `Rs. ${amount.toLocaleString('en-PK')}`;
};

export const formatPKR = (amount: number): string => {
  return `PKR ${amount.toLocaleString('en-PK')}`;
};

export const calculateDiscountPercent = (originalPrice: number, discountedPrice: number): number => {
  if (originalPrice <= 0 || discountedPrice >= originalPrice) return 0;
  return Math.round(((originalPrice - discountedPrice) / originalPrice) * 100);
};

export const FREE_DELIVERY_THRESHOLD = 5000;
export const STANDARD_DELIVERY_FEE = 500;
