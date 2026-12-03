def rotate(matrix):
    # A quarter turn clockwise is a flip across the main diagonal
    # followed by reversing each row. Both happen inside the same grid.
    n = len(matrix)
    for i in range(n):
        for j in range(i + 1, n):
            matrix[i][j], matrix[j][i] = matrix[j][i], matrix[i][j]
    for row in matrix:
        row.reverse()
    return matrix
