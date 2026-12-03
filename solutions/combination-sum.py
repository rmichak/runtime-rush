def combinations_to(candidates, target):
    nums = sorted(candidates)
    out = []
    path = []

    def build(start, left):
        if left == 0:
            out.append(path[:])
            return
        for i in range(start, len(nums)):
            if nums[i] > left:
                break  # sorted: every later number is too big as well
            path.append(nums[i])  # choose
            build(i, left - nums[i])  # explore: i again, since a number may repeat
            path.pop()  # undo

    build(0, target)
    return out
