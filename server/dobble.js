// יצירת חפיסת "דאבל" מבוססת מישור פרויקטיבי מסדר n (n ראשוני).
// עבור n=7 מתקבלים 57 קלפים, 57 סמלים, 8 סמלים בכל קלף,
// כאשר כל שני קלפים חולקים בדיוק סמל אחד.

function generateDobbleDeck(n) {
  const cards = [];

  // קלף ראשון: 0, 1, ..., n
  const first = [];
  for (let i = 0; i <= n; i++) first.push(i);
  cards.push(first);

  // n קלפים שמכילים את הסמל 0
  for (let j = 0; j < n; j++) {
    const card = [0];
    for (let k = 0; k < n; k++) {
      card.push(n + 1 + n * j + k);
    }
    cards.push(card);
  }

  // n*n קלפים שמכילים את הסמלים 1..n
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const card = [i + 1];
      for (let k = 0; k < n; k++) {
        card.push(n + 1 + n * k + ((i * k + j) % n));
      }
      cards.push(card);
    }
  }

  return cards; // [[symbolId, ...], ...]
}

// ערבוב Fisher-Yates במקום.
function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// מחזיר את הסמל המשותף היחיד בין שני קלפים (או null אם אין).
function commonSymbol(cardA, cardB) {
  for (const s of cardA) {
    if (cardB.includes(s)) return s;
  }
  return null;
}

// בדיקת תקינות: כל שני קלפים חייבים לחלוק בדיוק סמל אחד.
function verifyDeck(deck) {
  for (let i = 0; i < deck.length; i++) {
    for (let j = i + 1; j < deck.length; j++) {
      let shared = 0;
      for (const s of deck[i]) if (deck[j].includes(s)) shared++;
      if (shared !== 1) {
        return { ok: false, i, j, shared };
      }
    }
  }
  return { ok: true, cards: deck.length };
}

module.exports = { generateDobbleDeck, shuffle, commonSymbol, verifyDeck };
