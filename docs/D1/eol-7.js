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
    *#matchEols(s) {// 連続する改行の塊を正規表現で順次検出する
        const R = new RegExp((this.#eol === Eol.LF ? `(?<!\\r)\\n` : `(?:\\r\\n)`) + `+`, 'g');
        yield* s.matchAll(R);
    }
    /**
     * 指定した連続数(threshold)以上の改行を blank、それ以外を text としてインデックス範囲を返す
     * - text トークン: { start, end }
     * - blank トークン: { start, end, eolCount }
     */
    *tokenize(s, threshold = 1) {
        if (!(Number.isInteger(threshold) && 0 < threshold)) { throw new TypeError(`thresholdは1以上の整数であるべきです。`); }
        const unitLen = this.#eol.length;
        let start = 0;
        for (const m of this.#matchEols(s)) {
            const len = m.length;
            const eolCount = len / unitLen;
            if (eolCount >= threshold) {
                if (start < m.index) { yield { start, end: m.index }; }
                const end = m.index + len;
                yield { start: m.index, end, eolCount };
                start = end;
            }
        }
        if (start < s.length) { yield { start, end: s.length }; }
    }
//    *lines(s) { yield* this.tokenize(s, 1); }
//    *blocks(s) { yield* this.tokenize(s, 2); }
    *strings(s, r) {
        for (let t of this.tokenize(s, r)) {
            yield ('eolCount' in t) ? this.target.repleat(t.eolCount) : s.slice(t.start, t.end);
        }
    }
    *lines(s) { yield* this.strings(s, 1); }
    *blocks(s) { yield* this.strings(s, 2); }
}
