def middle_node(head):
    # fast moves two nodes for each one slow moves, so slow ends halfway.
    slow = fast = head
    while fast is not None and fast.next is not None:
        slow = slow.next
        fast = fast.next.next
    return slow
