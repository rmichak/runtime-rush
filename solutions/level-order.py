from collections import deque


def level_order(root):
    if root is None:
        return []
    rows = []
    waiting = deque([root])
    while waiting:
        # Everything in the queue right now belongs to the same row.
        row = []
        for _ in range(len(waiting)):
            node = waiting.popleft()
            row.append(node.val)
            if node.left is not None:
                waiting.append(node.left)
            if node.right is not None:
                waiting.append(node.right)
        rows.append(row)
    return rows
