def merge_intervals(intervals):
    merged = []
    # Sorted by start, anything that overlaps an interval comes right after it.
    for start, end in sorted(intervals):
        if merged and start <= merged[-1][1]:
            # Overlaps or touches the last one: stretch it, never shrink it.
            merged[-1][1] = max(merged[-1][1], end)
        else:
            merged.append([start, end])
    return merged
