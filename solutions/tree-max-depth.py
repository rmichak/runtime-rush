def max_depth(root):
    # An empty tree has no nodes on any path.
    if root is None:
        return 0
    # Ask each side once, then add this node on top of the deeper side.
    left = max_depth(root.left)
    right = max_depth(root.right)
    return 1 + max(left, right)
