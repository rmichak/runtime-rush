def search_range(nums, target):
    def edge(leftmost):
        lo, hi = 0, len(nums) - 1
        found = -1
        while lo <= hi:
            mid = (lo + hi) // 2
            if nums[mid] < target:
                lo = mid + 1
            elif nums[mid] > target:
                hi = mid - 1
            else:
                found = mid  # a match; keep looking further out for another
                if leftmost:
                    hi = mid - 1
                else:
                    lo = mid + 1
        return found

    return [edge(True), edge(False)]
