def merge_two_lists(a, b):
    start = ListNode()  # placeholder in front of the answer
    tail = start
    while a is not None and b is not None:
        if a.val <= b.val:
            tail.next = a
            a = a.next
        else:
            tail.next = b
            b = b.next
        tail = tail.next
    # One list is used up. The other is already sorted: attach all of it.
    tail.next = a if a is not None else b
    return start.next
