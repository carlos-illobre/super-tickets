// Recibir mails de un buzón y creerles solo a los de un remitente (ver el README).

export type { DNSResolver } from 'mailauth';
export { checkMailbox, type MailboxCheck, type MailboxProblem } from './check.ts';
export { type ImapAccount, imapConnection } from './imap.ts';
export { type ImapClient, type ListenOptions, listenMailbox } from './listener.ts';
export {
  type Attachment,
  type AttachmentKind,
  kindOf,
  type MailParts,
  type PartsLimits,
  readParts,
} from './parts.ts';
export { type Rejection, type Verdict, type VerifyOptions, verifyMail } from './verify.ts';
