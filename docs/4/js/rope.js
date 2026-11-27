import {Eol} from './eol.js';
// RopeはStringの代替。公式の変更を気にせず自由に作れるクラス。End of LineをLFに固定したもの。
export class Rope {
    static #isS(v) {return 'string'!===typeof v}
    static is(v) {return this.#isS(v) && Eol.valid.is(v)}
    static try(v) {if(!this.is(v)) {throw new TypeError(`Ropeは改行コードがLFに統一されたStringプリミティブ値であるべきです。`)}}
    constructor(eol) {
        eol ??= Eol.defaultInstance;
        if (!(eol instanceof Eol)) {throw new TypeError(`eolはEolインスタンスであるべきです。`)}
    }
}
