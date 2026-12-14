export class BookmarkToolError extends Error {
    readonly code: 'invalid-input' | 'conflict' | 'editing'

    constructor(code: BookmarkToolError['code'], message: string) {
        super(message)
        this.code = code
    }
}

export function invalid(message: string): never {
    throw new BookmarkToolError('invalid-input', message)
}

export interface Field<T> {
    schema: object
    read: (value: unknown) => T
}

export type Fields = Record<string, Field<unknown>>
export type Input<F extends Fields> = { [K in keyof F]: ReturnType<F[K]['read']> }

export function fields<F extends Fields>(shape: F): Field<Input<F>>
export function fields<F extends Fields>(shape: F, mode: 'patch'): Field<Partial<Input<F>>>
export function fields(shape: Fields, mode?: 'patch'): Field<Record<string, unknown>> {
    const properties = Object.fromEntries(Object.entries(shape).map(([key, field]) => [key, field.schema]))
    const required = mode ? [] : Object.keys(shape)
    const limits = mode ? {minProperties: 1} : {}
    return {
        schema: {type: 'object', properties, required, additionalProperties: false, ...limits},
        read(value) {
            if (!value || typeof value !== 'object' || Array.isArray(value)) {
                invalid('Expected an object.')
            }

            const entries = Object.entries(value)
            if (mode && !entries.length) {
                invalid('Choose at least one bookmark field to update.')
            }

            if ((!mode && entries.length !== required.length)
                || entries.some(([key]) => !Object.hasOwn(shape, key))) {
                invalid('Unexpected or missing fields.')
            }

            return Object.fromEntries(entries.map(([key, item]) => [key, shape[key].read(item)]))
        },
    }
}

export function text(maxLength: number, minLength = 1): Field<string> {
    return {
        schema: {type: 'string', minLength, maxLength},
        read(value) {
            if (typeof value !== 'string' || value.trim().length < minLength || [...value].length > maxLength) {
                invalid('Expected text within the field length limit.')
            }

            return value.trim()
        },
    }
}

export const index: Field<number> = {
    schema: {type: 'integer', minimum: 0},
    read(value) {
        if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0) {
            invalid('Positions must be zero-based non-negative integers.')
        }

        return value
    },
}

export function list<T>(item: Field<T>, limits: {minItems?: number; maxItems?: number; uniqueItems?: boolean} = {}): Field<T[]> {
    return {
        schema: {type: 'array', items: item.schema, ...limits},
        read(value) {
            const {minItems = 0, maxItems = Infinity, uniqueItems} = limits
            if (!Array.isArray(value) || value.length < minItems || value.length > maxItems) {
                invalid('Expected an array within the item limits.')
            }

            const items = Array.from(value, item.read)
            if (uniqueItems && new Set(items).size !== items.length) {
                invalid('Select each position only once.')
            }

            return items
        },
    }
}

export function choice<T>(options: Record<string, Field<T>>): Field<T> {
    const oneOf = Object.entries(options).map(([key, field]) => fields({[key]: field}).schema)
    return {
        schema: {oneOf},
        read(value) {
            if (!value || typeof value !== 'object' || Array.isArray(value)) {
                invalid('Choose one operation.')
            }

            const entries = Object.entries(value)
            if (entries.length !== 1 || !Object.hasOwn(options, entries[0][0])) {
                invalid('Choose one supported operation.')
            }

            const [[key, input]] = entries
            return options[key].read(input)
        },
    }
}
