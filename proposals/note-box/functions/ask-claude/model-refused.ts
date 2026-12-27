export class ModelRefusedError extends Error {
  readonly status: number

  constructor(status: number) {
    super(`The model refused the request with ${status}`)
    this.status = status
  }
}
