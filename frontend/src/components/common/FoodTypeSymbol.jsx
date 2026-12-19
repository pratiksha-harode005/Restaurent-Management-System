import React from 'react';

const NON_VEG_KEYWORD_REGEX =
  /\b(chicken|beef|wagyu|salmon|prawn|prawns|shrimp|calamari|squid|duck|lamb|mutton|pork|bacon|ham|prosciutto|diavola|bolognese|carbonara|seafood|fish|meat|ribeye|tataki|unagi|ikura|sea bass|osso buco)\b/i;

export const DISH_VEG_MAP = {
  // Main Course
  'truffle risotto': true,
  'slow-cooked osso buco': false,
  'fettuccine alfredo': true,
  'spaghetti carbonara': false,
  'lasagna bolognese': false,
  'chicken milanese': false,
  'seafood risotto': false,
  'grilled salmon': false,
  'eggplant parmigiana': true,
  'margherita pizza': true,

  // Vegetarian
  'caprese salad': true,
  'mediterranean salad': true,
  'vegetable risotto': true,
  'garden fresh pasta': true,
  'stuffed mushrooms': true,
  'grilled vegetables platter': true,

  // Italian
  'truffle pizza': true,
  'prosciutto pizza': false,
  'quattro formaggi': true,
  'diavola pizza': false,
  'vegetariana pizza': true,

  // Desserts
  'tiramisu alla lunar': true,
  'panna cotta': true,
  'chocolate fondant': true,
  'affogato': true,
  'gelato (assorted)': true,
  'classic tiramisu': true,
  'panna cotta al limone': true,
  'torta al cioccolato': true,
  'cannoli siciliani': true,
  'affogato al caffè': true,
  'chocolate lava cake': true,

  // Wine & Beverages
  'chianti classico': true,
  'pinot grigio': true,
  'prosecco': true,
  'sangiovese': true,
  'merlot': true,
  'chardonnay': true,
  'espresso': true,
  'cappuccino': true,
  'chianti classico riserva': true,
  'barolo docg': true,
  'pinot grigio delle venezie': true,
  'prosecco superiore': true,
  'aperol spritz': true,
  'negroni classico': true,
  'limoncello digestivo': true,
  'espresso romano': true,

  // Combo
  'pizza & pasta combo': true,
  'burger & fries combo': false,
  'pasta & drink combo': true,
  'pizza & drink combo': true,
  'family feast combo': false,
  "chef's special combo": false,

  // Promo
  'lunch special combo': true,
  'dinner delight combo': false,
  'weekend brunch offer': true,
  'couple special combo': false,
  'celebration combo': false,

  // American
  'prime espresso dry-aged ribeye': false,
  'lunar double wagyu smash burger': false,
  'rosemary glazed colorado lamb': false,
  'truffle parmesan hand-cut fries': true,

  // Japanese
  'hokkaido truffle salmon aburi roll': false,
  'miso glazed chilean sea bass': false,
  'crispy wagyu beef tataki': false,
  'edomae unagi & ikura don': false,

  // Chinese
  'artisan truffle xiao long bao': false,
  'crispy szechuan chili duck bao': false,
  'imperial steamed prawn dumplings': false,
  'wok-tossed wagyu in black pepper': false,

  // My Orders baseline / reference dishes
  'grilled herb chicken': false,
  'dry-aged mocha ribeye': false,
  'classic caesar salad': true,
  'pasta alfredo': true
};

/** Resolve boolean vegetarian status from explicit flag, exact lookup, or dish name keywords. */
export const resolveDishIsVeg = (dishName, explicitVeg) => {
  if (typeof explicitVeg === 'boolean') return explicitVeg;
  const raw = String(dishName || '').toLowerCase().trim();
  if (!raw) return true;
  if (Object.prototype.hasOwnProperty.call(DISH_VEG_MAP, raw)) {
    return DISH_VEG_MAP[raw];
  }
  const stripped = raw.replace(/\s*\(round\s*\d+\)\s*$/i, '').trim();
  if (Object.prototype.hasOwnProperty.call(DISH_VEG_MAP, stripped)) {
    return DISH_VEG_MAP[stripped];
  }
  return !NON_VEG_KEYWORD_REGEX.test(raw);
};

/** Standard Veg (green circle in square) / Non-Veg (red circle in square) dietary symbol. */
export const FoodTypeSymbol = ({ isVeg, size = 'md' }) => {
  const boxSize = size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4';
  const dotSize = size === 'sm' ? 'w-1.5 h-1.5' : 'w-2 h-2';

  if (isVeg) {
    return (
      <span
        className={`${boxSize} rounded-[3px] border-[1.5px] border-[#15803D] bg-white inline-flex items-center justify-center shrink-0 shadow-2xs`}
        title="Veg"
        aria-label="Vegetarian"
      >
        <span className={`${dotSize} rounded-full bg-[#15803D]`} />
      </span>
    );
  }

  return (
    <span
      className={`${boxSize} rounded-[3px] border-[1.5px] border-[#DC2626] bg-white inline-flex items-center justify-center shrink-0 shadow-2xs`}
      title="Non-Veg"
      aria-label="Non-Vegetarian"
    >
      <span className={`${dotSize} rounded-full bg-[#DC2626]`} />
    </span>
  );
};

export default FoodTypeSymbol;

