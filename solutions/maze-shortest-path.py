from collections import deque


def shortest_path(maze):
    rows, cols = len(maze), len(maze[0])
    if maze[0][0] == 1 or maze[rows - 1][cols - 1] == 1:
        return -1
    # steps[r][c] is the fewest steps to reach (r, c), or -1 while it is unreached.
    steps = [[-1] * cols for _ in range(rows)]
    steps[0][0] = 0
    queue = deque([(0, 0)])
    while queue:
        r, c = queue.popleft()
        if r == rows - 1 and c == cols - 1:
            return steps[r][c]
        for nr, nc in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
            if 0 <= nr < rows and 0 <= nc < cols and maze[nr][nc] == 0 and steps[nr][nc] < 0:
                steps[nr][nc] = steps[r][c] + 1
                queue.append((nr, nc))
    return -1
