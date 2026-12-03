from collections import OrderedDict


class LFUCache:
    def __init__(self, capacity):
        self.capacity = capacity
        self.entries = {}  # key -> [value, uses]
        # uses -> the keys with that many uses, oldest use first
        self.groups = {}
        self.fewest = 0  # the smallest use count of any stored key

    def _use(self, key):
        entry = self.entries[key]
        uses = entry[1]
        group = self.groups[uses]
        del group[key]
        if not group:
            del self.groups[uses]
            if self.fewest == uses:
                self.fewest = uses + 1
        entry[1] = uses + 1
        self.groups.setdefault(uses + 1, OrderedDict())[key] = None

    def get(self, key):
        if key not in self.entries:
            return -1
        self._use(key)
        return self.entries[key][0]

    def put(self, key, value):
        if self.capacity == 0:
            return
        if key in self.entries:
            self.entries[key][0] = value
            self._use(key)
            return
        if len(self.entries) == self.capacity:
            group = self.groups[self.fewest]
            victim, _ = group.popitem(last=False)
            if not group:
                del self.groups[self.fewest]
            del self.entries[victim]
        self.entries[key] = [value, 1]
        self.groups.setdefault(1, OrderedDict())[key] = None
        self.fewest = 1
