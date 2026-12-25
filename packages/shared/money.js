export const toPaise = (rupees) => {
  const num = Number(rupees);
  if (!Number.isFinite(num)) throw new Error('Invalid monetary amount');
  return Math.round(num * 100);
};

export const toRupees = (paise) => {
  return (Number(paise) || 0) / 100;
};

export const formatINR = (paise) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(toRupees(paise));
};