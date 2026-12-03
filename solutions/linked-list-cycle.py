def has_cycle(head):
    # Two walkers at different speeds. Only a loop lets fast come round behind slow.
    slow = fast = head
    while fast is not None and fast.next is not None:
        slow = slow.next
        fast = fast.next.next
        if slow is fast:
            return True
    return False
