from collections import deque


def can_finish(n, requirements):
    unlocks = [[] for _ in range(n)]  # unlocks[b]: the tasks that are waiting on b
    waiting = [0] * n  # waiting[a]: how many requirements a still has
    for a, b in requirements:
        unlocks[b].append(a)
        waiting[a] += 1
    ready = deque(task for task in range(n) if waiting[task] == 0)
    done = 0
    while ready:
        task = ready.popleft()
        done += 1
        for later in unlocks[task]:
            waiting[later] -= 1
            if waiting[later] == 0:
                ready.append(later)
    # Tasks caught in a loop never reach zero, so they are never done.
    return done == n
