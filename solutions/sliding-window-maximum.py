from collections import deque


def sliding_max(nums, k):
    # Positions that can still become a maximum. Their values run from
    # largest at the front to smallest at the back.
    candidates = deque()
    result = []
    for i, value in enumerate(nums):
        # Anything at the back that is no bigger than the newcomer is older
        # and smaller, so it can never win again.
        while candidates and nums[candidates[-1]] <= value:
            candidates.pop()
        candidates.append(i)
        # The front has slid out of the window.
        if candidates[0] <= i - k:
            candidates.popleft()
        if i >= k - 1:
            result.append(nums[candidates[0]])
    return result
