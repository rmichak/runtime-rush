def count_queens(n):
    cols = set()  # columns that already hold a queen
    falling = set()  # "\" diagonals in use: row - col is the same along one
    rising = set()  # "/" diagonals in use: row + col is the same along one

    def place(row):
        if row == n:
            return 1  # every row has a queen: one complete arrangement
        ways = 0
        for col in range(n):
            if col in cols or row - col in falling or row + col in rising:
                continue  # attacked by a queen above
            cols.add(col)
            falling.add(row - col)
            rising.add(row + col)
            ways += place(row + 1)
            cols.remove(col)
            falling.remove(row - col)
            rising.remove(row + col)
        return ways

    return place(0)
