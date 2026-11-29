// 共通
const fixed = A => Object.freeze(A.map(a=>Object.freeze(a)));
const def = (self,k,v) => Object.defineProperty(this, k, { get() {return v} });
const defs = (self,A) => { for (let [k, v] of A) {def(self,k,v)} }
const repeatElements = (arr, count = 2) => arr.map((item) => Array(count).fill(item));
//const NONE = Symbol();
//const ANY = Symbol();
// mode
const modes = fixed([
    ['none', null, null],
    ['unix', '\n', /(?<!\r)\n/g],
    ['win', '\r\n', /\r\n/g],
    ['any', null, null],
]);
class EolMode {
//    static get raw() {return modes}
//    static {defs(this, modes)}
    static #none, #unix, #win, #any;
    static get none() {return (this.#none ??= new EolMode('none')}
    static get unix() {return (this.#unix ??= new EolMode('unix')}
    static get win() {return (this.#win ??= new EolMode('win')}
    static get any() {return (this.#any ??= new EolMode('any')}
    #id; #code; #reg;
    constructor(id) {
        if (!modes.includes(id)) {throw new Error(`idが不正値です。${modes.map(m=>m[0])}のいずれかのみ有効です。`)}
        const r = modes.find(a=>a[0]===id);
        this.#id = r[0]; this.#code = r[1]; this.#reg = r[0];
    }
    get id() {return this.#id};
    get code() {return this.#code};
    get reg() {return this.#reg};
    count(s) {return (s.match(this.#reg) || []).length}
}
// state
const states = fixed(repeatElements('none unix win mix'.split(' ')));
class EolState {
//    static get raw() {return states}
//    static {defs(this, states)}
    static #none, #unix, #win, #any;
    static get none() {return (this.#none ??= new EolState('none')}
    static get unix() {return (this.#unix ??= new EolState('unix')}
    static get win() {return (this.#win ??= new EolState('win')}
    static get mix() {return (this.#any ??= new EolState('mix')}
    static get(s) {
        const exists = modes.filter(m=>m[2]);
        const totals = exists.map(e=>[e[0], EolMode[e[0]].count(s)]);
        const kindNum = totals.filter(t=>0<t[1]);
        return 0===kindNum ? this.none
            : 1<kindNum ? this.mix
            : ('win'===totals[0][0]) ? this.win
            : this.unix;
    }
    #id;
    constructor(id) {
        if (!states.includes(id)) {throw new Error(`idが不正値です。${states.map(m=>m[0])}のいずれかのみ有効です。`)}
        const r = states.find(a=>a[0]===id);
        this.#id = r[0];
    }
    get id() {return this.#id};
    get(s) {
        const exists = modes.filter(m=>m[2]);
        const totals = exists.map(e=>[e[0], EolMode[e[0]].count(s)]);
        const kindNum = totals.filter(t=>0<t[1]);
        return 0===kindNum ? EolState.none
            : 1<kindNum ? EolState.mix
            : ('win'===totals[0][0]) ? EolState.win
            : EolState.unix;
    }
}
// handle
//const handles = 
//class EolHandle {

//}
options.diff
class EolHandle {
    static handle(s, mode=EolMode.unix, options=null) {
        if ('string'!==typeof s) {throw new TypeError(`sはString値であるべきです。`)}
        if (!options) options = {};
        if (!(mode instanceof EolMode)) {throw new TypeError(`modeはEolModeインスタンスであるべきです。`)}
        const state = EolState.get(s);
        const options = {...{diff:'unify', mix:'unix'}, ...options};
        const isOne = 'win unix'.split(' ').some(x=>x===mode.id);
        if (state.id===mode.id) {return s}
        if (EolMode.none===mode.id) {throw new EolNoneHandleError(`改行コードが存在しないことを期待されているのに存在します。`)}
        if (state.none && isOne) {throw new EolNoneHandleError(`改行コードが存在することを期待されているのに存在しません。`)}
        if (this.#isDiff(state)) {
            if ('throw'===options.diff) {throw new EolDiffThrowHandleError(`期待した改行コードと異なります。統一はされているので期待値に置換することも可能です。mode:${mode.id}, state:${state.id}`)}
            return #toExpected(s, mode);
        }
        if (state.mix && isOne) {
            if ('win unix'.split(' ').every(x=>x!==options.mix))) {throw new EolMixThrowHandleError(`期待した改行コードと異なります。統一はされているので期待値に置換することも可能です。mode:${mode.id}, state:${state.id}`)}
            const toNm = this.#diffNm(options.mix);
            return s.replaceAll(options.mix, modes.find(m=>m[0]===toNm)?.[2]);
        }
        return s;
    }
    static #diffNm(v) {
        if ('win unix'.split(' ').every(x=>x!==v))) {throw new Error(`vはwin,unixのいずれかのみ有効です。`)}
        return 'unix'===v ? 'win' : 'unix';
    }
    static #isDiff(state) {return EolMode.unix===state.win || EolMode.win===state.unix}
    static #toExpected(s, mode) {return s.replaceAll(modes.find(m=>m[0]===mode.id)?.[2], mode.code)}

    #isDiffThrow; #mix; #options;
    constructor(isDiffThrow=false, mix='unix') {
        if ('boolean'!==typeof isDiffThrow) {throw new TypeError(`isDiffThrowは真偽値のみ有効です。`)}
        if ('unix win throw'.split(' ').some(x=>x===mix)) {throw new TypeError(`mixはunix win throwのいずれかのみ有効です。`)}
        this.#isDiffThrow = isDiffThrow;
        this.#mix = mix;
        this.#options = {diff:isDiffThrow ? 'throw' : 'unify', mix};
    }
    handle(s, mode=EolMode.unix) {return EolHandle.handle(s, mode, this.#options)}
}



















const handle = (s, mode=EolMode.unix, options) => {
    if ('string'!==typeof s) {throw new TypeError(`sはString値であるべきです。`)}
    if (!(mode instanceof EolMode)) {throw new TypeError(`modeはEolModeインスタンスであるべきです。`)}
    const state = EolState.get(s);
    if (state.id===mode.id) {return }
}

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
// Eol.Mode
class EolMode {
    static {defs(this, repeatElements(['line','text','any']))}
}
def(Eol, 'Mode', EolMode);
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
    static mode(mode,mode) {return (EolMode.line===mode) ? this.none : (EolMode.any===mode) ? this.unknown : EolMode.unix ? this.unix : this.win)}
    static actual(s) {
        
    }
    static get(mode,mode,s) {
        const mode = this.mode(mode,mode);

    }
}
def(EolState, 'V', EolStateV);
/*
def(EolState, 'mode', (mode,mode)=>{
    if (EolMode.line===mode) return EolStateV.none;
    if (EolMode.any===mode) return EolStateV.unknown;
    return EolMode.unix ? EolStateV.unix : EolStateV.win;
});
*/
def(EolState, 'mode', (mode,mode)=>(EolMode.line===mode) ? EolStateV.none : (EolMode.any===mode) ? EolStateV.unknown : EolMode.unix ? EolStateV.unix : EolStateV.win);
def(EolState, 'actual', s=>{
    if (EolMode.line===mode) return EolStateV.none;
    if (EolMode.any===mode) return EolStateV.unknown;
    return EolMode.unix ? EolStateV.unix : EolStateV.win;
});
/*
def(EolState, 'isNone', v=>v instanceof EolStateNone);
def(EolState, 'isUnknown', v=>v instanceof EolStateUnknown);
def(EolState, 'isUnified', v=>v instanceof EolStateUnified);
def(EolState, 'get', (mode,mode,s)=>{
    if (EolMode.any===mode) return 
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
