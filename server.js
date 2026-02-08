// server.js
const express = require('express');
const http = require('http');
const socketIo = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = socketIo(server);

const PORT = 3000;
const CHAT_HISTORY_LIMIT = 200;

app.use(express.static(__dirname + '/public'));

const activeUsers = new Map();
const chatHistory = [];

const normalizeName = (name) => {
    const trimmed = String(name || '').trim();
    if (!trimmed) return 'Гость';
    return trimmed.slice(0, 32);
};

const buildUsersPayload = () =>
    Array.from(activeUsers.entries()).map(([id, user]) => ({
        id,
        name: user.name,
    }));

const pushHistory = (message) => {
    chatHistory.push(message);
    if (chatHistory.length > CHAT_HISTORY_LIMIT) {
        chatHistory.shift();
    }
};

io.on('connection', (socket) => {
    console.log(`[CONNECT] Новый пользователь: ${socket.id}`);
    socket.emit('chat history', chatHistory);
    socket.emit('users update', buildUsersPayload());

    socket.on('register user', (userData) => {
        socket.username = normalizeName(userData?.name);
        activeUsers.set(socket.id, { name: socket.username });
        console.log(`[USER] Пользователь ${socket.username} зарегистрирован.`);
        io.emit('users update', buildUsersPayload());
    });

    socket.on('chat message', (msg) => {
        const text = String(msg?.text || '').trim();
        const img = msg?.img || null;
        if (!text && !img) return;
        const fullMsg = {
            id: socket.id,
            user: socket.username || 'Гость',
            text,
            img,
            t: Date.now(),
        };
        pushHistory(fullMsg);
        console.log(`[MSG] ${fullMsg.user}: ${text.substring(0, 30)}...`);
        io.emit('chat message', fullMsg);
    });

    socket.on('private message', (msg) => {
        const text = String(msg?.text || '').trim();
        const img = msg?.img || null;
        const to = msg?.to;
        if (!to || (!text && !img)) return;
        const fullMsg = {
            from: socket.id,
            to,
            user: socket.username || 'Гость',
            text,
            img,
            t: Date.now(),
        };
        socket.emit('private message', fullMsg);
        io.to(to).emit('private message', fullMsg);
    });

    socket.on('disconnect', () => {
        console.log(`[DISCONNECT] Пользователь отключился: ${socket.id}`);
        activeUsers.delete(socket.id);
        io.emit('users update', buildUsersPayload());
    });
});

server.listen(PORT, () => {
    console.log(`✅ AirChat Server запущен на http://localhost:${PORT}`);
});
