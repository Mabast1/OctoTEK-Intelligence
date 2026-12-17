// The slice of Durable Object storage the connector uses, so its logic runs on a Map in tests.
export type Kv = {
  get<T>(key: string): Promise<T | undefined>
  put<T>(key: string, value: T): Promise<void>
  delete(key: string): Promise<boolean>
  list<T>(options: { prefix: string }): Promise<Map<string, T>>
}

export class MemoryKv implements Kv {
  readonly data = new Map<string, unknown>()

  async get<T>(key: string): Promise<T | undefined> {
    const value = this.data.get(key)
    return value === undefined ? undefined : (structuredClone(value) as T)
  }

  async put<T>(key: string, value: T): Promise<void> {
    this.data.set(key, structuredClone(value))
  }

  async delete(key: string): Promise<boolean> {
    return this.data.delete(key)
  }

  async list<T>({ prefix }: { prefix: string }): Promise<Map<string, T>> {
    const keys = [...this.data.keys()].filter((key) => key.startsWith(prefix)).sort()
    return new Map(keys.map((key) => [key, structuredClone(this.data.get(key)) as T]))
  }
}
