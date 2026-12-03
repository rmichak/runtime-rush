def word_exists(board, word):
    rows, cols = len(board), len(board[0])

    def trace(r, c, k):
        # Can word[k:] be traced starting at cell (r, c)?
        if not (0 <= r < rows and 0 <= c < cols) or board[r][c] != word[k]:
            return False
        if k == len(word) - 1:
            return True
        keep = board[r][c]
        board[r][c] = None  # mark the cell as used on this path
        found = (
            trace(r + 1, c, k + 1)
            or trace(r - 1, c, k + 1)
            or trace(r, c + 1, k + 1)
            or trace(r, c - 1, k + 1)
        )
        board[r][c] = keep  # undo, so other paths may use it
        return found

    return any(trace(r, c, 0) for r in range(rows) for c in range(cols))
