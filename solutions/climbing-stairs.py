def climb_stairs(n):
    # Every way up ends with a single step (from the step below) or a double
    # step (from two below), so each count is the sum of the two before it.
    two_below, one_below = 1, 1  # the floor, then step 1
    for _ in range(n - 1):
        two_below, one_below = one_below, two_below + one_below
    return one_below
