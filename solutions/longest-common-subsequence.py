def lcs_length(a, b):
    rows, cols = len(a) + 1, len(b) + 1
    # table[i][j] = length of the longest sequence shared by the first i
    # characters of a and the first j characters of b
    table = [[0] * cols for _ in range(rows)]
    for i in range(1, rows):
        row, above = table[i], table[i - 1]
        ch = a[i - 1]
        for j in range(1, cols):
            if ch == b[j - 1]:
                row[j] = above[j - 1] + 1  # both end in the same letter: use it
            else:
                row[j] = max(above[j], row[j - 1])  # drop the last letter of a, or of b
    return table[len(a)][len(b)]
