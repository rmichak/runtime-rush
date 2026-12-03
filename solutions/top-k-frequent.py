import heapq


def top_k_frequent(nums, k):
    counts = {}
    for n in nums:
        counts[n] = counts.get(n, 0) + 1

    # A min-heap of (count, value) that never holds more than k items.
    # The weakest of the current top k is always on top, ready to be thrown out.
    heap = []
    for value, count in counts.items():
        heapq.heappush(heap, (count, value))
        if len(heap) > k:
            heapq.heappop(heap)

    return [value for count, value in heap]
