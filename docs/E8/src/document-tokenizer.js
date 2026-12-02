import {Eol} from './eol.js';
import {Token, BlockTokenizer, LineTokenizer} from './tokenizer.js';
import {FrameTokenizer} from './frame-tokenizer.js';
class DocumentToken extends Token {
    constructor(start,end,tokenizer){super(start,end);this._.tokenizer=tokenizer;}
    get tokenizer() {return this._.tokenizer}
}
class PlainDocToken extends DocumentToken {
    constructor(start,end,tokenizer){super(start,end,tokenizer);}
}
class FrameDocToken extends DocumentToken {
    constructor(start,end,tokenizer){super(start,end,tokenizer); this._.token=token;}
    get token() {return this._.token}
}
class DocumentTokenizer {
    constructor(eol, ...chars) {
        this.#eol = eol;
        this.#b = new BlockTokenizer(eol);
        this.#f = new FrameTokenizer(...chars);
    }
    *tokenize(str) {
        const iter = this.#f.tokenize(str);
        const t = iter.next();
        let s = 0;
        if (0===t?.head.start) {yield new FrameDocToken(t.head.start, t.foot.end, this.#f, t); s=f.end;}
        for (let t of iter) {
            yield new PlainDocToken(s, t.head.start, this.#b);
            yield new FrameDocToken(t.head.start, t.foot.end, this.#f, t);
            s = t.foot.end + 1;
        }
        if (s < str.length) {yield new PlainDocToken(s, str.length, this.#b)}
    }
}
