export interface AiClient {
  readonly name: string;
  generateStructured<T>(params: {
    system: string;
    user: string;
    schemaName: string;
    schema: {
      parse: (input: unknown) => T;
    };
    temperature?: number;
  }): Promise<{ data: T; rawText: string }>;
}

