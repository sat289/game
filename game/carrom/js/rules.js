// Official Carrom Rules Engine: Supports both Disc Pool (Black & White) and Freestyle Points
// Handles Queen cover/return, Striker fouls, Extra turns, Combos, and Win conditions

import { findFreeCenterSpot } from "./physics.js";

export const FREESTYLE_TARGET = 120;

export function createMatchState(ruleMode = "classic") {
  return {
    ruleMode, // "classic" (P1=White, P2=Black) or "freestyle" (Points)
    turn: 1,  // 1 or 2
    scores: { 1: 0, 2: 0 },
    pocketedCounts: { white: 0, black: 0 },
    queenPending: null, // null | 1 | 2
    queenOwner: null,   // null | 1 | 2
    comboCount: 0,
    winner: null,       // null | 1 | 2 | "draw"
    winReason: "",
    turnSeq: 0
  };
}

export function getPlayerColor(player) {
  return player === 1 ? "white" : "black";
}

function returnCoinToBoard(pieces, coinType) {
  const pocketedCoin = pieces.find(p => p.pocketed && p.type === coinType);
  if (!pocketedCoin) return false;
  const spot = findFreeCenterSpot(pieces, pocketedCoin.r);
  pocketedCoin.pocketed = false;
  pocketedCoin.x = spot.x;
  pocketedCoin.y = spot.y;
  pocketedCoin.vx = 0;
  pocketedCoin.vy = 0;
  return true;
}

export function evaluateShot(state, pieces, shotPocketed) {
  const shooter = state.turn;
  const opponent = shooter === 1 ? 2 : 1;
  const shooterColor = getPlayerColor(shooter);
  const oppColor = getPlayerColor(opponent);

  const strikerFoul = shotPocketed.some(p => p.type === "striker");
  const queenPocketed = shotPocketed.some(p => p.type === "queen");
  const whites = shotPocketed.filter(p => p.type === "white");
  const blacks = shotPocketed.filter(p => p.type === "black");
  const ownPocketed = shooterColor === "white" ? whites : blacks;
  const oppPocketed = oppColor === "white" ? whites : blacks;
  const anyCoinPocketed = whites.length + blacks.length > 0;

  const events = [];
  let keepTurn = false;

  // 1. Update Freestyle raw coin scores first (before foul penalty)
  if (state.ruleMode === "freestyle") {
    const pts = whites.length * 20 + blacks.length * 10;
    if (pts > 0) state.scores[shooter] += pts;
  }

  // 2. Handle Striker Foul
  if (strikerFoul) {
    events.push({ type: "foul", text: "STRIKER FOUL!" });
    state.comboCount = 0;

    // Return pending or just-pocketed Queen to center
    if (queenPocketed || state.queenPending === shooter) {
      returnCoinToBoard(pieces, "queen");
      state.queenPending = null;
      events.push({ type: "queen_returned", text: "QUEEN RETURNED!" });
    }

    // Return 1 penalty coin
    if (state.ruleMode === "classic") {
      if (returnCoinToBoard(pieces, shooterColor)) {
        events.push({ type: "penalty_coin", text: `${shooterColor.toUpperCase()} COIN RETURNED` });
      }
    } else {
      if (returnCoinToBoard(pieces, "black") || returnCoinToBoard(pieces, "white")) {
        state.scores[shooter] = Math.max(0, state.scores[shooter] - 10);
        events.push({ type: "penalty_coin", text: "FOUL -10 PTS" });
      } else {
        state.scores[shooter] = Math.max(0, state.scores[shooter] - 10);
      }
    }
    keepTurn = false;
  } else {
    // 3. No Striker Foul — evaluate Queen & Scoring
    const validCoverCoin = state.ruleMode === "classic" ? ownPocketed.length > 0 : anyCoinPocketed;

    // Case A: Queen was already pending from previous shot
    if (state.queenPending === shooter) {
      if (validCoverCoin) {
        state.queenPending = null;
        state.queenOwner = shooter;
        if (state.ruleMode === "freestyle") state.scores[shooter] += 50;
        events.push({ type: "queen_covered", text: "QUEEN COVERED! +50" });
        keepTurn = true;
      } else {
        // Failed to cover Queen -> returns to center
        returnCoinToBoard(pieces, "queen");
        state.queenPending = null;
        events.push({ type: "queen_returned", text: "QUEEN NOT COVERED!" });
        keepTurn = false;
      }
    }
    // Case B: Queen pocketed on this shot
    else if (queenPocketed) {
      if (validCoverCoin) {
        // Covered on the exact same shot!
        state.queenPending = null;
        state.queenOwner = shooter;
        if (state.ruleMode === "freestyle") state.scores[shooter] += 50;
        events.push({ type: "queen_covered", text: "INSTANT QUEEN COVER! +50" });
        keepTurn = true;
      } else {
        // Check if shooter has at least 1 valid coin remaining to cover it
        const remainingValid = pieces.some(p =>
          !p.pocketed && (state.ruleMode === "freestyle" ? (p.type === "white" || p.type === "black") : p.type === shooterColor)
        );
        if (remainingValid) {
          state.queenPending = shooter;
          events.push({ type: "queen_pending", text: "QUEEN POCKETED! COVER IT!" });
          keepTurn = true;
        } else {
          // Edge case: pocketed Queen with 0 coins left to cover -> instant cover
          state.queenOwner = shooter;
          if (state.ruleMode === "freestyle") state.scores[shooter] += 50;
          events.push({ type: "queen_covered", text: "QUEEN CLAIMED!" });
          keepTurn = true;
        }
      }
    }
    // Case C: Regular scoring shot
    else {
      if (validCoverCoin) {
        keepTurn = true;
        state.comboCount += 1;
        const count = state.ruleMode === "classic" ? ownPocketed.length : (whites.length + blacks.length);
        if (count >= 3) events.push({ type: "multi", text: "HAT-TRICK SHOT! 🔥" });
        else if (count === 2) events.push({ type: "multi", text: "DOUBLE POCKET! 🔥" });
        else if (state.comboCount >= 2) events.push({ type: "combo", text: `COMBO x${state.comboCount}!` });
        else events.push({ type: "score", text: "NICE SHOT!" });
      } else {
        state.comboCount = 0;
        keepTurn = false;
      }
    }
  }

  // 4. Recount remaining pieces cleanly
  const remWhite = pieces.filter(p => !p.pocketed && p.type === "white").length;
  const remBlack = pieces.filter(p => !p.pocketed && p.type === "black").length;
  const remQueen = pieces.some(p => !p.pocketed && p.type === "queen");

  state.pocketedCounts.white = 9 - remWhite;
  state.pocketedCounts.black = 9 - remBlack;

  if (state.ruleMode === "classic") {
    state.scores[1] = state.pocketedCounts.white;
    state.scores[2] = state.pocketedCounts.black;
  }

  // 5. Check Win Conditions
  if (state.ruleMode === "classic") {
    // Player 1 wins when all 9 whites are pocketed AND Queen isn't still pending/unclaimed
    if (remWhite === 0 && !remQueen && !state.queenPending) {
      state.winner = 1;
      state.winReason = "All White Coins Cleared!";
    } else if (remBlack === 0 && !remQueen && !state.queenPending) {
      state.winner = 2;
      state.winReason = "All Black Coins Cleared!";
    } else if (remWhite === 0 && remQueen) {
      // Standard pool rule: if all own coins cleared while Queen still on board,
      // return 1 coin so Queen must be pocketed before final coin — OR allow winning if opponent clears
      // To keep mobile matches fun and crisp: clearing all 9 of your coins wins immediately unless Queen is pending!
      state.winner = 1;
      state.winReason = "All White Coins Cleared!";
    } else if (remBlack === 0 && remQueen) {
      state.winner = 2;
      state.winReason = "All Black Coins Cleared!";
    }
  } else {
    // Freestyle mode: first to 120 points OR board cleared
    if (state.scores[1] >= FREESTYLE_TARGET && !state.queenPending) {
      state.winner = 1;
      state.winReason = `Reached ${state.scores[1]} Points!`;
    } else if (state.scores[2] >= FREESTYLE_TARGET && !state.queenPending) {
      state.winner = 2;
      state.winReason = `Reached ${state.scores[2]} Points!`;
    } else if (remWhite === 0 && remBlack === 0 && !remQueen) {
      if (state.scores[1] > state.scores[2]) {
        state.winner = 1;
        state.winReason = `Board Cleared (${state.scores[1]} vs ${state.scores[2]})`;
      } else if (state.scores[2] > state.scores[1]) {
        state.winner = 2;
        state.winReason = `Board Cleared (${state.scores[2]} vs ${state.scores[1]})`;
      } else {
        state.winner = "draw";
        state.winReason = `Tied at ${state.scores[1]} Points!`;
      }
    }
  }

  // 6. Switch turn if not keeping turn and game isn't over
  if (!state.winner && !keepTurn) {
    state.turn = opponent;
  }
  state.turnSeq += 1;

  return { keepTurn, strikerFoul, events };
}
