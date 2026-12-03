def permutations(nums):
    out = []
    path = []  # the ordering being built
    used = [False] * len(nums)

    def build():
        if len(path) == len(nums):
            out.append(path[:])  # every number placed: one complete ordering
            return
        for i, x in enumerate(nums):
            if used[i]:
                continue
            used[i] = True  # choose
            path.append(x)
            build()  # explore
            path.pop()  # undo
            used[i] = False

    build()
    return out
