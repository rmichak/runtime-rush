def find_median(a, b):
    if len(a) > len(b):
        a, b = b, a  # search the shorter list
    m, n = len(a), len(b)
    half = (m + n + 1) // 2  # size of the lower half; the bigger half when the total is odd
    inf = float("inf")
    lo, hi = 0, m
    while lo <= hi:
        i = (lo + hi) // 2  # how many of the lower half come from a
        j = half - i  # the rest come from b
        a_left = a[i - 1] if i > 0 else -inf
        a_right = a[i] if i < m else inf
        b_left = b[j - 1] if j > 0 else -inf
        b_right = b[j] if j < n else inf
        if a_left > b_right:
            hi = i - 1  # too many taken from a
        elif b_left > a_right:
            lo = i + 1  # too few taken from a
        else:
            low_max = max(a_left, b_left)
            if (m + n) % 2 == 1:
                return float(low_max)
            return (low_max + min(a_right, b_right)) / 2
    raise ValueError("the lists are not sorted")
