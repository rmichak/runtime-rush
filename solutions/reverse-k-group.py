def reverse_k_group(head, k):
    start = ListNode(0, head)  # placeholder in front of the head
    anchor = start  # the node just before the next group
    while True:
        # Count k nodes ahead. A short final group is left alone.
        last = anchor
        for _ in range(k):
            last = last.next
            if last is None:
                return start.next
        after = last.next

        # Flip the group. Starting prev at `after` joins the group's new end to the rest.
        first = anchor.next
        prev, curr = after, first
        while curr is not after:
            nxt = curr.next
            curr.next = prev
            prev = curr
            curr = nxt

        anchor.next = last  # the old last node now leads the group
        anchor = first  # the old first node is now the group's end
