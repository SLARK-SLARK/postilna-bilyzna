/* КАТАЛОГ ТОВАРІВ
   1) Дублюй будь-який об'єкт { ... }, щоб додати товар.
   2) price вказуй числом без грн, наприклад 1499. Якщо ціни ще немає — залиш null.
   3) image — шлях до фото, наприклад "assets/products/komplekt-1.jpg".
   4) category — назва категорії. Категорії у фільтрах формуються автоматично.
*/
window.PRODUCTS = [
  { id: 1, name: "Комплект «Ніжність»", category: "Комплекти", size: "Євро", description: "М’який дотик і спокійні відтінки для твоєї спальні.", price: null, image: "", tag: "Бестселер", tone: "sand" },
  { id: 2, name: "Комплект «Тиша»", category: "Комплекти", size: "Двоспальний", description: "Лаконічний дизайн для легкого та приємного відпочинку.", price: null, image: "", tag: "Новинка", tone: "sage" },
  { id: 3, name: "Комплект «Ранок»", category: "Комплекти", size: "Євро", description: "Ніжні кольори, що створюють атмосферу затишку.", price: null, image: "", tag: "", tone: "rose" },
  { id: 4, name: "Комплект «Хмаринка»", category: "Комплекти", size: "Сімейний", description: "Комфорт для тих вечорів, коли хочеться сповільнитися.", price: null, image: "", tag: "", tone: "blue" },
  { id: 5, name: "Простирадло «Базове»", category: "Простирадла", size: "На вибір", description: "Практична основа для твого улюбленого комплекту.", price: null, image: "", tag: "", tone: "sand" },
  { id: 6, name: "Набір наволочок", category: "Наволочки", size: "На вибір", description: "Деталь, яка додає завершеності спальному місцю.", price: null, image: "", tag: "", tone: "sage" },
  { id: 7, name: "Комплект «Лаванда»", category: "Комплекти", size: "Полуторний", description: "Стриманий акцент і відчуття свіжості у спальні.", price: null, image: "", tag: "", tone: "rose" },
  { id: 8, name: "Комплект «Спокій»", category: "Комплекти", size: "Двоспальний", description: "Для домашнього затишку, до якого хочеться повертатись.", price: null, image: "", tag: "", tone: "blue" }
];
