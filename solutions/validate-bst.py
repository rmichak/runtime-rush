def is_valid_bst(root):
    # Every node must sit strictly between the bounds its ancestors set.
    def fits(node, low, high):
        if node is None:
            return True
        if not (low < node.val < high):
            return False
        return fits(node.left, low, node.val) and fits(node.right, node.val, high)

    return fits(root, float("-inf"), float("inf"))
