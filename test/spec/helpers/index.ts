export const uniqueIds = (array: { id: string }[]) => {
    return new Set(array.map((r) => r.id))
}
