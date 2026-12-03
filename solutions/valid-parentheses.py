def is_balanced(s):
    opener_for = {")": "(", "]": "[", "}": "{"}
    stack = []  # openers still waiting to be closed, newest last
    for ch in s:
        if ch in opener_for:
            if not stack or stack.pop() != opener_for[ch]:
                return False
        else:
            stack.append(ch)
    return not stack
