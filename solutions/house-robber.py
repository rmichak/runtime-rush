def max_loot(values):
    # best = the most coins from the chests read so far
    # before = the same answer one chest earlier
    before, best = 0, 0
    for coins in values:
        # Leave this chest shut and keep `best`, or open it and add its coins
        # to the best total that stopped two chests back.
        before, best = best, max(best, before + coins)
    return best
