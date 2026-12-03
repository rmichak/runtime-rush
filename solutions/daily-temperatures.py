def days_until_warmer(temps):
    wait = [0] * len(temps)
    waiting = []  # days still looking for a warmer day; their temperatures never rise
    for day, temp in enumerate(temps):
        while waiting and temps[waiting[-1]] < temp:
            earlier = waiting.pop()
            wait[earlier] = day - earlier
        waiting.append(day)
    return wait
