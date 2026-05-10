declare module "nspell" {
  interface HunspellDictionary {
    aff: Buffer | string;
    dic: Buffer | string;
  }
  interface NSpellInstance {
    correct(word: string): boolean;
    suggest(word: string): string[];
  }
  function nspell(dict: HunspellDictionary): NSpellInstance;
  export = nspell;
}

declare module "dictionary-en-us" {
  function load(
    callback: (err: Error | null, dict: { aff: Buffer; dic: Buffer } | null) => void,
  ): void;
  export = load;
}
