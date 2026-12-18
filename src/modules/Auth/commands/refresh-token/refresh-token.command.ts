import { RefreshTokenInput } from './refresh-token.input';

export class RefreshTokenCommand {
  constructor(public readonly payload: RefreshTokenInput) {}
}
