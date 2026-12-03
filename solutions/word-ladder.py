from collections import deque
from string import ascii_lowercase


def ladder_length(start, goal, words):
    allowed = set(words)
    if goal not in allowed:
        return 0
    seen = {start}
    queue = deque([(start, 1)])
    while queue:
        word, count = queue.popleft()
        if word == goal:
            return count
        # Build every word one letter away and ask the set about it, instead of
        # comparing this word with the whole list.
        for i in range(len(word)):
            head, tail = word[:i], word[i + 1 :]
            for letter in ascii_lowercase:
                nxt = head + letter + tail
                if nxt in allowed and nxt not in seen:
                    seen.add(nxt)
                    queue.append((nxt, count + 1))
    return 0
