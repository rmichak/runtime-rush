def can_segment(s, words):
    word_set = set(words)
    longest = max((len(w) for w in word_set), default=0)
    # reachable[i] is True when the first i characters can be cut into words.
    reachable = [False] * (len(s) + 1)
    reachable[0] = True  # nothing at all needs no words
    for end in range(1, len(s) + 1):
        # A word ending here can start no further back than the longest word.
        for start in range(max(0, end - longest), end):
            if reachable[start] and s[start:end] in word_set:
                reachable[end] = True
                break
    return reachable[len(s)]
