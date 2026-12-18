import { LogoutInput } from './logout.input';

export class LogoutCommand {
  constructor(public readonly payload: LogoutInput) {}
}
