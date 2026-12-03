def invert_tree(root):
    if root is None:
        return None
    # Trade the two children in one step, so neither is lost.
    root.left, root.right = root.right, root.left
    # Then mirror the tree under each child the same way.
    invert_tree(root.left)
    invert_tree(root.right)
    return root
