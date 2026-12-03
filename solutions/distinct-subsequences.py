def count_ways(source, target):
    rows, cols = len(target) + 1, len(source) + 1
    # ways[i][j] = number of ways to make the first i characters of target
    # out of the first j characters of source
    ways = [[0] * cols for _ in range(rows)]
    for j in range(cols):
        ways[0][j] = 1  # the empty target: delete everything, one way
    for i in range(1, rows):
        row, above = ways[i], ways[i - 1]
        ch = target[i - 1]
        for j in range(1, cols):
            row[j] = row[j - 1]  # delete the newest source letter
            if source[j - 1] == ch:
                row[j] += above[j - 1]  # or keep it as the newest target letter
    return ways[len(target)][len(source)]
