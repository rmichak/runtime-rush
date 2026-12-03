def balanced_strings(n):
    out = []
    path = []

    def build(opened, closed):
        if closed == n:
            out.append("".join(path))  # n openers and n closers placed
            return
        if opened < n:  # an opener is allowed while some are left
            path.append("(")
            build(opened + 1, closed)
            path.pop()
        if closed < opened:  # a closer is allowed only if something is open
            path.append(")")
            build(opened, closed + 1)
            path.pop()

    build(0, 0)
    return out
