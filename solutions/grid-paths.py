def count_paths(grid):
    rows, cols = len(grid), len(grid[0])
    # ways[r][c] = number of routes from the start that end on cell (r, c)
    ways = [[0] * cols for _ in range(rows)]
    for r in range(rows):
        for c in range(cols):
            if grid[r][c] == 1:
                continue  # blocked: no route can stand here, so it stays 0
            if r == 0 and c == 0:
                ways[r][c] = 1  # the start: one way to be here, which is to not move
                continue
            from_above = ways[r - 1][c] if r > 0 else 0
            from_left = ways[r][c - 1] if c > 0 else 0
            ways[r][c] = from_above + from_left
    return ways[rows - 1][cols - 1]
