class StackQueue:
    def __init__(self):
        self.inbox = []   # new items go on top of this one
        self.outbox = []  # the front of the queue is on top of this one

    def push(self, x):
        self.inbox.append(x)

    def _refill(self):
        # Only pour when the outbox has run dry. Pouring reverses the order,
        # which puts the oldest item on top.
        if not self.outbox:
            while self.inbox:
                self.outbox.append(self.inbox.pop())

    def pop(self):
        self._refill()
        return self.outbox.pop()

    def peek(self):
        self._refill()
        return self.outbox[-1]

    def empty(self):
        return not self.inbox and not self.outbox
