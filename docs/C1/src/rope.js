const eolAry = Object.freeze([
    ['LF', '\n'],
    ['CRLF', '\r\n'],
    ['CR', '\r'],
    ['NEL', '\u0085'],
    ['LS', '\u2028'],
]);
const EoL = Object.freeze({
    keys: Object.freeze(eolAry.map((a) => a[0])),
    vals: Object.freeze(eolAry.map((a) => a[1])),
    arys: eolAry,
    objs: Object.freeze(eolAry.map(([name, code, count]) => Object.freeze({ name, code, count }))),
//    named: Object.freeze(eolAry.reduce((o, [name, code]) => { o[name] = code; return o; }, {})),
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
        tryIns(v,n='eolSet'){if(!(v instanceof EolSet)){throw new TypeError(`${n}はEolSetインスタンスであるべきです。`)}}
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
class EolState {}
const EolState = Object.freeze({
    none: 'None',
    mix: 'Mix',
    alt: 'Alt',
    target: 'Target',
});
    
}
class EolState {
    static {
        #none = 'None';
        #mix = 'Mix';
        #target = 'Target';
        #alt = 'Alt';
        get none() {return this.#none}
        get mix() {return this.#mix}
        get target() {return this.#target}
        get alt() {return this.#alt}
    }
}
class EolState {
    static {
        #newable = false;
        #new(id) {
            this.#newable = true;
            try {return new EolState(id)}
            finally {User.#newable = false}
        }
        #none = this.#new('None');
        #mix = this.#new('Mix');
        #target = this.#new('Target');
        #alt = this.#new('Alt');
        get none() {return this.#none}
        get mix() {return this.#mix}
        get target() {return this.#target}
        get alt() {return this.#alt}
    }
    #id;
    constructor(id) {if(!EolState.#newable){throw new Error(`new禁止`)}this.#id=id;}
    get id() {return this.#id}
}

class Rope {
    static {
        unify(s, eolSet) {
            tryS(s); eolSet ??= EolSet.default; EolSet.tryIns(eolSet);
            return cands.reduce((S, c) => S.replaceAll(c, eolSet.target), s);
        }
        count(s, eolSet) {
            tryS(s); eolSet ??= EolSet.default; EolSet.tryIns(eolSet);
            return [eolSet.target, ...eolSet.cands].map(v=>[Eol.getName(l), Eol.getCount(l)(s)])
        }
        getEolKindNum(s, eolSet) {
            const counts = this.count(s, eolSet);
            return counts.filter(c=>0<c[1]).length;
        }
        validate(s, eolSet) {return 1===this.getEolKindNum(s, eolSet)}
        try(s, eolSet) {
            const kindNum = this.getEolKindNum(s, eolSet);
            if (0 === kindNum) {throw new RopeError(`NoneLine`)}
            if (1 < kindNum) {throw new RopeError(`MixedLine`)}
        }
        getTypeName(s, eolSet) {
            const counts = this.count(s, eolSet);
            const filterd = counts.filter(c=>0<c[1]);
            const kindNum = filterd.length;
            if (0 === kindNum) {return `NoneLine`}
            if (1 < kindNum) {return `MixLine`}
            return eolSet.target===filterd[0] ? `TargetLine` : `AltLine`;
        }
    }
    #eolSet;
//    constructor(eolSet) { this.#eolSet ??= EolSet.default; EolSet.tryIns(eolSet); }
    constructor(eolSet) {this.#eolSet=eolSet;}
    unify(s) { return Rope.unify(s, this.#eolSet); }
    //unify(s) { tryS(s); return this.#eolSet.cands.reduce((S, c) => S.replaceAll(c, this.#eolSet.target), s); }
}
export {Eol,EolSet,Rope}
