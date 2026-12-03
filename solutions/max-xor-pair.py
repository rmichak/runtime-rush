def max_xor(nums):
    # Settle the answer one bit at a time, highest first. Keep a 1 in the
    # current place if two numbers' leading bits can produce it.
    best = 0
    mask = 0
    for bit in range(30, -1, -1):
        mask |= 1 << bit
        prefixes = {x & mask for x in nums}
        want = best | (1 << bit)
        # a ^ b == want exactly when b == a ^ want.
        for p in prefixes:
            if p ^ want in prefixes:
                best = want
                break
    return best
