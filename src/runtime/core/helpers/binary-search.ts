const middleOf = (n1: number, n2: number): number => {
    return Math.floor((n1 + n2) / 2)
}

interface BinarySearchReturn {
    found: boolean
    index: number
}

export const binarySearch = <T>(
    array: T[],
    value: T,
    comparator: (o1: T, o2: T) => number,
): BinarySearchReturn => {
    let min = 0
    let max = array.length - 1

    while (min <= max) {
        const middleIndex = middleOf(min, max)
        const middle = array[middleIndex]

        const comparison = comparator(middle!, value)

        if (comparison === 0) {
            return { found: true, index: middleIndex }
        }

        if (comparison > 0) {
            max = middleIndex - 1
        } else {
            min = middleIndex + 1
        }
    }

    return { found: false, index: min }
}
