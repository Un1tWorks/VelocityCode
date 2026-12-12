/** Răspuns cu eroare de la API. `code` e unul din codurile din docs/API_CONTRACT.md. */
export class ApiError extends Error {
  constructor(readonly code: string, message: string) { super(message); }
}
