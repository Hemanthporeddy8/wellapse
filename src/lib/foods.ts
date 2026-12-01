export type Food = {
  name: string;
  emoji: string;
  serving: string;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
};

// Typical values per serving (approximate).
export const FOODS: Food[] = [
  { name: "Apple", emoji: "🍎", serving: "1 medium", kcal: 95, protein: 0.5, carbs: 25, fat: 0.3 },
  { name: "Banana", emoji: "🍌", serving: "1 medium", kcal: 105, protein: 1.3, carbs: 27, fat: 0.4 },
  { name: "Orange", emoji: "🍊", serving: "1 medium", kcal: 62, protein: 1.2, carbs: 15, fat: 0.2 },
  { name: "Grapes", emoji: "🍇", serving: "1 cup", kcal: 104, protein: 1.1, carbs: 27, fat: 0.2 },
  { name: "Strawberries", emoji: "🍓", serving: "1 cup", kcal: 49, protein: 1, carbs: 12, fat: 0.5 },
  { name: "Watermelon", emoji: "🍉", serving: "2 cups", kcal: 92, protein: 1.8, carbs: 23, fat: 0.5 },
  { name: "Avocado", emoji: "🥑", serving: "½ fruit", kcal: 160, protein: 2, carbs: 9, fat: 15 },
  { name: "Salad (mixed greens)", emoji: "🥗", serving: "1 bowl", kcal: 120, protein: 3, carbs: 12, fat: 7 },
  { name: "Broccoli", emoji: "🥦", serving: "1 cup", kcal: 55, protein: 3.7, carbs: 11, fat: 0.6 },
  { name: "Carrot", emoji: "🥕", serving: "1 medium", kcal: 25, protein: 0.6, carbs: 6, fat: 0.1 },
  { name: "Corn on the cob", emoji: "🌽", serving: "1 ear", kcal: 99, protein: 3.4, carbs: 21, fat: 1.5 },
  { name: "Potato (baked)", emoji: "🥔", serving: "1 medium", kcal: 161, protein: 4.3, carbs: 37, fat: 0.2 },
  { name: "French fries", emoji: "🍟", serving: "medium", kcal: 365, protein: 4, carbs: 48, fat: 17 },
  { name: "Boiled egg", emoji: "🥚", serving: "1 large", kcal: 78, protein: 6, carbs: 0.6, fat: 5 },
  { name: "Omelette", emoji: "🍳", serving: "2 eggs", kcal: 190, protein: 13, carbs: 1, fat: 15 },
  { name: "Toast with butter", emoji: "🍞", serving: "2 slices", kcal: 220, protein: 5, carbs: 26, fat: 11 },
  { name: "Bagel with cream cheese", emoji: "🥯", serving: "1 bagel", kcal: 360, protein: 12, carbs: 56, fat: 10 },
  { name: "Pancakes", emoji: "🥞", serving: "3 pancakes", kcal: 350, protein: 9, carbs: 56, fat: 10 },
  { name: "Oatmeal", emoji: "🥣", serving: "1 bowl", kcal: 190, protein: 7, carbs: 33, fat: 3.5 },
  { name: "Cereal with milk", emoji: "🥣", serving: "1 bowl", kcal: 250, protein: 8, carbs: 46, fat: 4 },
  { name: "Greek yogurt", emoji: "🍦", serving: "1 cup", kcal: 150, protein: 20, carbs: 8, fat: 4 },
  { name: "Milk", emoji: "🥛", serving: "1 glass", kcal: 120, protein: 8, carbs: 12, fat: 5 },
  { name: "Cheese", emoji: "🧀", serving: "30 g", kcal: 113, protein: 7, carbs: 0.4, fat: 9 },
  { name: "Grilled chicken breast", emoji: "🍗", serving: "150 g", kcal: 250, protein: 46, carbs: 0, fat: 5.5 },
  { name: "Fried chicken", emoji: "🍗", serving: "2 pieces", kcal: 520, protein: 38, carbs: 18, fat: 32 },
  { name: "Steak", emoji: "🥩", serving: "200 g", kcal: 540, protein: 52, carbs: 0, fat: 36 },
  { name: "Bacon", emoji: "🥓", serving: "3 slices", kcal: 130, protein: 9, carbs: 0.4, fat: 10 },
  { name: "Salmon fillet", emoji: "🐟", serving: "150 g", kcal: 310, protein: 34, carbs: 0, fat: 18 },
  { name: "Shrimp", emoji: "🍤", serving: "100 g", kcal: 99, protein: 24, carbs: 0.2, fat: 0.3 },
  { name: "Sushi roll", emoji: "🍣", serving: "6 pieces", kcal: 250, protein: 9, carbs: 38, fat: 7 },
  { name: "Cheeseburger", emoji: "🍔", serving: "1 burger", kcal: 535, protein: 28, carbs: 40, fat: 28 },
  { name: "Hot dog", emoji: "🌭", serving: "1 with bun", kcal: 290, protein: 11, carbs: 24, fat: 17 },
  { name: "Pizza slice", emoji: "🍕", serving: "1 slice", kcal: 285, protein: 12, carbs: 36, fat: 10 },
  { name: "Sandwich", emoji: "🥪", serving: "1 sandwich", kcal: 350, protein: 18, carbs: 38, fat: 14 },
  { name: "Burrito", emoji: "🌯", serving: "1 burrito", kcal: 480, protein: 20, carbs: 58, fat: 18 },
  { name: "Taco", emoji: "🌮", serving: "1 taco", kcal: 210, protein: 9, carbs: 21, fat: 10 },
  { name: "Pasta with tomato sauce", emoji: "🍝", serving: "1 plate", kcal: 420, protein: 14, carbs: 78, fat: 6 },
  { name: "Mac and cheese", emoji: "🧀", serving: "1 cup", kcal: 380, protein: 14, carbs: 45, fat: 16 },
  { name: "White rice", emoji: "🍚", serving: "1 cup", kcal: 205, protein: 4.3, carbs: 45, fat: 0.4 },
  { name: "Fried rice", emoji: "🍛", serving: "1 plate", kcal: 450, protein: 12, carbs: 68, fat: 15 },
  { name: "Chicken curry with rice", emoji: "🍛", serving: "1 plate", kcal: 560, protein: 30, carbs: 66, fat: 18 },
  { name: "Ramen", emoji: "🍜", serving: "1 bowl", kcal: 480, protein: 18, carbs: 62, fat: 17 },
  { name: "Dumplings", emoji: "🥟", serving: "6 pieces", kcal: 300, protein: 12, carbs: 36, fat: 11 },
  { name: "Dosa", emoji: "🫓", serving: "1 plain", kcal: 168, protein: 4, carbs: 29, fat: 3.7 },
  { name: "Idli", emoji: "🍚", serving: "2 pieces", kcal: 116, protein: 4, carbs: 24, fat: 0.4 },
  { name: "Chapati / roti", emoji: "🫓", serving: "1 piece", kcal: 104, protein: 3, carbs: 18, fat: 2.5 },
  { name: "Dal (lentils)", emoji: "🥘", serving: "1 cup", kcal: 230, protein: 18, carbs: 40, fat: 1 },
  { name: "Paneer curry", emoji: "🥘", serving: "1 cup", kcal: 330, protein: 16, carbs: 10, fat: 26 },
  { name: "Falafel wrap", emoji: "🌯", serving: "1 wrap", kcal: 430, protein: 14, carbs: 55, fat: 17 },
  { name: "Hummus & pita", emoji: "🫓", serving: "1 serving", kcal: 280, protein: 9, carbs: 34, fat: 12 },
  { name: "Almonds", emoji: "🌰", serving: "30 g", kcal: 170, protein: 6, carbs: 6, fat: 15 },
  { name: "Peanut butter", emoji: "🥜", serving: "2 tbsp", kcal: 190, protein: 7, carbs: 7, fat: 16 },
  { name: "Protein shake", emoji: "🥤", serving: "1 scoop", kcal: 130, protein: 25, carbs: 4, fat: 2 },
  { name: "Smoothie", emoji: "🥤", serving: "1 glass", kcal: 220, protein: 4, carbs: 50, fat: 2 },
  { name: "Donut", emoji: "🍩", serving: "1 glazed", kcal: 250, protein: 3, carbs: 31, fat: 14 },
  { name: "Chocolate bar", emoji: "🍫", serving: "1 bar (45 g)", kcal: 235, protein: 3, carbs: 26, fat: 13 },
  { name: "Cookie", emoji: "🍪", serving: "1 large", kcal: 220, protein: 2.5, carbs: 30, fat: 11 },
  { name: "Ice cream", emoji: "🍨", serving: "1 cup", kcal: 270, protein: 4.5, carbs: 32, fat: 14 },
  { name: "Cake slice", emoji: "🍰", serving: "1 slice", kcal: 350, protein: 4, carbs: 50, fat: 15 },
  { name: "Soda", emoji: "🥤", serving: "1 can", kcal: 140, protein: 0, carbs: 39, fat: 0 },
  { name: "Orange juice", emoji: "🧃", serving: "1 glass", kcal: 112, protein: 1.7, carbs: 26, fat: 0.5 },
  { name: "Latte", emoji: "☕", serving: "1 medium", kcal: 190, protein: 10, carbs: 19, fat: 7 },
  { name: "Beer", emoji: "🍺", serving: "1 bottle", kcal: 150, protein: 1.6, carbs: 13, fat: 0 },
];

// Cartoon stickers used by the Snapchat-style editor.
export const STICKERS = [
  "🐶", "🐱", "🐼", "🦊", "🐸", "🦄", "🐵", "🐷",
  "😋", "😎", "🤤", "🥳", "😍", "🤩", "🤪", "😇",
  "👑", "🎩", "🕶️", "🎀", "🔥", "⭐", "🌈", "💖",
  "🍕", "🍔", "🥑", "🍓", "🍩", "💪", "🏆", "✨",
];

export const FILTERS: { id: string; label: string; css: string }[] = [
  { id: "none", label: "Normal", css: "none" },
  { id: "pop", label: "Cartoon pop", css: "saturate(1.9) contrast(1.25) brightness(1.05)" },
  { id: "warm", label: "Warm", css: "sepia(0.35) saturate(1.4) hue-rotate(-10deg)" },
  { id: "cool", label: "Cool", css: "saturate(1.2) hue-rotate(15deg) brightness(1.05)" },
  { id: "noir", label: "Noir", css: "grayscale(1) contrast(1.3)" },
  { id: "dream", label: "Dreamy", css: "blur(0.6px) saturate(1.5) brightness(1.15) contrast(0.95)" },
];
