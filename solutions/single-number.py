def single_number(nums):
    # Equal values cancel under XOR, and XOR with 0 changes nothing,
    # so only the value without a twin survives.
    result = 0
    for x in nums:
        result ^= x
    return result
