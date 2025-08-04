(function () {
  'use strict';

  var BLACK = 'b';
  var WHITE = 'w';

  var FILES = 'abcdefgh';
  var RANKS = '12345678';
  var DEFAULT_POSITION = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR';

  function rank(i) { return Math.floor(i / 8); }
  function file(i) { return i % 8; }
  function algebraic(i) { return FILES[file(i)] + RANKS[7 - rank(i)]; }
  function fromAlgebraic(sq) {
    var f = FILES.indexOf(sq.charAt(0));
    var r = RANKS.indexOf(sq.charAt(1));
    if (f === -1 || r === -1) return -1;
    return (7 - r) * 8 + f;
  }

  function color(piece) {
    if (piece === null) return null;
    return piece.toUpperCase() === piece ? WHITE : BLACK;
  }

  function Chess() {
    var board = [
      'r','n','b','q','k','b','n','r',
      'p','p','p','p','p','p','p','p',
      null,null,null,null,null,null,null,null,
      null,null,null,null,null,null,null,null,
      null,null,null,null,null,null,null,null,
      null,null,null,null,null,null,null,null,
      'P','P','P','P','P','P','P','P',
      'R','N','B','Q','K','B','N','R'
    ];
    var turn = WHITE;
    var history = [];
    var players = { white: 'White', black: 'Black' };

    function reset() {
      board = [
        'r','n','b','q','k','b','n','r',
        'p','p','p','p','p','p','p','p',
        null,null,null,null,null,null,null,null,
        null,null,null,null,null,null,null,null,
        null,null,null,null,null,null,null,null,
        null,null,null,null,null,null,null,null,
        'P','P','P','P','P','P','P','P',
        'R','N','B','Q','K','B','N','R'
      ];
      turn = WHITE;
      history = [];
    }

    function boardArr() { return board.slice(); }
    function turnColor() { return turn; }
    function getPieceMoves(i, piece, side, onlyCaptures) {
      let moves = [];
      const r = rank(i), f = file(i);
      if (piece.toLowerCase() === 'p') {
        let dir = piece === 'P' ? -1 : 1;
        let startRow = piece === 'P' ? 6 : 1;
        let fwd = i + dir * 8;
        if (!onlyCaptures && fwd >= 0 && fwd < 64 && !board[fwd]) {
          moves.push({from: i, to: fwd});
          if (r === startRow && !board[fwd + dir * 8]) {
            moves.push({from: i, to: fwd + dir * 8});
          }
        }
        for (let df of [-1, 1]) {
          let cap = f + df;
          let to = i + dir * 8 + df;
          if (cap >= 0 && cap < 8 && to >= 0 && to < 64 && board[to] && color(board[to]) !== side) {
            moves.push({from: i, to: to});
          }
        }
      } else if (piece.toLowerCase() === 'n') {
        for (let [dr, df] of [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]]) {
          let nr = r + dr, nf = f + df;
          let to = nr * 8 + nf;
          if (nr >= 0 && nr < 8 && nf >= 0 && nf < 8 && (!board[to] || color(board[to]) !== side)) {
            moves.push({from: i, to: to});
          }
        }
      } else if (piece.toLowerCase() === 'k') {
        for (let [dr, df] of [[-1,-1],[-1,1],[1,-1],[1,1],[-1,0],[1,0],[0,-1],[0,1]]) {
          let nr = r + dr, nf = f + df;
          let to = nr * 8 + nf;
          if (nr >= 0 && nr < 8 && nf >= 0 && nf < 8 && (!board[to] || color(board[to]) !== side)) {
            moves.push({from: i, to: to});
          }
        }
      } else {
        let dirs = [];
        if (piece.toLowerCase() === 'b') dirs = [[-1,-1],[-1,1],[1,-1],[1,1]];
        if (piece.toLowerCase() === 'r') dirs = [[-1,0],[1,0],[0,-1],[0,1]];
        if (piece.toLowerCase() === 'q') dirs = [[-1,-1],[-1,1],[1,-1],[1,1],[-1,0],[1,0],[0,-1],[0,1]];
        for (let [dr, df] of dirs) {
          let nr = r, nf = f;
          while (true) {
            nr += dr;
            nf += df;
            if (nr < 0 || nr > 7 || nf < 0 || nf > 7) break;
            let to = nr * 8 + nf;
            if (!board[to]) {
              if (!onlyCaptures) moves.push({from: i, to: to});
            } else {
              if (color(board[to]) !== side) moves.push({from: i, to: to});
              break;
            }
          }
        }
      }
      return moves;
    }

    function moves() {
      let ms = [];
      for (let i = 0; i < 64; i++) {
        const piece = board[i];
        if (!piece || color(piece) !== turn) continue;
        ms.push(...getPieceMoves(i, piece, turn, false));
      }
      return ms.filter(m => {
        const captured = board[m.to];
        const fromPiece = board[m.from];
        board[m.to] = fromPiece;
        board[m.from] = null;
        const check = inCheck();
        board[m.from] = fromPiece;
        board[m.to] = captured;
        return !check;
      });
    }

    function move(m) {
      const legal = moves().find(x => x.from === m.from && x.to === m.to);
      if (!legal) return false;
      board[m.to] = m.promotion
        ? (turn === 'w' ? m.promotion.toUpperCase() : m.promotion.toLowerCase())
        : board[m.from];
      board[m.from] = null;
      history.push(m);
      turn = turn === WHITE ? BLACK : WHITE;
      return true;
    }

    function undo() {
      const last = history.pop();
      if (!last) return;
      board[last.from] = board[last.to];
      board[last.to] = null;
      turn = turn === WHITE ? BLACK : WHITE;
    }

    function inCheck() {
      const king = board.findIndex(p => p === (turn === 'w' ? 'K' : 'k'));
      const opp = turn === 'w' ? 'b' : 'w';
      for (let i = 0; i < 64; i++) {
        if (!board[i] || color(board[i]) !== opp) continue;
        if (getPieceMoves(i, board[i], opp, true).some(m => m.to === king)) return true;
      }
      return false;
    }

    function isCheckmate() {
      // Must be in check and have no legal moves
      return inCheck() && moves().length === 0;
    }

    function isStalemate() {
      // Not in check but have no legal moves
      return !inCheck() && moves().length === 0;
    }

    function isGameOver() {
      return isCheckmate() || isStalemate();
    }

    function getGameResult() {
      if (isCheckmate()) {
        const winner = turn === WHITE ? 'Black' : 'White';
        return {
          gameOver: true,
          winner: winner,
          method: 'checkmate',
          message: `Checkmate! ${winner} wins!`
        };
      } else if (isStalemate()) {
        return {
          gameOver: true,
          winner: null,
          method: 'stalemate',
          message: "Stalemate! It's a draw!"
        };
      }
      return {
        gameOver: false,
        winner: null,
        method: null,
        message: null
      };
    }

    function evaluateBoard() {
      const pieceValues = {p: 100, n: 320, b: 330, r: 500, q: 900, k: 0};
      let score = 0;
      for (let i = 0; i < 64; i++) {
        const p = board[i];
        if (!p) continue;
        const val = pieceValues[p.toLowerCase()] || 0;
        score += (p === p.toUpperCase() ? val : -val);
      }
      return score;
    }

    function getComputerMove(difficulty = 'easy') {
      const legalMoves = moves();
      if (!legalMoves.length) return null;

      if (difficulty === 'easy') {
        return legalMoves[Math.floor(Math.random() * legalMoves.length)];
      }

      const searchDepth = difficulty === 'hard' ? 4 : 2;

      function minimax(depth, isMaximizing, alpha, beta) {
        if (depth === 0) return evaluateBoard();
        const ms = moves();
        if (!ms.length) return evaluateBoard();

        let best = isMaximizing ? -Infinity : Infinity;
        for (let m of ms) {
          const captured = board[m.to];
          const fromPiece = board[m.from];
          move(m);
          const score = minimax(depth - 1, !isMaximizing, alpha, beta);
          undo();
          board[m.from] = fromPiece;
          board[m.to] = captured;

          if (isMaximizing) {
            best = Math.max(best, score);
            alpha = Math.max(alpha, best);
          } else {
            best = Math.min(best, score);
            beta = Math.min(beta, best);
          }

          if (beta <= alpha) break;
        }
        return best;
      }

      let bestMove = null;
      let bestScore = -Infinity;
      for (let m of legalMoves) {
        const captured = board[m.to];
        const fromPiece = board[m.from];
        move(m);
        const score = minimax(searchDepth - 1, false, -Infinity, Infinity);
        undo();
        board[m.from] = fromPiece;
        board[m.to] = captured;
        if (score > bestScore) {
          bestScore = score;
          bestMove = m;
        }
      }

      return bestMove;
    }

    return {
      load: reset,
      board: boardArr,
      turn: turnColor,
      moves,
      move,
      undo,
      inCheck,
      isCheckmate,
      isStalemate,
      isGameOver,
      getGameResult,
      players,
      evaluateBoard,
      getComputerMove
    };
  }

  window.Chess = Chess;
})();
