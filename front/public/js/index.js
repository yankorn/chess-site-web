let gameHasStarted = false;
let board = null;
let game = new Chess();
let $status = $('#status');

let gameOver = false;
let resultShown = false;


/* ================= PGN ================= */

function updatePGN() {

    const history = game.history();
    const tableBody = document.querySelector("#pgnTable tbody");

    if (!tableBody) return;

    tableBody.innerHTML = "";

    for (let i = 0; i < history.length; i += 2) {

        const moveNumber = Math.floor(i / 2) + 1;
        const whiteMove = history[i] || "";
        const blackMove = history[i + 1] || "";

        const row = document.createElement("tr");

        row.innerHTML = `
            <td>${moveNumber}</td>
            <td>${whiteMove}</td>
            <td>${blackMove}</td>
        `;

        tableBody.appendChild(row);
    }

    const container = document.querySelector(".pgn-container");
    if (container)
        container.scrollTop = container.scrollHeight;
}


/* ================= HIGHLIGHT ================= */

function removeHighlights() {

    document
        .querySelectorAll('#myBoard .square-55d63')
        .forEach(square => {

            square.classList.remove('square-highlight');
            square.classList.remove('square-selected');

        });
}


function highlightMoves(square) {

    removeHighlights();

    const moves = game.moves({
        square: square,
        verbose: true
    });

    if (moves.length === 0) return;

    const selectedSquare =
        document.querySelector('#myBoard .square-' + square);

    if (selectedSquare)
        selectedSquare.classList.add('square-selected');

    moves.forEach(move => {

        const targetSquare =
            document.querySelector('#myBoard .square-' + move.to);

        if (targetSquare)
            targetSquare.classList.add('square-highlight');

    });
}


/* ================= RESULT ================= */

function showGameResult(message) {

    if (resultShown) return;

    resultShown = true;

    const overlay = document.createElement("div");

    overlay.innerHTML = `
        <div style="
            position:fixed;
            top:0;
            left:0;
            width:100%;
            height:100%;
            background:rgba(0,0,0,0.85);
            display:flex;
            justify-content:center;
            align-items:center;
            z-index:9999;">
            <div style="
                background:#1e293b;
                padding:40px;
                border-radius:20px;
                text-align:center;
                color:white;">
                <h2>${message}</h2>
                <button onclick="location.reload()">เล่นอีกครั้ง</button>
                <button onclick="window.location.href='/'">ออกจากเกม</button>
            </div>
        </div>
    `;

    document.body.appendChild(overlay);
}


/* ================= DRAG ================= */

function onDragStart(source, piece) {

    if (game.game_over()) return false;
    if (!gameHasStarted) return false;
    if (gameOver) return false;

    if (
        (playerColor === 'white' && piece.startsWith('b')) ||
        (playerColor === 'black' && piece.startsWith('w'))
    ) return false;

    if (
        (game.turn() === 'w' && piece.startsWith('b')) ||
        (game.turn() === 'b' && piece.startsWith('w'))
    ) return false;

    highlightMoves(source); // ⭐ highlight ตอน drag
}


/* ================= DROP ================= */

function onDrop(source, target) {

    removeHighlights();

    let move = {
        from: source,
        to: target,
        promotion: 'q'
    };

    let result = game.move(move);

    if (result === null) return 'snapback';

    socket.emit('move', move);

    board.position(game.fen());

    updateStatus();
    updatePGN();
}


/* ================= CLICK highlight ================= */

$('#myBoard').on('mousedown', '.square-55d63', function () {

    const square = this.className
        .split(' ')
        .find(c => c.startsWith('square-') && c.length === 9)
        .replace('square-', '');

    highlightMoves(square);

});


/* ================= SOCKET RECEIVE ================= */

socket.on('newMove', function(move) {

    game.move(move);

    board.position(game.fen());

    removeHighlights();

    updateStatus();
    updatePGN();
});


function onSnapEnd() {
    board.position(game.fen());
}


/* ================= STATUS ================= */

function updateStatus() {

    var status = '';
    var moveColor = game.turn() === 'b' ? 'Black' : 'White';

    if (game.in_checkmate()) {

        let winner =
            moveColor === 'White' ? 'Black' : 'White';

        if (winner.toLowerCase() === playerColor)
            showGameResult("🏆 คุณชนะ!");
        else
            showGameResult("💀 คุณแพ้!");

        status = "Checkmate";
    }

    else if (game.in_draw()) {

        showGameResult("🤝 เสมอ!");
        status = "Draw";
    }

    else if (gameOver) {

        showGameResult("🎉 ฝ่ายตรงข้ามออก คุณชนะ!");
        status = "Opponent disconnected";
    }

    else if (!gameHasStarted)
        status = "Waiting for opponent...";

    else {

        status = moveColor + " to move";

        if (game.in_check())
            status += " (Check)";
    }

    $status.html(status);
}


/* ================= BOARD ================= */

var config = {

    draggable: true,
    position: 'start',

    onDragStart: onDragStart,
    onDrop: onDrop,
    onSnapEnd: onSnapEnd,

    pieceTheme:
        '/public/img/chesspieces/wikipedia/{piece}.png'
};


board = Chessboard('myBoard', config);


if (playerColor === 'black')
    board.flip();


updateStatus();
updatePGN();


/* ================= JOIN GAME ================= */

var urlParams =
    new URLSearchParams(window.location.search);


if (urlParams.get('code')) {

    socket.emit('joinGame', {

        code: urlParams.get('code')

    });

}


socket.on('startGame', function() {

    gameHasStarted = true;

    updateStatus();

});


socket.on('gameOverDisconnect', function() {

    gameOver = true;

    updateStatus();

});