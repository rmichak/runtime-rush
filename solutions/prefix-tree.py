class _Node:
    __slots__ = ("children", "is_word")

    def __init__(self):
        self.children = {}    # letter -> the node below it
        self.is_word = False  # True if an inserted word ends here


class Trie:
    def __init__(self):
        self.root = _Node()

    def insert(self, word):
        node = self.root
        for letter in word:
            below = node.children.get(letter)
            if below is None:
                below = node.children[letter] = _Node()
            node = below
        node.is_word = True

    def _walk(self, text):
        # The node reached by following text letter by letter, or None.
        node = self.root
        for letter in text:
            node = node.children.get(letter)
            if node is None:
                return None
        return node

    def search(self, word):
        node = self._walk(word)
        return node is not None and node.is_word

    def starts_with(self, prefix):
        return self._walk(prefix) is not None
