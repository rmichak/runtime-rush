def int_sqrt(n):
    lo, hi = 0, n
    best = 0
    while lo <= hi:
        mid = (lo + hi) // 2
        if mid * mid <= n:
            best = mid  # mid fits; a bigger one might too
            lo = mid + 1
        else:
            hi = mid - 1
    return best
