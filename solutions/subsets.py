def subsets(nums):
    out = []
    path = []  # the subset being built

    def build(start):
        out.append(path[:])  # every partial choice is itself a subset
        for i in range(start, len(nums)):
            path.append(nums[i])  # choose
            build(i + 1)  # explore: only numbers after this one, so no subset repeats
            path.pop()  # undo

    build(0)
    return out
