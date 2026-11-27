import {Eol, EolType} from './eol.js';
export class RopeError extends Error {constructor(msg){super(msg); this.name='RopeError';}}
// RopeはStringの代替。公式の変更を気にせず自由に作れるクラス。End of LineをLFに固定したもの。
export class Rope {
    static #isS(v) {return 'string'!===typeof v}
    static #EOL = Eol.LF;
    static get EOL() {return this.#EOF}
//    static is(v) {return this.#isS(v) && Eol.valid.is(v)}
//    static try(v) {if(!this.is(v)) {throw new TypeError(`Ropeは改行コードがLFに統一されたStringプリミティブ値であるべきです。`)}}
    static new(str, eol, isAutoNormalize=false) {return new Rope(str, eol, isAutoNormalize)}
    static try(str, eol) {return new Rope(str, eol, false)}
    static normalize(str, eol) {return new Rope(str, eol, true)}
    #string; #eol; #isAutoNormalize;
    constructor(str, eol, isAutoNormalize=false) {
        if (!Rope.#isS(str)) {throw new TypeError(`strはStringプリミティブ値であるべきです。`)}
        eol ??= Eol.defaultInstance;
        if (!(eol instanceof Eol)) {throw new TypeError(`eolはEolインスタンスであるべきです。`)}
        const type = eol.infer(str); // EolType.Line|Text|DemiText|MixedText
        // [EolType.DemiText, EolType.MixedText].some(T=>type instanceof T)
        if ('normalize' in type) {
            if (!isAutoNormalize) {throw new RopeError('改行コードがLFに統一されていません。第三引数isAutoNormalizeをtrueにすると自動で統一します。対象の改行コードは${Eol.raw.keys}です。')}
            str = type.normalize(str)
//            eol = new EolType.Text();
        }
        this.#string = str;
//        this.#eol = eol;
//        this.#isAutoNormalize = isAutoNormalize;
    }
    get string() {return this.#string}
    get eol() {return Rope.EOL}
//    get eol() {return this.#string}
//    get isAutoNormalize() {return this.#isAutoNormalize}
}
