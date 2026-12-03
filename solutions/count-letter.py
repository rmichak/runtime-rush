def count_letter(word, letter):
    count = 0
    for ch in word:
        if ch == letter:
            count = count + 1
    return count
