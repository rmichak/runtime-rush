def lowest_common_ancestor(root, p, q):
    # Returns the answer node if p and q are both below `node`,
    # otherwise whichever of the two is below it, otherwise None.
    def search(node):
        if node is None:
            return None
        if node.val == p or node.val == q:
            return node
        left = search(node.left)
        right = search(node.right)
        if left is not None and right is not None:
            return node
        return left if left is not None else right

    return search(root).val
