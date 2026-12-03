def edit_distance(a, b):
    rows, cols = len(a) + 1, len(b) + 1
    # table[i][j] = fewest edits to turn the first i characters of a
    # into the first j characters of b
    table = [[0] * cols for _ in range(rows)]
    for i in range(rows):
        table[i][0] = i  # delete all i characters
    for j in range(cols):
        table[0][j] = j  # insert all j characters
    for i in range(1, rows):
        for j in range(1, cols):
            if a[i - 1] == b[j - 1]:
                table[i][j] = table[i - 1][j - 1]  # last characters match: no new edit
            else:
                table[i][j] = 1 + min(
                    table[i - 1][j - 1],  # replace
                    table[i - 1][j],  # delete from a
                    table[i][j - 1],  # insert into a
                )
    return table[len(a)][len(b)]
