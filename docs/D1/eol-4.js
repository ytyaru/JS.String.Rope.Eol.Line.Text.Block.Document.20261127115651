export class Eol {// End of Line
    static #LF = '\n';
    static #CRLF = '\r\n';
    static get LF() {return this.#LF}
    static get CRLF() {return this.#CRLF}
    static #State = Object.freeze({
        NONE: 'none',
        MIX: 'mix',
        TARGET: 'target',
        DIFF: 'diff',
    });
    static get State() { return this.#State; }
    static #R = Object.freeze({
        LF: /(?<!\r)\n/g,
        CRLF: /\r\n/g,
    });
    static toUnix(s) {return s.replaceAll(this.#R.CRLF, this.#LF);}
    static toWin(s) {return s.replaceAll(this.#R.LF, this.#CRLF);}
    static #unix = null;
    static #win = null;
    static get unix() {return (this.#unix ??= new Eol())}
    static get win() {return (this.#win ??= new Eol(this.CRLF))}
    #eol;
    constructor(eol=Eol.LF) {
        if (![Eol.LF, Eol.CRLF].includes(eol)) {throw new Error(`eolはEol.LF|CRLFのいずれかのみ有効です。`)}
        this.#eol = eol;
    }
    get #name() {return this.#eol===Eol.LF ? 'LF' : 'CRLF';}
    get #diff() {return this.#eol===Eol.LF ? 'CRLF' : 'LF';}
    get target() {return this.#eol}
    get diff() {return Eol[this.#diff]}
    getState(s) {
        const hasTarget = s.search(Eol.#R[this.#name]) !== -1;
        const hasDiff = s.search(Eol.#R[this.#diff]) !== -1;
        return (hasTarget && hasDiff) ? Eol.#State.MIX : (!hasTarget && !hasDiff) ? Eol.#State.NONE : (!hasTarget && hasDiff) ? Eol.#State.DIFF : Eol.#State.TARGET;
    }
    to(s) {return s.replaceAll(Eol.#R[this.#diff], this.#eol);}
    count(s) {return (s.match(Eol.#R[this.#name]) || []).length}
    *tokenize(s, repeat = 1, greedy = false) {
        if (!(Number.isInteger(repeat) && 0 < repeat)) { throw new TypeError(`repeatは1以上の整数であるべきです。`) }
        //const R = repeat === 1 ? Eol.#R[this.#name] : new RegExp((this.#eol === Eol.LF ? `(?<!\\r)\\n` : `(?:\\r\\n)`) + `{${repeat}${greedy ? ',' : ''}}`, 'g');
        const R = new RegExp((this.#eol === Eol.LF ? `(?<!\\r)\\n` : `(?:\\r\\n)`) + `{${repeat}${greedy ? ',' : ''}}`, 'g');
        yield* s.matchAll(R);
    }
    *#iter(s, r, g) {
        let start = 0;
        for (const t of this.tokenize(s, r, g)) {
            yield s.slice(start, t.index);
            start = t.index + t[0].length;
        }
        yield s.slice(start);
    }
    *lines(s, greedy = false) { yield* this.#iter(s, 1, greedy); }
    *blocks(s, greedy = false) { yield* this.#iter(s, 2, greedy); }
}
