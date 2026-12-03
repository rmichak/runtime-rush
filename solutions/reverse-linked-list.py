def reverse_list(head):
    # prev heads the part already reversed; curr is the node being flipped.
    prev = None
    curr = head
    while curr is not None:
        nxt = curr.next  # save the rest of the list before the link changes
        curr.next = prev
        prev = curr
        curr = nxt
    return prev
