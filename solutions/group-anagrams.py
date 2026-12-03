def group_anagrams(words):
    groups = {}  # sorted letters -> every word that has exactly those letters
    for word in words:
        key = "".join(sorted(word))
        if key not in groups:
            groups[key] = []
        groups[key].append(word)
    return list(groups.values())
