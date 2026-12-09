import { EmailAddress, EmailLogin, LoginCode } from "@snowstamp/domain";
import { AccountDto } from "../dto/Dtos.js";

/** Passwordless sign-in with an emailed code. Input is validated before anything is sent to the provider. */
export class AccountService {
  constructor(private readonly login: EmailLogin) {}

  /** Command: email a sign-in code. Signing in with a new address creates the account. */
  async sendCode(email: string): Promise<void> {
    await this.login.sendCode(EmailAddress.of(email));
  }

  /** Command: sign in with the emailed code. */
  async verifyCode(email: string, code: string): Promise<AccountDto> {
    const account = await this.login.verifyCode(EmailAddress.of(email), LoginCode.of(code));
    return AccountDto.from(account);
  }

  /** Query: the signed-in account, or null. */
  async currentAccount(): Promise<AccountDto | null> {
    const account = await this.login.currentAccount();
    return account === null ? null : AccountDto.from(account);
  }

  /** Command. */
  async signOut(): Promise<void> {
    await this.login.signOut();
  }

  /** Follows sign-ins and sign-outs; returns a function that stops following. */
  onAccountChange(listener: (account: AccountDto | null) => void): () => void {
    return this.login.onAccountChange((account) => listener(account === null ? null : AccountDto.from(account)));
  }
}
