/**
 * ChessMaster AI — Moteur d'échecs JavaScript
 * Implémente : Minimax + Alpha-Beta Pruning + Quiescence Search
 * Tables de pièces (piece-square tables) + Évaluation positionnelle avancée
 */

// ============================================================
// REPRÉSENTATION DU JEU
// ============================================================

const PIECES = {
  EMPTY: 0,
  WP: 1, WN: 2, WB: 3, WR: 4, WQ: 5, WK: 6,
  BP: 7, BN: 8, BB: 9, BR: 10, BQ: 11, BK: 12
};

const PIECE_NAMES = ['', 'P', 'N', 'B', 'R', 'Q', 'K', 'p', 'n', 'b', 'r', 'q', 'k'];

const PIECE_VALUES = {
  [PIECES.WP]: 100, [PIECES.WN]: 320, [PIECES.WB]: 330,
  [PIECES.WR]: 500, [PIECES.WQ]: 900, [PIECES.WK]: 20000,
  [PIECES.BP]: -100, [PIECES.BN]: -320, [PIECES.BB]: -330,
  [PIECES.BR]: -500, [PIECES.BQ]: -900, [PIECES.BK]: -20000
};

// ============================================================
// TABLES DE POSITIONS (Piece-Square Tables)
// ============================================================

const PST = {
  // Pions blancs — encourager l'avance et le centre
  WP: [
     0,  0,  0,  0,  0,  0,  0,  0,
    50, 50, 50, 50, 50, 50, 50, 50,
    10, 10, 20, 30, 30, 20, 10, 10,
     5,  5, 10, 25, 25, 10,  5,  5,
     0,  0,  0, 20, 20,  0,  0,  0,
     5, -5,-10,  0,  0,-10, -5,  5,
     5, 10, 10,-20,-20, 10, 10,  5,
     0,  0,  0,  0,  0,  0,  0,  0
  ],
  // Cavaliers — centre et mobilité
  WN: [
    -50,-40,-30,-30,-30,-30,-40,-50,
    -40,-20,  0,  0,  0,  0,-20,-40,
    -30,  0, 10, 15, 15, 10,  0,-30,
    -30,  5, 15, 20, 20, 15,  5,-30,
    -30,  0, 15, 20, 20, 15,  0,-30,
    -30,  5, 10, 15, 15, 10,  5,-30,
    -40,-20,  0,  5,  5,  0,-20,-40,
    -50,-40,-30,-30,-30,-30,-40,-50
  ],
  // Fous — diagonales longues
  WB: [
    -20,-10,-10,-10,-10,-10,-10,-20,
    -10,  0,  0,  0,  0,  0,  0,-10,
    -10,  0,  5, 10, 10,  5,  0,-10,
    -10,  5,  5, 10, 10,  5,  5,-10,
    -10,  0, 10, 10, 10, 10,  0,-10,
    -10, 10, 10, 10, 10, 10, 10,-10,
    -10,  5,  0,  0,  0,  0,  5,-10,
    -20,-10,-10,-10,-10,-10,-10,-20
  ],
  // Tours — colonnes ouvertes, 7e rangée
  WR: [
     0,  0,  0,  0,  0,  0,  0,  0,
     5, 10, 10, 10, 10, 10, 10,  5,
    -5,  0,  0,  0,  0,  0,  0, -5,
    -5,  0,  0,  0,  0,  0,  0, -5,
    -5,  0,  0,  0,  0,  0,  0, -5,
    -5,  0,  0,  0,  0,  0,  0, -5,
    -5,  0,  0,  0,  0,  0,  0, -5,
     0,  0,  0,  5,  5,  0,  0,  0
  ],
  // Dame — flexibilité, éviter les sorties trop tôt
  WQ: [
    -20,-10,-10, -5, -5,-10,-10,-20,
    -10,  0,  0,  0,  0,  0,  0,-10,
    -10,  0,  5,  5,  5,  5,  0,-10,
     -5,  0,  5,  5,  5,  5,  0, -5,
      0,  0,  5,  5,  5,  5,  0, -5,
    -10,  5,  5,  5,  5,  5,  0,-10,
    -10,  0,  5,  0,  0,  0,  0,-10,
    -20,-10,-10, -5, -5,-10,-10,-20
  ],
  // Roi — milieu de partie : se cacher, fin de partie : s'activer
  WK_MID: [
    -30,-40,-40,-50,-50,-40,-40,-30,
    -30,-40,-40,-50,-50,-40,-40,-30,
    -30,-40,-40,-50,-50,-40,-40,-30,
    -30,-40,-40,-50,-50,-40,-40,-30,
    -20,-30,-30,-40,-40,-30,-30,-20,
    -10,-20,-20,-20,-20,-20,-20,-10,
     20, 20,  0,  0,  0,  0, 20, 20,
     20, 30, 10,  0,  0, 10, 30, 20
  ],
  WK_END: [
    -50,-40,-30,-20,-20,-30,-40,-50,
    -30,-20,-10,  0,  0,-10,-20,-30,
    -30,-10, 20, 30, 30, 20,-10,-30,
    -30,-10, 30, 40, 40, 30,-10,-30,
    -30,-10, 30, 40, 40, 30,-10,-30,
    -30,-10, 20, 30, 30, 20,-10,-30,
    -30,-30,  0,  0,  0,  0,-30,-30,
    -50,-30,-30,-30,-30,-30,-30,-50
  ]
};

// ============================================================
// MOTEUR D'ANALYSE CHESS
// ============================================================

class ChessEngine {
  constructor() {
    this.board = null;
    this.moveHistory = [];
    this.nodes = 0;
  }

  // Parse FEN string
  parseFEN(fen) {
    const parts = fen.split(' ');
    const rows = parts[0].split('/');
    const board = [];
    const fenMap = {
      'P': PIECES.WP, 'N': PIECES.WN, 'B': PIECES.WB,
      'R': PIECES.WR, 'Q': PIECES.WQ, 'K': PIECES.WK,
      'p': PIECES.BP, 'n': PIECES.BN, 'b': PIECES.BB,
      'r': PIECES.BR, 'q': PIECES.BQ, 'k': PIECES.BK
    };

    for (let r = 0; r < 8; r++) {
      const row = [];
      for (const ch of rows[r]) {
        if (ch >= '1' && ch <= '8') {
          for (let i = 0; i < parseInt(ch); i++) row.push(PIECES.EMPTY);
        } else {
          row.push(fenMap[ch] || PIECES.EMPTY);
        }
      }
      board.push(row);
    }

    return {
      board,
      turn: parts[1] === 'w' ? 'white' : 'black',
      castling: parts[2] || '-',
      enPassant: parts[3] || '-',
      halfMove: parseInt(parts[4] || '0'),
      fullMove: parseInt(parts[5] || '1')
    };
  }

  // Convertir position en notation algébrique
  toAlgebraic(row, col) {
    return String.fromCharCode(97 + col) + (8 - row);
  }

  fromAlgebraic(sq) {
    return { row: 8 - parseInt(sq[1]), col: sq.charCodeAt(0) - 97 };
  }

  // Générer tous les mouvements légaux
  generateMoves(state, color) {
    const moves = [];
    const isWhite = color === 'white';

    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const piece = state.board[r][c];
        if (piece === PIECES.EMPTY) continue;
        const pieceIsWhite = piece <= PIECES.WK;
        if (pieceIsWhite !== isWhite) continue;

        const pieceMoves = this.getPieceMoves(state, r, c, piece, isWhite);
        moves.push(...pieceMoves);
      }
    }

    // Filtrer les mouvements qui laissent le roi en échec
    return moves.filter(move => !this.leavesKingInCheck(state, move, color));
  }

  getPieceMoves(state, r, c, piece, isWhite) {
    const moves = [];
    const b = state.board;

    const addMove = (fr, fc, tr, tc, promo = null) => {
      if (tr < 0 || tr > 7 || tc < 0 || tc > 7) return false;
      const target = b[tr][tc];
      if (target !== PIECES.EMPTY) {
        const targetIsWhite = target <= PIECES.WK;
        if (targetIsWhite === isWhite) return false;
      }
      moves.push({ from: [fr, fc], to: [tr, tc], promo });
      return target !== PIECES.EMPTY;
    };

    const addSliding = (dr, dc) => {
      let nr = r + dr, nc = c + dc;
      while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
        const captured = addMove(r, c, nr, nc);
        if (captured || b[nr][nc] !== PIECES.EMPTY) break;
        nr += dr; nc += dc;
      }
    };

    switch (piece) {
      case PIECES.WP: {
        // Avance d'une case
        if (r > 0 && b[r-1][c] === PIECES.EMPTY) {
          if (r-1 === 0) {
            [PIECES.WQ, PIECES.WR, PIECES.WB, PIECES.WN].forEach(p => 
              moves.push({ from: [r,c], to: [r-1,c], promo: p }));
          } else {
            moves.push({ from: [r,c], to: [r-1,c], promo: null });
          }
        }
        // Avance de deux cases
        if (r === 6 && b[5][c] === PIECES.EMPTY && b[4][c] === PIECES.EMPTY)
          moves.push({ from: [r,c], to: [4,c], promo: null });
        // Captures
        for (const dc of [-1, 1]) {
          if (c+dc >= 0 && c+dc < 8) {
            if (r > 0 && b[r-1][c+dc] !== PIECES.EMPTY && b[r-1][c+dc] > PIECES.WK) {
              if (r-1 === 0) {
                [PIECES.WQ, PIECES.WR, PIECES.WB, PIECES.WN].forEach(p =>
                  moves.push({ from: [r,c], to: [r-1,c+dc], promo: p }));
              } else {
                moves.push({ from: [r,c], to: [r-1,c+dc], promo: null });
              }
            }
            // En passant
            if (state.enPassant !== '-') {
              const ep = this.fromAlgebraic(state.enPassant);
              if (r-1 === ep.row && c+dc === ep.col)
                moves.push({ from: [r,c], to: [r-1,c+dc], promo: null, enPassant: true });
            }
          }
        }
        break;
      }
      case PIECES.BP: {
        if (r < 7 && b[r+1][c] === PIECES.EMPTY) {
          if (r+1 === 7) {
            [PIECES.BQ, PIECES.BR, PIECES.BB, PIECES.BN].forEach(p =>
              moves.push({ from: [r,c], to: [r+1,c], promo: p }));
          } else {
            moves.push({ from: [r,c], to: [r+1,c], promo: null });
          }
        }
        if (r === 1 && b[2][c] === PIECES.EMPTY && b[3][c] === PIECES.EMPTY)
          moves.push({ from: [r,c], to: [3,c], promo: null });
        for (const dc of [-1, 1]) {
          if (c+dc >= 0 && c+dc < 8) {
            if (r < 7 && b[r+1][c+dc] !== PIECES.EMPTY && b[r+1][c+dc] <= PIECES.WK && b[r+1][c+dc] > PIECES.EMPTY) {
              if (r+1 === 7) {
                [PIECES.BQ, PIECES.BR, PIECES.BB, PIECES.BN].forEach(p =>
                  moves.push({ from: [r,c], to: [r+1,c+dc], promo: p }));
              } else {
                moves.push({ from: [r,c], to: [r+1,c+dc], promo: null });
              }
            }
            if (state.enPassant !== '-') {
              const ep = this.fromAlgebraic(state.enPassant);
              if (r+1 === ep.row && c+dc === ep.col)
                moves.push({ from: [r,c], to: [r+1,c+dc], promo: null, enPassant: true });
            }
          }
        }
        break;
      }
      case PIECES.WN: case PIECES.BN: {
        const knightMoves = [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]];
        knightMoves.forEach(([dr,dc]) => addMove(r, c, r+dr, c+dc));
        break;
      }
      case PIECES.WB: case PIECES.BB: {
        [[-1,-1],[-1,1],[1,-1],[1,1]].forEach(([dr,dc]) => addSliding(dr,dc));
        break;
      }
      case PIECES.WR: case PIECES.BR: {
        [[-1,0],[1,0],[0,-1],[0,1]].forEach(([dr,dc]) => addSliding(dr,dc));
        break;
      }
      case PIECES.WQ: case PIECES.BQ: {
        [[-1,-1],[-1,1],[1,-1],[1,1],[-1,0],[1,0],[0,-1],[0,1]].forEach(([dr,dc]) => addSliding(dr,dc));
        break;
      }
      case PIECES.WK: case PIECES.BK: {
        [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]].forEach(([dr,dc]) => addMove(r, c, r+dr, c+dc));
        // Roques
        this.addCastlingMoves(state, r, c, isWhite, moves);
        break;
      }
    }
    return moves;
  }

  addCastlingMoves(state, r, c, isWhite, moves) {
    const castling = state.castling;
    if (isWhite && r === 7 && c === 4) {
      if (castling.includes('K') && state.board[7][5] === 0 && state.board[7][6] === 0)
        moves.push({ from: [7,4], to: [7,6], castle: 'K' });
      if (castling.includes('Q') && state.board[7][3] === 0 && state.board[7][2] === 0 && state.board[7][1] === 0)
        moves.push({ from: [7,4], to: [7,2], castle: 'Q' });
    }
    if (!isWhite && r === 0 && c === 4) {
      if (castling.includes('k') && state.board[0][5] === 0 && state.board[0][6] === 0)
        moves.push({ from: [0,4], to: [0,6], castle: 'k' });
      if (castling.includes('q') && state.board[0][3] === 0 && state.board[0][2] === 0 && state.board[0][1] === 0)
        moves.push({ from: [0,4], to: [0,2], castle: 'q' });
    }
  }

  applyMove(state, move) {
    const newBoard = state.board.map(row => [...row]);
    const [fr, fc] = move.from;
    const [tr, tc] = move.to;
    const piece = newBoard[fr][fc];
    const isWhite = piece <= PIECES.WK;

    // En passant capture
    if (move.enPassant) {
      const epRow = isWhite ? tr + 1 : tr - 1;
      newBoard[epRow][tc] = PIECES.EMPTY;
    }

    // Roques
    if (move.castle) {
      if (move.castle === 'K') { newBoard[7][5] = PIECES.WR; newBoard[7][7] = PIECES.EMPTY; }
      if (move.castle === 'Q') { newBoard[7][3] = PIECES.WR; newBoard[7][0] = PIECES.EMPTY; }
      if (move.castle === 'k') { newBoard[0][5] = PIECES.BR; newBoard[0][7] = PIECES.EMPTY; }
      if (move.castle === 'q') { newBoard[0][3] = PIECES.BR; newBoard[0][0] = PIECES.EMPTY; }
    }

    // Promotion
    if (move.promo) {
      newBoard[tr][tc] = move.promo;
    } else {
      newBoard[tr][tc] = piece;
    }
    newBoard[fr][fc] = PIECES.EMPTY;

    // Mettre à jour en passant
    let enPassant = '-';
    if ((piece === PIECES.WP && fr === 6 && tr === 4) || (piece === PIECES.BP && fr === 1 && tr === 3)) {
      enPassant = this.toAlgebraic(fr === 6 ? 5 : 2, fc);
    }

    // Mettre à jour le roque
    let castling = state.castling;
    if (piece === PIECES.WK) castling = castling.replace('K','').replace('Q','');
    if (piece === PIECES.BK) castling = castling.replace('k','').replace('q','');
    if (fr === 7 && fc === 7) castling = castling.replace('K','');
    if (fr === 7 && fc === 0) castling = castling.replace('Q','');
    if (fr === 0 && fc === 7) castling = castling.replace('k','');
    if (fr === 0 && fc === 0) castling = castling.replace('q','');
    if (!castling) castling = '-';

    return {
      board: newBoard,
      turn: state.turn === 'white' ? 'black' : 'white',
      castling,
      enPassant,
      halfMove: state.halfMove + 1,
      fullMove: state.fullMove + (state.turn === 'black' ? 1 : 0)
    };
  }

  isSquareAttacked(board, row, col, byWhite) {
    // Attaques de pions
    const pd = byWhite ? 1 : -1;
    for (const dc of [-1, 1]) {
      const nr = row + pd, nc = col + dc;
      if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
        const p = board[nr][nc];
        if (byWhite && p === PIECES.WP) return true;
        if (!byWhite && p === PIECES.BP) return true;
      }
    }

    // Cavaliers
    for (const [dr,dc] of [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]]) {
      const nr = row+dr, nc = col+dc;
      if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
        const p = board[nr][nc];
        if (byWhite && p === PIECES.WN) return true;
        if (!byWhite && p === PIECES.BN) return true;
      }
    }

    // Diagonales (fou/dame)
    for (const [dr,dc] of [[-1,-1],[-1,1],[1,-1],[1,1]]) {
      let nr = row+dr, nc = col+dc;
      while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
        const p = board[nr][nc];
        if (p !== PIECES.EMPTY) {
          if (byWhite && (p === PIECES.WB || p === PIECES.WQ)) return true;
          if (!byWhite && (p === PIECES.BB || p === PIECES.BQ)) return true;
          break;
        }
        nr += dr; nc += dc;
      }
    }

    // Lignes (tour/dame)
    for (const [dr,dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
      let nr = row+dr, nc = col+dc;
      while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
        const p = board[nr][nc];
        if (p !== PIECES.EMPTY) {
          if (byWhite && (p === PIECES.WR || p === PIECES.WQ)) return true;
          if (!byWhite && (p === PIECES.BR || p === PIECES.BQ)) return true;
          break;
        }
        nr += dr; nc += dc;
      }
    }

    // Roi
    for (const [dr,dc] of [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]]) {
      const nr = row+dr, nc = col+dc;
      if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
        const p = board[nr][nc];
        if (byWhite && p === PIECES.WK) return true;
        if (!byWhite && p === PIECES.BK) return true;
      }
    }

    return false;
  }

  findKing(board, isWhite) {
    const king = isWhite ? PIECES.WK : PIECES.BK;
    for (let r = 0; r < 8; r++)
      for (let c = 0; c < 8; c++)
        if (board[r][c] === king) return [r, c];
    return null;
  }

  leavesKingInCheck(state, move, color) {
    const newState = this.applyMove(state, move);
    const isWhite = color === 'white';
    const kingPos = this.findKing(newState.board, isWhite);
    if (!kingPos) return true;
    return this.isSquareAttacked(newState.board, kingPos[0], kingPos[1], !isWhite);
  }

  isInCheck(state, color) {
    const isWhite = color === 'white';
    const kingPos = this.findKing(state.board, isWhite);
    if (!kingPos) return false;
    return this.isSquareAttacked(state.board, kingPos[0], kingPos[1], !isWhite);
  }

  // ============================================================
  // ÉVALUATION STATIQUE
  // ============================================================

  isEndgame(board) {
    let queens = 0, minors = 0;
    for (let r = 0; r < 8; r++)
      for (let c = 0; c < 8; c++) {
        const p = board[r][c];
        if (p === PIECES.WQ || p === PIECES.BQ) queens++;
        if ([PIECES.WN,PIECES.WB,PIECES.BN,PIECES.BB].includes(p)) minors++;
      }
    return queens === 0 || (queens === 2 && minors <= 1);
  }

  getPSTValue(piece, row, col, endgame) {
    const isWhite = piece <= PIECES.WK;
    const r = isWhite ? row : 7 - row;
    const c = col;
    const idx = r * 8 + c;

    switch (piece) {
      case PIECES.WP: return PST.WP[idx];
      case PIECES.BP: return -PST.WP[(7-r)*8+c];
      case PIECES.WN: case PIECES.BN:
        return (isWhite ? 1 : -1) * PST.WN[idx];
      case PIECES.WB: case PIECES.BB:
        return (isWhite ? 1 : -1) * PST.WB[idx];
      case PIECES.WR: case PIECES.BR:
        return (isWhite ? 1 : -1) * PST.WR[idx];
      case PIECES.WQ: case PIECES.BQ:
        return (isWhite ? 1 : -1) * PST.WQ[idx];
      case PIECES.WK:
        return endgame ? PST.WK_END[idx] : PST.WK_MID[idx];
      case PIECES.BK:
        return endgame ? -PST.WK_END[(7-r)*8+c] : -PST.WK_MID[(7-r)*8+c];
      default: return 0;
    }
  }

  evaluate(state) {
    const endgame = this.isEndgame(state.board);
    let score = 0;

    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = state.board[r][c];
        if (p === PIECES.EMPTY) continue;
        score += (PIECE_VALUES[p] || 0);
        score += this.getPSTValue(p, r, c, endgame);
      }
    }

    // Bonus mobilité
    const whiteMoves = this.generateMoves(state, 'white').length;
    const blackMoves = this.generateMoves(state, 'black').length;
    score += (whiteMoves - blackMoves) * 5;

    // Pénalité pions doublés/isolés
    score += this.evaluatePawnStructure(state.board);

    return score;
  }

  evaluatePawnStructure(board) {
    let score = 0;
    const whitePawnCols = Array(8).fill(0);
    const blackPawnCols = Array(8).fill(0);

    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        if (board[r][c] === PIECES.WP) whitePawnCols[c]++;
        if (board[r][c] === PIECES.BP) blackPawnCols[c]++;
      }
    }

    for (let c = 0; c < 8; c++) {
      if (whitePawnCols[c] > 1) score -= 20 * (whitePawnCols[c] - 1);
      if (blackPawnCols[c] > 1) score += 20 * (blackPawnCols[c] - 1);
      const wIsolated = (c === 0 || whitePawnCols[c-1] === 0) && (c === 7 || whitePawnCols[c+1] === 0);
      const bIsolated = (c === 0 || blackPawnCols[c-1] === 0) && (c === 7 || blackPawnCols[c+1] === 0);
      if (whitePawnCols[c] > 0 && wIsolated) score -= 15;
      if (blackPawnCols[c] > 0 && bIsolated) score += 15;
    }

    return score;
  }

  // ============================================================
  // ALPHA-BETA MINIMAX + QUIESCENCE SEARCH
  // ============================================================

  orderMoves(state, moves) {
    return moves.sort((a, b) => {
      const scoreA = this.quickMoveScore(state, a);
      const scoreB = this.quickMoveScore(state, b);
      return scoreB - scoreA;
    });
  }

  quickMoveScore(state, move) {
    const [tr, tc] = move.to;
    const target = state.board[tr][tc];
    if (target !== PIECES.EMPTY) {
      const [fr, fc] = move.from;
      const attacker = state.board[fr][fc];
      return Math.abs(PIECE_VALUES[target] || 0) - Math.abs(PIECE_VALUES[attacker] || 0) / 10 + 10000;
    }
    if (move.promo) return 9000;
    if (move.castle) return 300;
    return 0;
  }

  quiescence(state, alpha, beta, isMaximizing) {
    this.nodes++;
    const standPat = this.evaluate(state);

    if (isMaximizing) {
      if (standPat >= beta) return beta;
      if (standPat > alpha) alpha = standPat;
    } else {
      if (standPat <= alpha) return alpha;
      if (standPat < beta) beta = standPat;
    }

    const color = state.turn;
    const moves = this.generateMoves(state, color).filter(m => {
      const [tr, tc] = m.to;
      return state.board[tr][tc] !== PIECES.EMPTY || m.promo;
    });

    for (const move of moves) {
      const newState = this.applyMove(state, move);
      const score = this.quiescence(newState, alpha, beta, !isMaximizing);
      if (isMaximizing) {
        if (score > alpha) alpha = score;
        if (alpha >= beta) return beta;
      } else {
        if (score < beta) beta = score;
        if (beta <= alpha) return alpha;
      }
    }

    return isMaximizing ? alpha : beta;
  }

  alphaBeta(state, depth, alpha, beta, isMaximizing) {
    this.nodes++;

    if (depth === 0) {
      return this.quiescence(state, alpha, beta, isMaximizing);
    }

    const color = state.turn;
    const moves = this.orderMoves(state, this.generateMoves(state, color));

    if (moves.length === 0) {
      if (this.isInCheck(state, color)) {
        return isMaximizing ? -99999 + (10 - depth) : 99999 - (10 - depth);
      }
      return 0; // Pat
    }

    if (isMaximizing) {
      let maxScore = -Infinity;
      for (const move of moves) {
        const newState = this.applyMove(state, move);
        const score = this.alphaBeta(newState, depth - 1, alpha, beta, false);
        if (score > maxScore) maxScore = score;
        if (score > alpha) alpha = score;
        if (alpha >= beta) break;
      }
      return maxScore;
    } else {
      let minScore = Infinity;
      for (const move of moves) {
        const newState = this.applyMove(state, move);
        const score = this.alphaBeta(newState, depth - 1, alpha, beta, true);
        if (score < minScore) minScore = score;
        if (score < beta) beta = score;
        if (beta <= alpha) break;
      }
      return minScore;
    }
  }

  // Chercher le meilleur coup avec approfondissement itératif
  findBestMoves(fen, depth = 4, topN = 3) {
    const state = this.parseFEN(fen);
    const color = state.turn;
    const isMaximizing = color === 'white';
    const moves = this.orderMoves(state, this.generateMoves(state, color));

    if (moves.length === 0) return [];

    this.nodes = 0;
    const scored = [];

    for (const move of moves) {
      const newState = this.applyMove(state, move);
      const score = this.alphaBeta(newState, depth - 1, -Infinity, Infinity, !isMaximizing);
      scored.push({ move, score });
    }

    scored.sort((a, b) => isMaximizing ? b.score - a.score : a.score - b.score);

    return scored.slice(0, topN).map(({ move, score }) => ({
      from: this.toAlgebraic(move.from[0], move.from[1]),
      to: this.toAlgebraic(move.to[0], move.to[1]),
      notation: this.moveToSAN(state, move),
      score: isMaximizing ? score : -score,
      explanation: this.explainMove(state, move, score),
      move
    }));
  }

  moveToSAN(state, move) {
    const [fr, fc] = move.from;
    const [tr, tc] = move.to;
    const piece = state.board[fr][fc];
    const target = state.board[tr][tc];

    const files = 'abcdefgh';
    const toSq = files[tc] + (8 - tr);

    if (move.castle === 'K' || move.castle === 'k') return 'O-O';
    if (move.castle === 'Q' || move.castle === 'q') return 'O-O-O';

    if (piece === PIECES.WP || piece === PIECES.BP) {
      if (target !== PIECES.EMPTY || move.enPassant) {
        return files[fc] + 'x' + toSq + (move.promo ? '=' + PIECE_NAMES[move.promo].toUpperCase() : '');
      }
      return toSq + (move.promo ? '=' + PIECE_NAMES[move.promo].toUpperCase() : '');
    }

    const name = PIECE_NAMES[piece].toUpperCase();
    const capture = target !== PIECES.EMPTY ? 'x' : '';
    return name + capture + toSq;
  }

  explainMove(state, move, score) {
    const [fr, fc] = move.from;
    const [tr, tc] = move.to;
    const piece = state.board[fr][fc];
    const target = state.board[tr][tc];
    const explanations = [];

    if (move.castle) {
      return move.castle === 'K' || move.castle === 'k'
        ? '🏰 Petit roque — sécurise le roi et active la tour'
        : '🏰 Grand roque — sécurise le roi et centralise la tour';
    }

    if (target !== PIECES.EMPTY) {
      const capturedVal = Math.abs(PIECE_VALUES[target] || 0);
      const attackerVal = Math.abs(PIECE_VALUES[piece] || 0);
      if (capturedVal >= attackerVal) {
        explanations.push(`⚔️ Capture favorable (gain matériel: +${capturedVal - attackerVal > 0 ? capturedVal - attackerVal : 'pair'})`);
      } else {
        explanations.push(`⚔️ Capture (sacrifice tactique)`);
      }
    }

    if (move.promo) {
      explanations.push('👑 Promotion en Dame !');
    }

    if (score > 200) explanations.push('📈 Améliore fortement la position');
    else if (score > 50) explanations.push('✅ Bon coup positionnel');
    else if (score > -50) explanations.push('⚖️ Position équilibrée');
    else explanations.push('🔄 Meilleure option disponible');

    // Heuristiques de stratégie
    if ((piece === PIECES.WP || piece === PIECES.BP) && Math.abs(tr - fr) === 1 && target === PIECES.EMPTY) {
      if ((tr === 3 || tr === 4) && (tc === 3 || tc === 4)) {
        explanations.push('🎯 Contrôle du centre');
      }
    }

    if ((piece === PIECES.WN || piece === PIECES.BN)) {
      if (tr >= 2 && tr <= 5 && tc >= 2 && tc <= 5) {
        explanations.push('♞ Cavalier centralisé');
      }
    }

    return explanations.join(' · ') || '♟️ Meilleur coup calculé';
  }
}

// Export pour utilisation dans l'extension
if (typeof module !== 'undefined') {
  module.exports = ChessEngine;
} else {
  window.ChessEngine = ChessEngine;
}
