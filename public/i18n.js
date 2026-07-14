// תרגומים לשתי שפות. משתמשים ב-data-i18n / data-i18n-ph ב-HTML,
// ובפונקציה t() לטקסטים דינמיים ב-game.js.
const I18N = {
  he: {
    pageTitle: 'דאבל אונליין',
    appName: 'דאבל',
    tagline: 'מצאו את הסמל המשותף — הכי מהר!',
    yourName: 'השם שלך',
    namePlaceholder: 'הכניסו שם...',
    createRoom: 'צור חדר חדש',
    or: 'או',
    roomCodePlaceholder: 'קוד חדר',
    join: 'הצטרף',
    howToPlay: 'איך משחקים?',

    gameRoom: 'חדר משחק',
    roomCodeLabel: 'קוד החדר:',
    copy: 'העתק',
    copied: 'הועתק!',
    shareHint: 'שתפו את הקוד עם חברים כדי שיצטרפו',
    playersInRoom: 'שחקנים בחדר',
    startGame: 'התחל משחק',
    waitHost: 'ממתינים שהמארח יתחיל...',
    leave: 'יציאה',
    you: '(אתה)',

    findMatch: 'מצאו את הסמל המשותף!',
    cardsLeft: 'מצאו את הסמל המשותף!  (קלפים שנותרו: {n})',
    correctPick: '✓ כל הכבוד! נקודה לך',
    someoneFaster: '{name} היה מהיר יותר!',
    wrongPick: '✗ טעות! המתן רגע...',

    gameOverTitle: '🏆 המשחק נגמר!',
    noWinner: 'אין מנצח',
    winnerSingle: '🏆 {name} ניצח!',
    tie: '🏆 תיקו: {names}',
    playAgain: 'שחקו שוב',
    waitHostNewRound: 'ממתינים שהמארח יתחיל סיבוב חדש...',
    backToMenu: 'חזרה לתפריט',

    enterNameFirst: 'הכניסו שם קודם',
    codeIs4: 'קוד חדר הוא 4 תווים',
    genericError: 'שגיאה',
    roomNotFound: 'קוד חדר לא קיים',
    gameAlreadyStarted: 'המשחק כבר התחיל',

    // מסך הוראות
    howToTitle: 'איך משחקים',
    rule1: 'לכל שני קלפים יש בדיוק סמל אחד משותף.',
    rule2: 'המטרה: להיות הראשון שמזהה ולוחץ על הסמל המשותף שמופיע בשני הקלפים.',
    rule3: 'לחיצה נכונה = נקודה, ומיד מופיע זוג קלפים חדש.',
    rule4: 'לחיצה שגויה = נעילה קצרה של שנייה וחצי.',
    rule5: 'הראשון שמגיע ל-10 נקודות מנצח! 🏆',
    setupTitle: 'איך מתחילים',
    setup1: 'שחקן אחד לוחץ "צור חדר חדש" ומקבל קוד בן 4 תווים.',
    setup2: 'שאר השחקנים מזינים את הקוד ולוחצים "הצטרף".',
    setup3: 'המארח לוחץ "התחל משחק" — וכולם מתחרים!',
    gotIt: 'הבנתי, בואו נשחק!',
  },
  en: {
    pageTitle: 'Double Online',
    appName: 'Double',
    tagline: 'Find the matching symbol — fastest wins!',
    yourName: 'Your name',
    namePlaceholder: 'Enter name...',
    createRoom: 'Create new room',
    or: 'or',
    roomCodePlaceholder: 'Room code',
    join: 'Join',
    howToPlay: 'How to play?',

    gameRoom: 'Game room',
    roomCodeLabel: 'Room code:',
    copy: 'Copy',
    copied: 'Copied!',
    shareHint: 'Share the code with friends so they can join',
    playersInRoom: 'Players in room',
    startGame: 'Start game',
    waitHost: 'Waiting for the host to start...',
    leave: 'Leave',
    you: '(you)',

    findMatch: 'Find the matching symbol!',
    cardsLeft: 'Find the matching symbol!  (cards left: {n})',
    correctPick: '✓ Well done! A point for you',
    someoneFaster: '{name} was faster!',
    wrongPick: '✗ Wrong! Wait a moment...',

    gameOverTitle: '🏆 Game over!',
    noWinner: 'No winner',
    winnerSingle: '🏆 {name} wins!',
    tie: '🏆 Tie: {names}',
    playAgain: 'Play again',
    waitHostNewRound: 'Waiting for the host to start a new round...',
    backToMenu: 'Back to menu',

    enterNameFirst: 'Enter a name first',
    codeIs4: 'Room code is 4 characters',
    genericError: 'Error',
    roomNotFound: "Room code doesn't exist",
    gameAlreadyStarted: 'The game already started',

    // Instructions screen
    howToTitle: 'How to play',
    rule1: 'Every two cards share exactly one matching symbol.',
    rule2: 'Goal: be the first to spot and click the symbol that appears on both cards.',
    rule3: 'A correct click = a point, and a new pair of cards appears instantly.',
    rule4: 'A wrong click = a short 1.5-second lockout.',
    rule5: 'First to reach 10 points wins! 🏆',
    setupTitle: 'Getting started',
    setup1: 'One player clicks "Create new room" and gets a 4-character code.',
    setup2: 'The other players enter the code and click "Join".',
    setup3: 'The host clicks "Start game" — and everyone competes!',
    gotIt: "Got it, let's play!",
  },
};

let currentLang = (typeof localStorage !== 'undefined' && localStorage.getItem('lang')) || 'he';

function t(key, params) {
  let s = (I18N[currentLang] && I18N[currentLang][key]) || I18N.he[key] || key;
  if (params) {
    for (const k in params) s = s.replace(new RegExp('\\{' + k + '\\}', 'g'), params[k]);
  }
  return s;
}

function applyLang(lang) {
  if (lang) currentLang = lang;
  try { localStorage.setItem('lang', currentLang); } catch (e) {}

  document.documentElement.lang = currentLang === 'he' ? 'he' : 'en';
  document.documentElement.dir = currentLang === 'he' ? 'rtl' : 'ltr';
  document.title = t('pageTitle');

  document.querySelectorAll('[data-i18n]').forEach((el) => {
    el.textContent = t(el.dataset.i18n);
  });
  document.querySelectorAll('[data-i18n-ph]').forEach((el) => {
    el.placeholder = t(el.dataset.i18nPh);
  });

  const btn = document.getElementById('langToggle');
  if (btn) btn.textContent = currentLang === 'he' ? 'English' : 'עברית';

  if (typeof onLangChange === 'function') onLangChange();
}
