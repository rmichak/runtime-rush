def max_path_sum(root):
    best = root.val

    # The best sum of a path that starts at `node` and only goes down.
    def gain(node):
        nonlocal best
        if node is None:
            return 0
        left = max(gain(node.left), 0)
        right = max(gain(node.right), 0)
        # A path that bends at this node uses both sides.
        best = max(best, node.val + left + right)
        # A path that continues up to the parent can use only one side.
        return node.val + max(left, right)

    gain(root)
    return best
