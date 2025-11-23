// server.js
const express = require('express');
const http = require('http');
const socketIo = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = socketIo(server);

const PORT = 3000;

app.use(express.static(__dirname + '/public'));

const activeUsers = new Map(); 

io.on('connection', (socket) => {
    console.log(`[CONNECT] Новый пользователь: ${socket.id}`);
    
    socket.on('register user', (userData) => {
        socket.username = userData.name || 'Гость';
        activeUsers.set(socket.id, { name: socket.username });
        console.log(`[USER] Пользователь ${socket.username} зарегистрирован.`);
    });

    socket.on('chat message', (msg) => {
        const fullMsg = {
            id: socket.id,
            user: socket.username || 'Гость', 
            text: msg.text, 
            img: msg.img, 
            t: Date.now()
        };
        console.log(`[MSG] ${fullMsg.user}: ${fullMsg.text.substring(0, 30)}...`);
        io.emit('chat message', fullMsg); 
    });

    socket.on('disconnect', () => {
        console.log(`[DISCONNECT] Пользователь отключился: ${socket.id}`);
        activeUsers.delete(socket.id);
    });
});

server.listen(PORT, () => {
    console.log(`✅ AirChat Server запущен на http://localhost:${PORT}`);
});