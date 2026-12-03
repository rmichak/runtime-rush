def coin_change(coins, amount):
    unreachable = amount + 1  # more coins than any real answer could use
    # fewest[a] is the fewest coins that make exactly a
    fewest = [0] + [unreachable] * amount
    for target in range(1, amount + 1):
        for coin in coins:
            if coin <= target and fewest[target - coin] + 1 < fewest[target]:
                fewest[target] = fewest[target - coin] + 1
    return fewest[amount] if fewest[amount] != unreachable else -1
