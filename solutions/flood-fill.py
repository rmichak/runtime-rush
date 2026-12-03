def flood_fill(image, row, col, color):
    old = image[row][col]
    # Repainting a region with its own color changes nothing. Returning early also
    # stops the loop below from finding the same cells "unpainted" forever.
    if old == color:
        return image
    rows, cols = len(image), len(image[0])
    image[row][col] = color
    todo = [(row, col)]
    while todo:
        r, c = todo.pop()
        for nr, nc in ((r - 1, c), (r + 1, c), (r, c - 1), (r, c + 1)):
            if 0 <= nr < rows and 0 <= nc < cols and image[nr][nc] == old:
                # Paint as soon as a cell is found, so it is never added twice.
                image[nr][nc] = color
                todo.append((nr, nc))
    return image
