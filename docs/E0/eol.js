// 共通
const fixed = A => Object.freeze(A.map(a=>Object.freeze(a)));
const def = (self,k,v) => Object.defineProperty(this, k, { get() {return v} });
const defs = (self,A) => { for (let [k, v] of A) {def(self,k,v)} }
const repeatElements = (arr, count = 2) => arr.map((item) => Array(count).fill(item));
// Eol
const eolAry = fixed([
    ['LF', '\n', /(?<!\r)\n/g],
    ['CRLF', '\r\n', /\r\n/g],
    ['CR', '\r', /\r(?!\n)/g],
    ['NEL', '\u0085', /\u0085/g],
    ['LS', '\u2028', /\u2028/g],
]);
const EoL = Object.freeze({
    keys: Object.freeze(eolAry.map((a) => a[0])),
    vals: Object.freeze(eolAry.map((a) => a[1])),
    arys: eolAry,
    objs: Object.freeze(eolAry.map(([name,code,reg])=>Object.freeze({name,code,count:s=>(s.match(reg) || []).length }))),
});
export class Eol {// End of Line
    static get raw() {return EoL}
    static {defs(this, EoL.arys)}
    static some(v) {return EoL.vals.includes(v)}
    static getName(v) {return EoL.objs.find(o=>o.code===v)?.name}
    static getCount(v) {const N=(/^[A-Z]+$/.test(v) ? 'name' : 'code'); return EoL.objs.find(o=>v===o[N])?.count}
}
// Eol.Mode
const eolModes = fixed([['unix',Eol.LF],['win',Eol.CRLF],['any',null]]);
export class EolMode {// End of Line Mode
    static get raw() {return eolModes}
    static {defs(this, eolModes)}
}
def(Eol, 'Mode', EolMode);
// Eol.Expected
class EolExpected {
    static {defs(this, repeatElements(['line','text','any']))}
}
def(Eol, 'Expected', EolExpected);
// Eol.State
const eolStates = fixed([['unix',Eol.LF],['win',Eol.CRLF],['any',null]]);
class EolState {
    static get raw() {return eolStates}
    static {defs(this, eolStates)}
    #eol;
    constructor(eol){this.#eol=eol}
    get code(){return this.#eol}
}
class EolStateNone extends EolState {constructor(){super()}}
class EolStateUnknown extends EolState {constructor(){super()}}
class EolStateUnified extends EolState {constructor(eol){super(eol)}}
class EolStateIs {
    static some(v){return v instanceof EolState}
    static none(v){return v instanceof EolStateNone}
    static unknown(v){return v instanceof EolStateUnknown}
    static unified(v){return v instanceof EolStateUnified}
}
def(EolState, 'Is', EolStateIs);
class EolStateV {
    static #none = null;
    static #unknown = null;
    static #unified = null;
    static get none() {return (this.#none ??= new EolStateNone())}
    static get unknown() {return (this.#none ??= new EolStateUnknown())}
    static get unix() {return (this.#none ??= new EolStateUnified(Eol.LF))}
    static get win() {return (this.#none ??= new EolStateUnified(Eol.CRLF))}
    static expected(mode,expected) {return (EolExpected.line===expected) ? this.none : (EolMode.any===mode) ? this.unknown : EolMode.unix ? this.unix : this.win)}
    static actual(s) {
        
    }
    static get(mode,expected,s) {
        const expected = this.expected(mode,expected);

    }
}
def(EolState, 'V', EolStateV);
/*
def(EolState, 'expected', (mode,expected)=>{
    if (EolExpected.line===expected) return EolStateV.none;
    if (EolMode.any===mode) return EolStateV.unknown;
    return EolMode.unix ? EolStateV.unix : EolStateV.win;
});
*/
def(EolState, 'expected', (mode,expected)=>(EolExpected.line===expected) ? EolStateV.none : (EolMode.any===mode) ? EolStateV.unknown : EolMode.unix ? EolStateV.unix : EolStateV.win);
def(EolState, 'actual', s=>{
    if (EolExpected.line===expected) return EolStateV.none;
    if (EolMode.any===mode) return EolStateV.unknown;
    return EolMode.unix ? EolStateV.unix : EolStateV.win;
});
/*
def(EolState, 'isNone', v=>v instanceof EolStateNone);
def(EolState, 'isUnknown', v=>v instanceof EolStateUnknown);
def(EolState, 'isUnified', v=>v instanceof EolStateUnified);
def(EolState, 'get', (mode,expected,s)=>{
    if (EolExpected.any===expected) return 
});
*/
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
    *strings(s, r = 1) { for (const t of this.tokenize(s, r)) { yield s.slice(t.start, t.end); } }
    *lines(s) { yield* this.strings(s, 1); }
    *blocks(s) { yield* this.strings(s, 2); }
}
