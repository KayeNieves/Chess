# ♟ Chess Game

# JavaScript Chess Game

A two-player chess game with a professional-style chess clock, built with HTML, CSS, and JavaScript. Players take turns on the same screen.

## Features

- Standard 8x8 board with all pieces in their starting positions
- Click a piece to see its legal moves
- Every piece moves by the chess rules, including captures
- Pawns promote to a queen when they reach the last row
- Check, checkmate, and stalemate detection
- Chess clock with Bullet, Blitz, Rapid, and Classical time controls
- Custom time control (minutes and increment)
- Win on time, resign, and draw by agreement

## Time Controls

Time controls follow the [Chess.com Time Controls guide](https://www.chess.com/terms/chess-time-controls). A time control written `X | Y` means X minutes per player plus Y seconds added after every move (increment).

| Category | Time per player | Presets |
|----------|-----------------|---------|
| Bullet | under 3 minutes | 30 sec, 1 \| 0, 2 \| 1 |
| Blitz | 3 to 10 minutes | 3 \| 0, 3 \| 2, 5 \| 0, 5 \| 5 |
| Rapid | over 10 minutes | 15 \| 10, 30 \| 0, 60 \| 0 |
| Classical | multiple stages or delay | FIDE World Championship, 40/2 SD/1, G/60 d5 |

- **Increment:** extra seconds are added to a player's clock after each move they make.
- **Delay (G/60 d5):** after the opponent moves, the clock waits 5 seconds before it starts counting down. Unused delay is not saved.
- **FIDE World Championship:** 120 minutes for the first 40 moves, 60 more minutes added after move 40, then 15 more minutes added after move 60, with a 30-second increment from move 61.
- **40/2, SD/1:** 120 minutes for the first 40 moves, then 60 more minutes added for the rest of the game.
- **Custom:** enter 0.5 to 180 minutes and 0 to 180 seconds of increment. The category is picked from the minutes.

## How the Clock Works

1. Pick a time control, then press **Start Game**. White's clock starts right away.
2. Only the clock of the player to move runs. It switches after every move.
3. The active player's bar is highlighted. Under 10 seconds the clock shows tenths of a second.
4. If a clock reaches zero, that player loses on time. It is a draw if the other player does not have enough pieces to checkmate.
5. The clock stops at checkmate, stalemate, resignation, or an agreed draw.

## Installation

1. Clone the repository:
   ```
   git clone https://github.com/your-username/javascript-chess-game.git
   ```
2. Open the folder:
   ```
   cd javascript-chess-game
   ```
3. Open `index.html` in your browser.

## Project Structure

```
javascript-chess-game/
├── index.html
├── style.css
├── script.js
└── README.md
```

## Planned Improvements

- Castling
- En passant
- Choose the promotion piece
- Draw by repetition and the fifty-move rule
- Move history and undo
- Show captured pieces
- Play against the computer