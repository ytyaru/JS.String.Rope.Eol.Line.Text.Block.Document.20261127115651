import {Eol} from './eol.js';
export class Rope {
    #string; #eol;
    constructor(string, eol=Eol.default) {
        if ('string'!==typeof string) {throw new TypeError(`stringはString値であるべきです。`)}
        if (eol instanceof Eol) {throw new TypeError(`eolはEolインスタンスであるべきです。`)}
        this.#string = eol.resolve(string);
        this.#eol = eol;
    }
    get string() {return this.#string}
    get eol() {return this.#eol}
}
export class RopeTokenizer {
    #rope; #num; #greedy; #reg;
    constructor(rope, num=1, greedy=false) {
        this.#reg = rope.eol.getRepeatReg(num, greedy);
    }
    *tokenize() {
        for (let match of this.#rope.string.matchAll(this.#reg)) {
            yield { start, end };
            yield { start, end, eolNum };
        }
        yield { start, end };
    }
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

