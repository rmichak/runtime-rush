def max_subarray(nums):
    # ending_here: the best sum of a run that ends exactly at the current number.
    ending_here = nums[0]
    best = nums[0]
    for n in nums[1:]:
        # Either extend the run so far, or drop it and start fresh at n.
        ending_here = max(n, ending_here + n)
        best = max(best, ending_here)
    return best
