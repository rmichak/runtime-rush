def trap_water(heights):
    left, right = 0, len(heights) - 1
    left_wall = right_wall = 0  # tallest bar seen so far from each end
    water = 0
    while left < right:
        # The shorter end is the one whose water level is already decided:
        # the other end is at least as tall, so it cannot let that water out.
        if heights[left] < heights[right]:
            left_wall = max(left_wall, heights[left])
            water += left_wall - heights[left]
            left += 1
        else:
            right_wall = max(right_wall, heights[right])
            water += right_wall - heights[right]
            right -= 1
    return water
