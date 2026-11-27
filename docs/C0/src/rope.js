const eolAry = Object.freeze([
    ['LF', '\n', (s) => (s.match(/(?<!\r)\n/g) || []).length],
    ['CRLF', '\r\n', (s) => (s.match(/\r\n/g) || []).length],
    ['CR', '\r', (s) => (s.match(/\r(?!\n)/g) || []).length],
    ['NEL', '\u0085', (s) => (s.match(/\u0085/g) || []).length],
    ['LS', '\u2028', (s) => (s.match(/\u2028/g) || []).length],
]);
const EoL = Object.freeze({
    keys: Object.freeze(eolAry.map((a) => a[0])),
    vals: Object.freeze(eolAry.map((a) => a[1])),
    arys: eolAry,
    objs: Object.freeze(eolAry.map(([name, code, count]) => Object.freeze({ name, code, count }))),
    named: Object.freeze(eolAry.reduce((o, [name, code]) => { o[name] = code; return o; }, {})),
});
const isS = v => 'string'===typeof v;
const tryS = (v,n='s')=>{throw new TypeError(`${n}はStringプリミティブ値であるべきです。`)};
class Eol {
    static {
        for (let [name, code, count] of EoL.arys) {
            Object.defineProperty(this, name, { get() {return code} });
        }
        some(v) {return EoL.vals.includes(v)}
        getName(v) {return EoL.objs.find(o=>o.code===v).name}
        getCount(v) {const N=(/^[A-Z]+$/.test(v) ? 'name' : 'code'); return EoL.objs.find(o=>v===o[N]).count}
        /*
        const cK = 'LF CRLF'.split(' '), cV = cK.map(n=>EoL.named[n]);
        #cands = 'LF CRLF'.split(' ').map(n=>EoL.named[n]);
        const ecK = 'CR NEL LS'.split(' '), ecV = ecK.map(n=>EoL.named[n]);
        #extendCand = {keys:ecK, vals:ecV};
        get cand() {return this.#cands}
        get extendCand() {return this.#extendCands}
        */
    }
}
class EolSet {
    static {
        #default = null;
        get default() {return (this.#default ??= new EolSet())}
        tryIns(v) {if (!(v instanceof EolSet)) {throw new TypeError(`EolSetインスタンスであるべきです。`)}}
    }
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
class Rope {
    static {
        #valid
        unify(s, eolSet) {
            tryS(s); eolSet ??= EolSet.default; EolSet.tryIns(eolSet);
            return cands.reduce((S, c) => S.replaceAll(c, eolSet.target), s);
        }
    }
    #eolSet;
    constructor(eolSet) { this.#eolSet ??= EolSet.default; EolSet.tryIns(eolSet); }
    unify(s) { tryS(s); return this.#eolSet.cands.reduce((S, c) => S.replaceAll(c, this.#eolSet.target), s); }
}
export {Eol,EolSet,Rope}
