import heapq


def delay_time(n, links, start):
    out = [[] for _ in range(n + 1)]
    for frm, to, minutes in links:
        out[frm].append((to, minutes))
    wet_at = [None] * (n + 1)
    heap = [(0, start)]
    reached = 0
    last = 0
    while heap:
        minute, field = heapq.heappop(heap)
        if wet_at[field] is not None:
            continue  # an older, slower arrival: this field is already settled
        wet_at[field] = minute
        reached += 1
        last = minute  # fields come off the heap in time order, so this only grows
        for to, minutes in out[field]:
            if wet_at[to] is None:
                heapq.heappush(heap, (minute + minutes, to))
    return last if reached == n else -1
