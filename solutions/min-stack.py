class MinStack:
    def __init__(self):
        # Each entry is a pair: the value, and the smallest value at or below it.
        self.items = []

    def push(self, x):
        if self.items and self.items[-1][1] < x:
            self.items.append((x, self.items[-1][1]))
        else:
            self.items.append((x, x))

    def pop(self):
        self.items.pop()

    def top(self):
        return self.items[-1][0]

    def get_min(self):
        return self.items[-1][1]
