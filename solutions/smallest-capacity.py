def min_capacity(weights, days):
    def trips_needed(limit):
        trips, load = 1, 0
        for w in weights:
            if load + w > limit:
                trips += 1
                load = 0
            load += w
        return trips

    lo, hi = max(weights), sum(weights)
    while lo < hi:
        mid = (lo + hi) // 2
        if trips_needed(mid) <= days:
            hi = mid  # mid works, so the answer is mid or smaller
        else:
            lo = mid + 1
    return lo
