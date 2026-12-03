def lis_length(nums):
    if not nums:
        return 0
    # best[i] is the length of the longest increasing subsequence that ends at nums[i]
    best = [1] * len(nums)
    for i in range(len(nums)):
        for j in range(i):
            if nums[j] < nums[i] and best[j] + 1 > best[i]:
                best[i] = best[j] + 1
    return max(best)
