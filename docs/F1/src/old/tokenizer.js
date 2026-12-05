import {Eol} from './eol.js';
export class Token {
    constructor(start, end) {this._={}; this._.start=start; this._.end=end;}
    get start() {return this._.start}
    get end() {return this._.end}
}
export class EolToken extends Token {
    constructor(start, end, num, s) {
        super(start, end);
        this._.eolNum = eol.count(s.slice(start, end));
    }
}
export class TextToken extends Token {constructor(start, end) {super(start, end);}}
export class EolTokenizer {
    #eol; #num; #greedy; #isTrim;
    constructor(eol, num=2, greedy=true, isTrim=true) {
        if (!(eol instanceof Eol)) {throw new TypeError(`eolはEolインスタンスであるべきです。`)}
        if (!(Number.isInteger(num) && 0<num)) {throw new TypeError(`numは0より大きい整数値であるべきです。`)}
        if ('boolean'!==typeof greedy) {throw new TypeError(`greedyはBoolean値であるべきです`)}
        if ('boolean'!==typeof isTrim) {throw new TypeError(`isTrimはBoolean値であるべきです`)}
        this.#isTrim = isTrim;
    }
    get eol() {return this.#eol}
    get isTrim() {return this.#isTrim}
    *tokenize(s) {
        if ('string'!==typeof s) {throw new TypeError(`sはString値であるべきです。`)}
        if (this.#isTrim) {s = s.trim()}
        let start = 0;
        for (let match of s.matchAll(this.eol.getRepeatReg(this.#num, this.#greedy)) {
            yield new TextToken(start, match.index);
            yield new EolToken(match.index, match.index + match.length, this.#eol, s);
            start = match.index + match.length;
        }
        yield new TextToken(start, s.length);
    }
}
export class LineTokenizer extends EolTokenizer { constructor(eol) {super(eol,1)} }
export class BlockTokenizer extends EolTokenizer { constructor(eol) {super(eol,2)} }
/*
// Frame
class FrameTokenizer {
    constructor(...chars) {// '`', '~', '+', ...
        
    }
    *tokenize(s) {
        yield* super.tokenize(n,2)
    }
}
// Document = Frame + Block
class DocumentTokenizer {
    constructor(eol, ...chars) {
        this.#eol = eol;
        this.#f = new FrameTokenzier(...chars);
    }
    *tokenize(s) {
        yield* super.tokenize(n,2)
    }
}
*/
