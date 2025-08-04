const game = new Chess();
// --- SOUND & MUSIC SETUP ---
const backgroundMusic = document.getElementById("backgroundMusic");
const moveSound = document.getElementById("moveSound");

let musicStarted = false;
window.addEventListener("click", () => {
    if (!musicStarted) {
        backgroundMusic.play().catch(() => {}); // prevent errors if autoplay fails
        musicStarted = true;
    }
});

function toggleMusic() {
    if (backgroundMusic.paused) {
        backgroundMusic.play();
        document.getElementById("musicToggle").textContent = "🔊 Music";
    } else {
        backgroundMusic.pause();
        document.getElementById("musicToggle").textContent = "🔇 Music";
    }
}

function playMoveSound() {
    moveSound.currentTime = 0;
    moveSound.play().catch(() => {}); // prevent errors if autoplay fails
}

window.selected = null;
window.gameOver = false;
window.opponent = "human"; // 'human' or 'computer'
window.computerLevel = "easy";

// Tournament data
if (!window.tournamentWins) {
    window.tournamentWins = { white: 0, black: 0 };
}
if (!window.seriesCount) {
    window.seriesCount = 1;
}

function getPieceImage(piece) {
    if (!piece) return '';
    const color = piece === piece.toUpperCase() ? 'white' : 'black';
    const typeMap = { p: 'pawn', r: 'rook', n: 'knight', b: 'bishop', q: 'queen', k: 'king' };
    return `image/${color}_${typeMap[piece.toLowerCase()]}.png`;
}

function renderBoard() {
    const boardDiv = document.getElementById('chessboard');
    boardDiv.innerHTML = '';
    const boardArr = game.board();
    const kingIdx = game.inCheck && game.inCheck() ? findKingIdx(game.turn()) : null;

    for (let row = 0; row < 8; row++) {
        for (let col = 0; col < 8; col++) {
            const idx = row * 8 + col;
            const square = document.createElement('div');
            square.className = 'square ' + ((row + col) % 2 === 0 ? 'white' : 'black');
            if (window.selected?.row === row && window.selected.col === col) square.classList.add('selected');
            if (kingIdx === idx) square.classList.add('king-check');

            const piece = boardArr[idx];
            if (piece) {
                const img = document.createElement('img');
                img.src = getPieceImage(piece);
                img.className = 'piece-img';
                square.appendChild(img);
            }
            square.onclick = () => handleSquareClick(row, col);
            boardDiv.appendChild(square);
        }
    }
}

function handleSquareClick(row, col) {
    if (window.gameOver) return;

    const idx = row * 8 + col;
    const boardArr = game.board();
    const turn = game.turn() === 'w' ? 'white' : 'black';
    const piece = boardArr[idx];

    if (window.selected) {
        const fromIdx = window.selected.row * 8 + window.selected.col;
        const legalMoves = game.moves();
        let moveObj = legalMoves.find(m => m.from === fromIdx && m.to === idx);

        const fromPiece = boardArr[fromIdx];
        const isPawn = fromPiece && fromPiece.toLowerCase() === 'p';
        const promotionRow = (fromPiece === 'P' && row === 0) || (fromPiece === 'p' && row === 7);

        if (moveObj && isPawn && promotionRow) {
            showPromotionModal(promo => {
                moveObj = { ...moveObj, promotion: promo };
                game.move(moveObj);
                postMoveActions();
                if (window.opponent === "computer") computerMove();
            });
            return;
        }

        if (moveObj) {
            game.move(moveObj);
            postMoveActions();
            if (window.opponent === "computer") computerMove();
        } else {
            window.selected = piece && ((turn === 'white' && piece === piece.toUpperCase()) || (turn === 'black' && piece === piece.toLowerCase()))
                ? { row, col } : null;
            renderBoard();
        }
    } else if (piece && ((turn === 'white' && piece === piece.toUpperCase()) || (turn === 'black' && piece === piece.toLowerCase()))) {
        window.selected = { row, col };
        renderBoard();
    }
}

function postMoveActions() {
    playMoveSound();
    window.selected = null;
    renderBoard();
    updateStatus();
    updatePlayerInfo();
    checkGameOver();
}

function computerMove() {
    if (game.turn() === 'b' && window.opponent === "computer" && !window.gameOver) {
        setTimeout(() => {
            const aiMove = game.getComputerMove(window.computerLevel);
            if (aiMove) {
                game.move(aiMove);
                postMoveActions();
            }
        }, 300); // Simulate thinking delay
    }
}

function findKingIdx(colorChar) {
    const kingChar = colorChar === 'w' ? 'K' : 'k';
    return game.board().findIndex(p => p === kingChar);
}

function showPromotionModal(onSelect) {
    document.getElementById('promotion-modal')?.remove();
    const modal = document.createElement('div');
    modal.id = 'promotion-modal';
    modal.className = 'modal';
    modal.innerHTML = `
        <div class="modal-content">
            <div style="margin-bottom:10px;">Choose promotion piece:</div>
            <button data-piece="q">Queen</button>
            <button data-piece="r">Rook</button>
            <button data-piece="b">Bishop</button>
            <button data-piece="n">Knight</button>
        </div>
    `;
    document.body.appendChild(modal);
    modal.querySelectorAll('button').forEach(btn => {
        btn.onclick = () => {
            modal.remove();
            onSelect(btn.getAttribute('data-piece'));
        };
    });
}

function updateStatus() {
    const status = document.getElementById('status');
    if (window.gameOver) status.textContent = '';
    else if (game.inCheck && game.inCheck()) {
        status.textContent = `${getPlayerName()} to move - Check!`;
    } else {
        status.textContent = `${getPlayerName()} to move`;
    }
}

// function getPlayerName() {
//     return game.players ? game.players[game.turn() === 'w' ? 'white' : 'black'] : (game.turn() === 'w' ? 'White' : 'Black');
// }
function getPlayerName() {
    return game.players
        ? game.players[game.turn() === 'w' ? 'white' : 'black']
        : (game.turn() === 'w' ? 'White' : 'Black');
}


function updatePlayerInfo() {
    const infoDiv = document.getElementById('player-info');
    if (game.players) {
        infoDiv.textContent = `White: ${game.players.white} (${game.players.whiteClass}) | Black: ${game.players.black} (${game.players.blackClass})`;
    } else {
        infoDiv.textContent = 'White | Black';
    }
}

function updateTournamentTable() {
    document.getElementById('white-player-name').textContent = game.players?.white || '-';
    document.getElementById('black-player-name').textContent = game.players?.black || '-';
    document.getElementById('white-player-class').textContent = game.players?.whiteClass || '-';
    document.getElementById('black-player-class').textContent = game.players?.blackClass || '-';
    document.getElementById('white-player-wins').textContent = window.tournamentWins.white;
    document.getElementById('black-player-wins').textContent = window.tournamentWins.black;

    let info = document.getElementById('series-info');
    if (!info) {
        info = document.createElement('div');
        info.id = 'series-info';
        info.style.margin = "10px 0 0 0";
        info.style.fontWeight = "bold";
        document.getElementById('tournament-table-container').parentNode.insertBefore(info, document.getElementById('tournament-table-container').nextSibling);
    }
    info.textContent = `Series: ${window.seriesCount} | First to ${Math.ceil(window.seriesCount / 2)} wins`;
}
function showGameOverModal(message) {
    document.getElementById('gameover-message').innerHTML = message;
    document.getElementById('gameover-modal').style.display = 'block';
}



function checkGameOver() {
    const boardArr = game.board();
    const whiteKingAlive = boardArr.includes('K');
    const blackKingAlive = boardArr.includes('k');
    const noLegalMoves = game.moves().length === 0;
    const inCheck = game.inCheck?.();

    if (!whiteKingAlive || !blackKingAlive) {
        const winner = whiteKingAlive ? 'white' : 'black';
        const loser = winner === 'white' ? 'black' : 'white';

        window.tournamentWins[winner]++;
        updateTournamentTable();

        let message;
        if (window.opponent === 'computer') {
            message = winner === 'white'
                ? `${game.players?.white || 'Player'} wins!`
                : `Computer wins!`;
        } else {
            message = `${game.players?.[winner] || winner} wins!`;
        }

        showGameOverModal(message);
        window.gameOver = true;
        checkSeriesEnd();
        return;
    }

    if (noLegalMoves) {
        if (inCheck) {
            const winner = game.turn() === 'w' ? 'black' : 'white';

            window.tournamentWins[winner]++;
            updateTournamentTable();

            let message;
            if (window.opponent === 'computer') {
                message = winner === 'white'
                    ? `${game.players?.white || 'Player'} wins by checkmate!`
                    : `Computer wins by checkmate!`;
            } else {
                message = `Checkmate! ${game.players?.[winner] || winner} wins!`;
            }

            showGameOverModal(message);
        } else {
            showGameOverModal('Stalemate! Draw.');
        }
        window.gameOver = true;
    }
}


function showGameOverModal(message) {
    document.getElementById('gameover-message').innerHTML = message;
    document.getElementById('gameover-modal').style.display = 'block';
}

function checkSeriesEnd() {
    const required = Math.ceil(window.seriesCount / 2);
    const winner = window.tournamentWins.white >= required ? 'white' : (window.tournamentWins.black >= required ? 'black' : null);
    if (winner) {
        setTimeout(() => {
            alert(`${game.players?.[winner] || winner} wins the series!`);
        }, 200);
    }
}

function hideGameOverModal() {
    document.getElementById('gameover-modal').style.display = 'none';
}

document.getElementById('restartBtn').onclick = () => {
    game.load();
    window.selected = null;
    window.gameOver = false;
    hideGameOverModal();
    updatePlayerInfo();
    updateStatus();
    renderBoard();
    updateTournamentTable();
};

document.getElementById('modal-restart').onclick = document.getElementById('restartBtn').onclick;
document.getElementById('modal-quit').onclick = () => {
    hideGameOverModal();
    document.getElementById('game-area').style.display = 'none';
    document.getElementById('setup-form').style.display = '';
};

document.getElementById('player-setup').onsubmit = function (e) {
    e.preventDefault();
    const white = document.getElementById('white-player').value.trim() || 'Player 1';
    const black = document.getElementById('black-player').value.trim() || 'Player 2';
    const whiteClass = document.getElementById('white-class').value;
    const blackClass = document.getElementById('black-class').value;
    const series = parseInt(document.getElementById('series-count').value, 10) || 1;
    const mode = document.getElementById('mode').value;
    const level = document.getElementById('difficulty').value;

    game.players = { white, black, whiteClass, blackClass };
    game.load();
    window.seriesCount = series;
    window.tournamentWins = { white: 0, black: 0 };
    window.selected = null;
    window.gameOver = false;
    window.opponent = mode === 'pvc' ? 'computer' : 'human';
    window.computerLevel = level || 'easy';

    hideGameOverModal();
    document.getElementById('setup-form').style.display = 'none';
    document.getElementById('game-area').style.display = '';
    document.getElementById('theme-selection').style.display = 'block';

    updatePlayerInfo();
    updateStatus();
    renderBoard();

    if (window.opponent === 'computer' && game.turn() === 'b') {
        computerMove();
    }

    updateTournamentTable();
};

// Initialize
updateTournamentTable();

// // THEME SELECTION LOGIC
// document.querySelectorAll('.theme-option').forEach(option => {
//     option.addEventListener('click', () => {
//         const theme = option.dataset.theme;

//         const board = document.getElementById('chessboard');

//         // Remove previous theme classes
//         board.classList.remove(
//             'theme-default', 'theme-wood', 'theme-blue', 'theme-green', 'theme-gray', 'theme-dark'
//         );

//         // Apply new theme class
//         board.classList.add(theme);

//         // Show active selection visually (optional)
//         document.querySelectorAll('.theme-option').forEach(opt => opt.classList.remove('selected-theme'));
//         option.classList.add('selected-theme');

//         renderBoard(); // Re-render to reflect new styles
//     });
// });

// Toggle the theme menu popup
const themeToggleBtn = document.getElementById('theme-toggle-btn');
const themeSelection = document.getElementById('theme-selection');

themeToggleBtn.addEventListener('click', () => {
    themeSelection.style.display = themeSelection.style.display === 'none' ? 'block' : 'none';
});

// Handle theme selection
document.querySelectorAll('.theme-option').forEach(option => {
    option.addEventListener('click', () => {
        const theme = option.dataset.theme;
        const board = document.getElementById('chessboard');

        // Remove old theme
        board.classList.remove(
            'theme-default', 'theme-wood', 'theme-blue',
            'theme-green', 'theme-gray', 'theme-dark'
        );

        // Apply selected theme
        board.classList.add(theme);

        // Optionally highlight the selected option
        document.querySelectorAll('.theme-option').forEach(opt => opt.classList.remove('selected-theme'));
        option.classList.add('selected-theme');

        // Hide the popup
        themeSelection.style.display = 'none';

        renderBoard();
    });
});


