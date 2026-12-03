def two_sum(nums, target):
    seen = {}  # number -> the index where it was seen
    for i, n in enumerate(nums):
        need = target - n
        if need in seen:
            return [seen[need], i]
        seen[n] = i
    return []
