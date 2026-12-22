export const encodeIdNumber = (id: number, prefix: string) => `${prefix}-${id}`
export const decodeIdNumber = (id: string, prefix: string) => {
    return Number(id.slice(prefix.length + 1))
}

export const idsMatching = (
    start: number,
    end: number,
    opt: {
        prefix: string
        max: number
        cond: (idNumber: number) => boolean
    },
) => {
    let skip = 0
    const ids = []

    for (let i = 0; i < opt.max; i++) {
        if (ids.length >= end - start) break
        if (!opt.cond(i)) continue

        if (skip < start) skip++
        else ids.push(encodeIdNumber(i, opt.prefix))
    }

    return ids
}

export const orderById = (n1: { id: string }, n2: { id: string }) => {
    return decodeIdNumber(n1.id, "note") - decodeIdNumber(n2.id, "note")
}
