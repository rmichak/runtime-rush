def longest_unique(s):
    last_seen = {}  # character -> the position it was last seen at
    start = 0  # left edge of the current window, which never holds a repeat
    best = 0
    for i, ch in enumerate(s):
        # Only a repeat that sits inside the window matters.
        # An older one is already behind start, and start must never move backwards.
        if ch in last_seen and last_seen[ch] >= start:
            start = last_seen[ch] + 1
        last_seen[ch] = i
        best = max(best, i - start + 1)
    return best
