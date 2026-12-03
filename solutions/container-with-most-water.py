def max_water(heights):
    left, right = 0, len(heights) - 1
    best = 0
    while left < right:
        width = right - left
        if heights[left] < heights[right]:
            best = max(best, heights[left] * width)
            left += 1  # the left wall is the limit, so it is the one to give up
        else:
            best = max(best, heights[right] * width)
            right -= 1
    return best
