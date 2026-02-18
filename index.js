require('dotenv').config();

const path = require('path');

const serverPath = path.join(__dirname, 'server', 'server.js');

try {
    require(serverPath);
    console.log("Server started successfully");
} catch (err) {
    console.error("Failed to start server:", err);
}