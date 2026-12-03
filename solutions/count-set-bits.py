def count_ones(n):
    # Each pass switches off the lowest 1 bit, so the loop runs once per 1.
    count = 0
    while n:
        n &= n - 1
        count += 1
    return count
