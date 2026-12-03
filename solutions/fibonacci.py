def fib(n):
    if n < 2:
        return n
    older, newer = 0, 1
    for _ in range(n - 1):
        older, newer = newer, older + newer
    return newer
