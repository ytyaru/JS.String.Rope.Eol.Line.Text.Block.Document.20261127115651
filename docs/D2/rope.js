import {Eol} from './eol.js';
export class Rope {
    #string; #eol;
    constructor(string, eol) {
//        this.#eol = (eol instanceof eol) ? eol : Eol.unix;
        this.#string = 'string'===typeof ? string : '';
        this.#string = eol.to('string'===typeof ? string : '');
        const state = eol.getState(string);
        if (Eol.State.MIX===state) {throw new RopeError(`複数の改行コードが混在しています。統一してください。`)}
        if (Eol.State.DIFF===state) {this.#string = eol.to(string)}
    }
    get string() {return this.#string}
    get eol() {return this.#eol}
}
class SegMan {
    static #default;
    static get default() {return (this.#default ??= new Intl.Segmenter(undefined, { granularity: 'grapheme' }))}
}
export class Text {
    #rope; #seg;
    constructor(rope, seg) {
        if (!(rope instanceof Rope)) {throw new TypeError(`Rope型のみ有効です。`)}
        this.#rope = rope;
        this.#seg = seg instanceof Intl.Segmenter ? seg : SegMan.default;
    }
    get rope() {return this.#rope}
    get seg() {return this.#seg}


}
