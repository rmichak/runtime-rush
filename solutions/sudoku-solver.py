def solve_sudoku(board):
    rows = [set() for _ in range(9)]  # digits already in each row
    cols = [set() for _ in range(9)]  # ... each column
    boxes = [set() for _ in range(9)]  # ... each 3 by 3 box, numbered 0 to 8
    empty = []
    for r in range(9):
        for c in range(9):
            d = board[r][c]
            if d:
                rows[r].add(d)
                cols[c].add(d)
                boxes[r // 3 * 3 + c // 3].add(d)
            else:
                empty.append((r, c))
    digits = set(range(1, 10))

    def fill():
        if not empty:
            return True
        # Work on the empty cell with the fewest options.
        best, best_opts = 0, None
        for k, (r, c) in enumerate(empty):
            opts = digits - rows[r] - cols[c] - boxes[r // 3 * 3 + c // 3]
            if best_opts is None or len(opts) < len(best_opts):
                best, best_opts = k, opts
                if len(opts) <= 1:
                    break  # cannot do better than one option (or none: a dead end)
        r, c = empty[best]
        b = r // 3 * 3 + c // 3
        empty[best] = empty[-1]
        empty.pop()
        for d in best_opts:
            board[r][c] = d  # choose
            rows[r].add(d)
            cols[c].add(d)
            boxes[b].add(d)
            if fill():  # explore
                return True
            rows[r].remove(d)  # undo
            cols[c].remove(d)
            boxes[b].remove(d)
        board[r][c] = 0
        empty.append((r, c))
        empty[best], empty[-1] = empty[-1], empty[best]
        return False

    fill()
    return board
