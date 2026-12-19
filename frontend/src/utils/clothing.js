// Helpers for telling clothing apart from other products and for reading a product's gender.

const NON_CLOTHING_CATEGORY = /\b(handicrafts?|accessories|endangered)\b/i;
const CLOTHING_CATEGORY = /\b(clothing|apparel|women|men|kids|girls|boys)\b/i;
const CLOTHING_SUBCATEGORIES = ['Kurtas & Sets', 'Topwear', 'Bottomwear', 'Dresses', 'Tops & Blouses', 'Winterwear'];
const CLOTHING_SIZE = /^(XXS|XS|S|M|L|XL|XXL|XXXL|[2-6]XL)$/i;
const GENDERS = ['Women', 'Men', 'Kids'];

// Clothing is recognised by category (older products use Women / Men / Kids), by sub-category,
// or by clothing-style sizes, not only by the exact word "Clothing".
export const isClothingProduct = (product) => {
  const category = product?.category || '';
  if (NON_CLOTHING_CATEGORY.test(category)) return false;
  return (
    CLOTHING_CATEGORY.test(category) ||
    CLOTHING_SUBCATEGORIES.includes(product?.subCategory) ||
    (product?.sizes || []).some((size) => CLOTHING_SIZE.test(size))
  );
};

// New products store gender in `gender`. Older products used the category itself
// (Women / Men / Kids), so fall back to that.
export const genderOf = (product) =>
  product?.gender || (GENDERS.includes(product?.category) ? product.category : '');

// A product counts as "new" for this many days after it was added
export const NEW_ARRIVAL_DAYS = 30;
export const isRecent = (product, now = Date.now()) =>
  Boolean(product?.date) && now - product.date < NEW_ARRIVAL_DAYS * 24 * 60 * 60 * 1000;
