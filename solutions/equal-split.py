def can_split(nums):
    total = sum(nums)
    if total % 2 == 1:
        return False  # an odd total cannot be cut into two equal whole numbers
    half = total // 2
    # reachable[s] is True when some group of the numbers read so far adds up to exactly s
    reachable = [True] + [False] * half
    for x in nums:
        # Go from high totals to low ones, so x is not added twice in one pass.
        for s in range(half, x - 1, -1):
            if reachable[s - x]:
                reachable[s] = True
        if reachable[half]:
            return True
    return reachable[half]
