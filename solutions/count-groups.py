def count_groups(n, links):
    leader = list(range(n))
    size = [1] * n

    def find(x):
        # Follow leaders up to the top, pointing each piece at its grandparent on
        # the way so the next search is shorter. A loop, not recursion: no depth limit.
        while leader[x] != x:
            leader[x] = leader[leader[x]]
            x = leader[x]
        return x

    groups = n
    for a, b in links:
        ra, rb = find(a), find(b)
        if ra == rb:
            continue
        # The smaller clump joins the bigger one, which keeps the trees shallow.
        if size[ra] < size[rb]:
            ra, rb = rb, ra
        leader[rb] = ra
        size[ra] += size[rb]
        groups -= 1
    return groups
