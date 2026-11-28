const eolAry = Object.freeze([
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
const isS = v => 'string'===typeof v;
const tryS = (v,n='s')=>{if(!isS(v)){throw new TypeError(`${n}はStringプリミティブ値であるべきです。`)}};
const isO = v => null!==v && 'object'===typeof v;
const tryO = (v,n='o')=>{throw new TypeError(`${n}はObjectであるべきです。`)};
class Eol {
    static {
        for (let [name, code, count] of EoL.arys) {
            Object.defineProperty(this, name, { get() {return code} });
        }
    }
    static get raw() {return EoL}
    static some(v) {return EoL.vals.includes(v)}
    static getName(v) {return EoL.objs.find(o=>o.code===v).name}
    static getCount(v) {const N=(/^[A-Z]+$/.test(v) ? 'name' : 'code'); return EoL.objs.find(o=>v===o[N]).count}
}
class EolSet {
    static #default = null;
    static get default() {return (this.#default ??= new EolSet())}
    static is(v){return v instanceof EolSet}
    static tryIns(v,n='eolSet'){if(!(this.is(v))){throw new TypeError(`${n}はEolSetインスタンスであるべきです。`)}}
    #target; #cands;
    constructor(target=Eol.LF, ...cands) {
        this.#target = target;
        if (!EoL.vals.includes(target)) {throw new Error(`targetが不正値です。次のいずれかのみ有効です。:${EoL.keys}`)}
        if (0===cands.length) { cands.push(Eol.LF === target ? Eol.CRLF : Eol.LF) }
        if (!cands.every(c=>EoL.vals.includes(c))) {throw new Error(`candsが不正値です。次のいずれかのみ有効です。:${EoL.keys}`)}
        if (cands.some(c=>c===target)) {throw new Error(`candsの中にtargetと同じ値があります。targetは置換後、candsは置換対象です。それらは同じ値にできません。:${Eol.getName(target)}`)}
        if (cands.length!==[...new Set(cands)].length) {throw new Error(`candsの要素が重複しています。重複しない値にしてください。`)}
        // CRLFを優先することで二重置換を防ぐ
        cands = cands.sort((a, b) => b.length - a.length);
        this.#target = target;
        this.#cands = cands;
    }
    get target() {return this.#target}
    get cands() {return this.#cands}
}
const ropeStateAry = Object.freeze([
    ['none', 'この文字列は改行コード候補が一つも含まれていません。'],
    ['mix', 'この文字列は複数の改行コード種別が混在しています。どれかに統一すべきです。'],
    ['alt', 'この文字列は特定の改行コード候補で統一されています。しかし対象改行コードではありません。'],
    ['target', 'この文字列は対象改行コードで統一されています。正常であり例外発生させるべきではありません。'],
]);
class RopeState {
    static {
        for (let [k, m] of ropeStateAry) {
            Object.defineProperty(this, k, { get() {return k} });
        }
    }
    static get raw() {return ropeStateAry}
    static getMsg(k) {return ropeStateAry.find(a=>a[0]===k)?.[1]}
}
class RopeError extends Error {constructor(msg) {super(msg);this.name='RopeError';}}
class RopeHandleError extends RopeError {constructor(msg) {super(msg);this.name='RopeHandleError';}}
class Rope {
    static #state = RopeState;
    static get state() {return this.#state}
    static unify(s, eolSet) {
        tryS(s); eolSet ??= EolSet.default; EolSet.tryIns(eolSet);
        return eolSet.cands.reduce((S, c) => S.replaceAll(c, eolSet.target), s);
    }
    static #handle = Object.freeze({
        //ignore: ()=>{},
        ignore: s=>s,
        throw: (state, msg='')=>{throw new RopeHandleError(`state:${state} ${msg}`)},
        unify: Rope.unify,
    });
    static get handle() {return this.#handle}
    static #defaultHandleSet = Object.freeze({
        none: this.#handle.ignore,
        mix: this.#handle.throw,
        alt: this.#handle.unify,
        target: this.#handle.ignore,
    });
    static get defaultHandleSet() {return this.#defaultHandleSet}
    static count(s, eolSet) {
        tryS(s); eolSet ??= EolSet.default; EolSet.tryIns(eolSet);
        return [eolSet.target, ...eolSet.cands].map(v=>[Eol.getName(v), Eol.getCount(v)(s)])
    }
    static getEolKindNum(s, eolSet) {
        const counts = this.count(s, eolSet);
        return counts.filter(c=>0<c[1]).length;
    }
    static validate(s, eolSet) {return 1===this.getEolKindNum(s, eolSet)}
    static getState(s, eolSet) {
        const counts = this.count(s, eolSet);
        const filterd = counts.filter(c=>0<c[1]);
        const kindNum = filterd.length;
        if (0 === kindNum) {return this.state.none}
        if (1 < kindNum) {return this.state.mix}
        return this.state[Eol.getName(eolSet.target)===filterd[0][0] ? `target` : `alt`];
    }
    // 状態×対処（4*4=16。None/Mix/Target/Alt * ignore/throw/unify/callback）
    static on(s, eolSet, handleSet) {
        handleSet = isO(handleSet) ? ({...this.defaultHandleSet, ...handleSet}) : this.defaultHandleSet;
        const state = this.getState(s, eolSet);
        return handleSet[state](...((this.handle.throw===this.handle[this.state[state]]) ? [state, this.state.getMsg(state)] : [s, eolSet, state]));
        //return handleSet[state](...(('throw'===this.state[state]) ? [state, this.state.getMsg(state)] : [s, eolSet, state]));
    }
    #eolSet; #handleSet;
    constructor(eolSet, handleSet) {
        this.#eolSet = EolSet.is(eolSet) ? eolSet : EolSet.default;
        this.#handleSet = isO(handleSet) ? ({...Rope.defaultHandleSet, ...handleSet}) : Rope.defaultHandleSet;
    }
    unify(s) { return Rope.unify(s, this.#eolSet); }
    count(s) { return Rope.count(s, this.#eolSet); }
    on(s) { return Rope.on(s, this.#eolSet, this.#handleSet); }
}
export {Eol,EolSet,Rope,RopeError,RopeHandleError}
