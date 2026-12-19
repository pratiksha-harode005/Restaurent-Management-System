export const DISH_CUSTOMIZATION_OPTIONS = [
  { value: 'Standard', label: 'Standard (No extra cost)', extraPrice: 0 },
  { value: 'Less Spicy', label: 'Less Spicy', extraPrice: 0 },
  { value: 'Medium Spicy', label: 'Medium Spicy', extraPrice: 0 },
  { value: 'Extra Spicy', label: 'Extra Spicy', extraPrice: 0 },
  { value: 'No Onion / No Garlic', label: 'No Onion / No Garlic', extraPrice: 0 },
  { value: 'Jain Style', label: 'Jain Style', extraPrice: 0 },
  { value: 'Extra Cheese', label: 'Extra Cheese (+\u20B940)', extraPrice: 40 },
  { value: 'Extra Sauce / Dip', label: 'Extra Sauce / Dip (+\u20B930)', extraPrice: 30 },
  { value: 'Gluten-Free Prep', label: 'Gluten-Free Prep (+\u20B950)', extraPrice: 50 }
];

export const buildCustomizationText = (preset, customNote) => {
  const parts = [];
  if (preset && preset !== 'Standard') parts.push(preset);
  if (customNote && customNote.trim()) parts.push(customNote.trim());
  return parts.join(' \u2022 ');
};