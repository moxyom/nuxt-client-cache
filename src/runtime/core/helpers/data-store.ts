import { shallowRef, type ShallowRef } from "vue"

export class DataStore<V> extends Map<string, ShallowRef<V | null>> {
    override delete(key: string) {
        const ref = this.get(key)
        if (!ref) return false

        ref.value = null
        return super.delete(key)
    }

    setValue(key: string, value: V): ShallowRef<V | null> {
        const ref = this.get(key)
        if (ref) {
            ref.value = value
            return ref
        } else {
            const newRef = shallowRef<V | null>(value)
            this.set(key, newRef)
            return newRef
        }
    }
}
