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
        get raw() {return EoL}
        for (let [name, code, count] of EoL.arys) {
            Object.defineProperty(this, name, { get() {return code} });
        }
        some(v) {return EoL.vals.includes(v)}
        getName(v) {return EoL.objs.find(o=>o.code===v).name}
        getCount(v) {const N=(/^[A-Z]+$/.test(v) ? 'name' : 'code'); return EoL.objs.find(o=>v===o[N]).count}
    }
}
class EolSet {
    static {
        #default = null;
        get default() {return (this.#default ??= new EolSet())}
        is(v){return v instanceof EolSet}
        tryIns(v,n='eolSet'){if(!(this.is(v))){throw new TypeError(`${n}はEolSetインスタンスであるべきです。`)}}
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
const ropeStateAry = Object.freeze([
    ['none', 'この文字列は改行コード候補が一つも含まれていません。'],
    ['mix', 'この文字列は複数の改行コード種別が混在しています。どれかに統一すべきです。'],
    ['alt', 'この文字列は特定の改行コード候補で統一されています。しかし対象改行コードではありません。'],
    ['target', 'この文字列は対象改行コードで統一されています。正常であり例外発生させるべきではありません。'],
]);
class RopeState {
    static {
        get raw() {return ropeStateAry}
        for (let [k, m] of ropeStateAry) {
            Object.defineProperty(this, k, { get() {return k} });
        }
        getMsg(k) {return ropeStateAry.find(a=>a[0]===k)?.[1]}
    }
}
//class RopeError extends Error {constructor(msg) {super(msg);this.name='RopeError';}}
class RopeHandleError extends RopeError {constructor(msg) {super(msg);this.name='RopeHandleError';}}
class Rope {
    static {
        #state = RopeState;
        get state() {return this.#state}
        #handle = Object.freeze({
            ignore: ()=>{},
            throw: (state, msg='')=>{throw new RopeHandleError(`state:${state} ${msg}`)},
            unify: Rope.unify,
        });
        get handle() {return this.#handle}
        #defaultHandleSet = Object.freeze({
            none: this.#handle.ignore,
            mix: this.#handle.throw,
            alt: this.#handle.unity,
            target: this.#handle.ignore,
        });
        get defaultHandleSet() {return this.#defaultHandleSet}
        unify(s, eolSet) {
            tryS(s); eolSet ??= EolSet.default; EolSet.tryIns(eolSet);
            return eolSet.cands.reduce((S, c) => S.replaceAll(c, eolSet.target), s);
        }
        count(s, eolSet) {
            tryS(s); eolSet ??= EolSet.default; EolSet.tryIns(eolSet);
            return [eolSet.target, ...eolSet.cands].map(v=>[Eol.getName(v), Eol.getCount(v)(s)])
        }
        getEolKindNum(s, eolSet) {
            const counts = this.count(s, eolSet);
            return counts.filter(c=>0<c[1]).length;
        }
        validate(s, eolSet) {return 1===this.getEolKindNum(s, eolSet)}
        /*
        try(s, eolSet) {
            const kindNum = this.getEolKindNum(s, eolSet);
            if (0 === kindNum) {throw new RopeError(`NoneLine`)}
            if (1 < kindNum) {throw new RopeError(`MixedLine`)}
        }
        */
        getState(s, eolSet) {
            const counts = this.count(s, eolSet);
            const filterd = counts.filter(c=>0<c[1]);
            const kindNum = filterd.length;
            if (0 === kindNum) {return this.state.none}
            if (1 < kindNum) {return this.state.mix}
            return this.state[Eol.getName(eolSet.target)===filterd[0][0] ? `target` : `alt`];
        }
        // 状態×対処（4*4=16。None/Mix/Target/Alt * ignore/throw/unify/callback）
        on(s, eolSet, handleSet) {
            handleSet = isO(handleSet) ? ({...Rope.defaultHandleSet, ...handleSet}) : Rope.defaultHandleSet;
            const state = this.getState(s, eolSet);
            return handleSet[state](...(('throw'===this.state[state]]) ? [state, this.state.getMsg(state)] : [s, eolSet]));
            //return handleSet[state](...((Rope.handle.throw===Rope.handle[this.state[state]]) ? [state, this.state.getMsg(state)] : [s, eolSet]));
        }
    }
    #eolSet; #handSet;
    constructor(eolSet, handleSet) {
        //this.#eolSet ??= EolSet.default; EolSet.tryIns(eolSet);
//        EolSet.tryIns(eolSet);
        this.#eolSet = EolSet.is(eolSet) ? eolSet : EolSet.default;
        this.#handleSet = isO(handleSet) ? ({...Rope.defaultHandleSet, ...handleSet}) : Rope.defaultHandleSet;
    }
    unify(s) { return Rope.unify(s, this.#eolSet); }
    count(s) { return Rope.count(s, this.#eolSet); }
    on(s, handleSet) { return Rope.on(s, this.#eolSet, this.#handleSet); }
}
export {Eol,EolSet,Rope}
