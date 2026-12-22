/* eslint-disable @typescript-eslint/no-explicit-any */

import { beforeEach, it as itBase } from "vitest"

let subjectValue: any = null
export const useSubject = () => {
    const it = itBase.extend("subject", () => subjectValue)

    const subject = (provider: () => Promise<any>) => {
        beforeEach(async () => {
            subjectValue = await provider()
        })
    }

    return { it, subject }
}
