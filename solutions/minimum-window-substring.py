from collections import Counter


def min_window(s, t):
    if len(t) > len(s):
        return ""
    need = Counter(t)  # how many of each character the window must hold
    have = Counter()  # how many of each it holds right now
    satisfied = 0  # how many different characters have enough copies
    best_start, best_len = 0, len(s) + 1
    left = 0
    for right, ch in enumerate(s):
        have[ch] += 1
        if ch in need and have[ch] == need[ch]:
            satisfied += 1
        # The window covers t. Shrink it from the left for as long as it still does.
        while satisfied == len(need):
            if right - left + 1 < best_len:
                best_start, best_len = left, right - left + 1
            gone = s[left]
            have[gone] -= 1
            if gone in need and have[gone] < need[gone]:
                satisfied -= 1
            left += 1
    if best_len > len(s):
        return ""
    return s[best_start : best_start + best_len]
