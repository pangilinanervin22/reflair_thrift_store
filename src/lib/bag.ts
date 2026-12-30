interface BagPiece {
    price: number;
    /** The order relation: a piece is sold while it belongs to an order (see CLAUDE.md) */
    order: { id: string } | null;
}

/**
 * Pieces are one of a kind and a bag doesn't reserve them, so any of them can
 * be sold to someone else in the meantime. Only the ones still available count
 * toward the subtotal.
 */
export function splitBag<T extends BagPiece>(pieces: readonly T[]): { available: T[]; sold: T[]; subtotal: number } {
    const available = pieces.filter((piece) => piece.order === null);
    const sold = pieces.filter((piece) => piece.order !== null);
    const subtotal = available.reduce((sum, piece) => sum + piece.price, 0);
    return { available, sold, subtotal };
}
