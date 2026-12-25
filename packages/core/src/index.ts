export { APP_VERSION } from "./version";
export * from "./store/json";
export * from "./store/model";
export * from "./store/normalize";
export * from "./store/store";
export * from "./store/tombstones";
export * from "./store/import";
export * from "./store/fragment";
export * from "./store/shared";
export * from "./store/richdoc";
export * from "./search/search";
export * from "./service/service";
// types.ts mirrors the desktop frontend's consumer shapes; its Item/Group/
// VaultData/BackupPreview aliases collide with the store's canonical exports
// in a star-export, so only its unique members cross the barrel (the full
// surface stays importable from "./types" directly).
export {
  CURRENT_SCHEMA_VERSION,
  type ClavisState,
  isDocumentGroup,
  type ApiResult,
  type AnyEntry,
} from "./types";
export * from "./envelope/envelope";
export * from "./envelope/ports";
// exchange keeps its Go package identity in the barrel: Go's exchange package
// cannot import the store package, so it declares its own KindItem/KindGroup
// (same values, distinct declarations) and its own Member — mirrored here as
// aliased re-exports (exchange.X) so the store's names stay unqualified.
export {
  AutoKey,
  DedupeKeys,
  DotenvEscape,
  type DotenvLine,
  FormatDotenvLine,
  FormatGroupBlock,
  IsSkippablePasteLine,
  LooksLikeDotenv,
  type Member as ExchangeMember,
  NeedsDotenvQuoting,
  type ParsedCredential,
  ParseCredentialBlock,
  ParseCredentialLine,
  ParseDotenvLine,
  ParseDotenvValue,
} from "./exchange/dotenv";
export {
  ErrNotClavisMarkdown,
  ExportGroupMarkdown,
  ExportGroupText,
  ExportItemMarkdown,
  ExportItemText,
  type Imported,
  KindGroup as ExchangeKindGroup,
  KindItem as ExchangeKindItem,
  type MdGroup,
  type MdItem,
  ModeDocument,
  ParseMarkdown,
  type ParseMarkdownResult,
  ParseText,
} from "./exchange/markdown";
export * from "./exchange/safe";
