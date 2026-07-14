const path = require('path');
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const { generateDobbleDeck, shuffle, commonSymbol } = require('./dobble');

const N = 7;                 // סדר המישור הפרויקטיבי -> 57 קלפים, 8 סמלים לקלף
const TARGET_SCORE = 10;     // ניקוד יעד לניצחון
const NEXT_PAIR_DELAY = 900; // מ"ש בין סיבובים (זמן לראות מי זכה)

const app = express();
const server = http.createServer(app);
const io = new Server(server);

const PUBLIC_DIR = path.join(__dirname, '..', 'public');
app.use(express.static(PUBLIC_DIR));

// הגשה מפורשת של דף הבית לנתיב הראשי (חלק מסביבות האירוח לא מגישות index.html אוטומטית ל-"/").
app.get('/', (req, res) => {
  res.sendFile(path.join(PUBLIC_DIR, 'index.html'));
});

// roomCode -> room
const rooms = new Map();

function makeRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // בלי תווים מבלבלים
  let code;
  do {
    code = '';
    for (let i = 0; i < 4; i++) code += chars[Math.floor(Math.random() * chars.length)];
  } while (rooms.has(code));
  return code;
}

function publicPlayers(room) {
  return room.players.map((p) => ({
    id: p.id,
    name: p.name,
    score: room.scores[p.id] || 0,
    isHost: p.id === room.hostId,
  }));
}

function emitLobby(room) {
  io.to(room.code).emit('lobbyUpdate', {
    code: room.code,
    players: publicPlayers(room),
    state: room.state,
  });
}

function dealPair(room) {
  // צריך לפחות שני קלפים בחפיסה
  if (room.deck.length < 2) {
    endGame(room);
    return;
  }
  const cardA = room.deck.pop();
  const cardB = room.deck.pop();
  const answer = commonSymbol(cardA, cardB);
  room.currentPair = { cardA, cardB, answer, resolved: false };
  room.locked = {}; // playerId -> until timestamp

  io.to(room.code).emit('newPair', {
    cardA,
    cardB,
    remaining: room.deck.length,
  });
}

function endGame(room) {
  room.state = 'ended';
  const players = publicPlayers(room).sort((a, b) => b.score - a.score);
  const topScore = players.length ? players[0].score : 0;
  const winners = players.filter((p) => p.score === topScore && topScore > 0);
  io.to(room.code).emit('gameOver', {
    players,
    winners: winners.map((w) => w.name),
  });
}

function startGame(room) {
  room.deck = shuffle(generateDobbleDeck(N));
  room.scores = {};
  room.players.forEach((p) => (room.scores[p.id] = 0));
  room.state = 'playing';
  io.to(room.code).emit('gameStarted');
  emitLobby(room);
  dealPair(room);
}

io.on('connection', (socket) => {
  socket.data.roomCode = null;

  socket.on('createRoom', (name, cb) => {
    const code = makeRoomCode();
    const room = {
      code,
      players: [{ id: socket.id, name: sanitizeName(name) }],
      hostId: socket.id,
      scores: { [socket.id]: 0 },
      deck: [],
      currentPair: null,
      locked: {},
      state: 'lobby',
    };
    rooms.set(code, room);
    socket.join(code);
    socket.data.roomCode = code;
    if (typeof cb === 'function') cb({ ok: true, code, youAreHost: true });
    emitLobby(room);
  });

  socket.on('joinRoom', ({ name, code }, cb) => {
    code = (code || '').toUpperCase().trim();
    const room = rooms.get(code);
    if (!room) return cb && cb({ ok: false, error: 'roomNotFound' });
    if (room.state !== 'lobby') return cb && cb({ ok: false, error: 'gameAlreadyStarted' });
    room.players.push({ id: socket.id, name: sanitizeName(name) });
    room.scores[socket.id] = 0;
    socket.join(code);
    socket.data.roomCode = code;
    if (cb) cb({ ok: true, code, youAreHost: socket.id === room.hostId });
    emitLobby(room);
  });

  socket.on('startGame', () => {
    const room = rooms.get(socket.data.roomCode);
    if (!room || socket.id !== room.hostId) return;
    if (room.players.length < 1) return;
    startGame(room);
  });

  socket.on('pickSymbol', (symbolId) => {
    const room = rooms.get(socket.data.roomCode);
    if (!room || room.state !== 'playing' || !room.currentPair) return;
    if (room.currentPair.resolved) return;

    // נעילה אחרי טעות
    const now = Date.now();
    if (room.locked[socket.id] && room.locked[socket.id] > now) return;

    if (symbolId === room.currentPair.answer) {
      room.currentPair.resolved = true;
      room.scores[socket.id] = (room.scores[socket.id] || 0) + 1;
      const winner = room.players.find((p) => p.id === socket.id);
      io.to(room.code).emit('roundResult', {
        winnerId: socket.id,
        winnerName: winner ? winner.name : '?',
        symbolId,
        scores: publicPlayers(room),
      });

      if (room.scores[socket.id] >= TARGET_SCORE) {
        setTimeout(() => endGame(room), NEXT_PAIR_DELAY);
      } else {
        setTimeout(() => {
          if (rooms.get(room.code) && room.state === 'playing') dealPair(room);
        }, NEXT_PAIR_DELAY);
      }
    } else {
      // טעות: נעילה קצרה
      room.locked[socket.id] = now + 1500;
      socket.emit('wrongPick', { until: room.locked[socket.id] });
    }
  });

  socket.on('playAgain', () => {
    const room = rooms.get(socket.data.roomCode);
    if (!room || socket.id !== room.hostId) return;
    room.state = 'lobby';
    room.currentPair = null;
    room.players.forEach((p) => (room.scores[p.id] = 0));
    emitLobby(room);
  });

  socket.on('leaveRoom', () => {
    handleLeave(socket);
  });

  socket.on('disconnect', () => {
    handleLeave(socket);
  });
});

function handleLeave(socket) {
  const code = socket.data.roomCode;
  if (!code) return;
  const room = rooms.get(code);
  if (!room) return;

  room.players = room.players.filter((p) => p.id !== socket.id);
  delete room.scores[socket.id];
  socket.leave(code);
  socket.data.roomCode = null;

  if (room.players.length === 0) {
    rooms.delete(code);
    return;
  }

  // אם המארח עזב — העברת מארחות לשחקן הראשון שנשאר
  if (room.hostId === socket.id) {
    room.hostId = room.players[0].id;
  }

  emitLobby(room);
}

function sanitizeName(name) {
  name = (name || '').toString().trim().slice(0, 16);
  return name || 'שחקן';
}

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`דאבל אונליין רץ על http://localhost:${PORT}`);
});
