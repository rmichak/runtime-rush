def product_except_self(nums):
    n = len(nums)
    answer = [1] * n

    # Pass 1: answer[i] becomes the product of everything left of i.
    left = 1
    for i in range(n):
        answer[i] = left
        left *= nums[i]

    # Pass 2: multiply in the product of everything right of i.
    right = 1
    for i in range(n - 1, -1, -1):
        answer[i] *= right
        right *= nums[i]

    return answer
