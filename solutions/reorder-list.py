def reorder_list(head):
    if head is None or head.next is None:
        return head

    # 1. Find the end of the front half. For an odd count it keeps the middle node.
    slow = fast = head
    while fast.next is not None and fast.next.next is not None:
        slow = slow.next
        fast = fast.next.next

    # 2. Cut the list in two.
    back = slow.next
    slow.next = None

    # 3. Reverse the back half.
    prev = None
    while back is not None:
        nxt = back.next
        back.next = prev
        prev = back
        back = nxt

    # 4. Weave: one node from the front, one from the reversed back, and repeat.
    first, second = head, prev
    while second is not None:
        first_next = first.next
        second_next = second.next
        first.next = second
        second.next = first_next
        first = first_next
        second = second_next
    return head
