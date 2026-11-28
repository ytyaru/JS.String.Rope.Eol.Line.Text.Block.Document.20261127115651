/*
const eolAry = Object.freeze([
    ['LF', '\n', s=>(s.match(/(?<!\r)\n/g) || []).length],
    ['CRLF', '\r\n', s=>(s.match(/\r\n/g) || []).length],
    ['CR', '\r', s=>(s.match(/\r(?!\n)/g) || []).length],
    ['NEL', '\u0085', s=>(s.match(/\u0085/g) || []).length],
    ['LS', '\u2028', s=>(s.match(/\u2028/g) || []).length],
]);
*/
const eolAry = Object.freeze([
    ['LF', '\n', /(?<!\r)\n/g],
    ['CRLF', '\r\n', /\r\n/g,
    ['CR', '\r', /\r(?!\n)/g],
    ['NEL', '\u0085', /\u0085/g],
    ['LS', '\u2028', /\u2028/g],
]);
//const count = (s,r)=>s=>(s.match(r) || []).length;
const EoL = Object.freeze({
    keys: Object.freeze(eolAry.map((a) => a[0])),
    vals: Object.freeze(eolAry.map((a) => a[1])),
    arys: eolAry,
    objs: Object.freeze(eolAry.map(([name,code,reg])=>Object.freeze({name,code,count:s=>(s.match(reg) || []).length }))),
//    objs: Object.freeze(eolAry.map(([name, code, count]) => Object.freeze({ name, code, count }))),
//    named: Object.freeze(eolAry.reduce((o, [name, code]) => { o[name] = code; return o; }, {})),
});
const isS = v => 'string'===typeof v;
const tryS = (v,n='s')=>{throw new TypeError(`${n}はStringプリミティブ値であるべきです。`)};
const isO = v = null!==v && 'object'===typeof v;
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

/*
const ropeStateAry = Object.freeze([
    ['none', 'None', 'この文字列は改行コード候補が一つも含まれていません。'],
    ['mix', 'Mix', 'この文字列は複数の改行コード種別が混在しています。どれかに統一すべきです。'],
    ['alt', 'Alt', 'この文字列は特定の改行コード候補で統一されています。しかし対象改行コードではありません。'],
    ['target', 'Target', 'この文字列は対象改行コードで統一されています。正常であり例外発生させるべきではありません。'],
]);
*/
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
        getMsg(k) {return ropeStateAry.find(a=>a[0]===k)?[1]}
        /*
        for (let [k, v, m] of ropeStateAry) {
            Object.defineProperty(this, k, { get() {return v} });
        }
        */
    }
}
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
        getState(s, eolSet) {
            const counts = this.count(s, eolSet);
            const filterd = counts.filter(c=>0<c[1]);
            const kindNum = filterd.length;
            if (0 === kindNum) {return this.state.none}
            if (1 < kindNum) {return this.state.mix}
            return this.state[eolSet.target===filterd[0] ? `target` : `alt`];
        }
        // 状態×対処（4*4=16。None/Mix/Target/Alt * ignore/throw/unify/callback）
        on(s, eolSet, handleSet) {
            handleSet = isO(handleSet) ? ({...Rope.defaultHandleSet, ...handleSet}) : Rope.defaultHandleSet;
            const state = this.getState(s, eolSet);
            return handleSet[state](...((Rope.handle.throw===this.state[state]) ? [state, this.state.getMsg(state)] : [s, eolSet]));
        }
    }
    #eolSet; #handSet;
    constructor(eolSet, handleSet) {
        this.#eolSet ??= EolSet.default; EolSet.tryIns(eolSet);
        this.#handleSet = isO(handleSet) ? ({...Rope.defaultHandleSet, ...handleSet}) : Rope.defaultHandleSet;
    }
    unify(s) { return Rope.unify(s, this.#eolSet); }
    on(s, handleSet) { return Rope.on(s, this.#eolSet, this.#handleSet); }
//    constructor(eolSet, handleSet) { this.#eolSet ??= EolSet.default; EolSet.tryIns(eolSet); }
//    constructor(eolSet) {this.#eolSet=eolSet;}
    //unify(s) { tryS(s); return this.#eolSet.cands.reduce((S, c) => S.replaceAll(c, this.#eolSet.target), s); }
}














class RopeState {
    static {
        #state = Object.freeze({
            none: 'None',
            mix: 'Mix',
            alt: 'Alt',
            target: 'Target',
        });
        get obj() {return this.#state}
        getName(v) {return Object.entries(this.#state).find((K,V)=>v===V)?[1]}
    }
}
class Rope {
    static {
        /*
//        #stateSet = new Set('none mix alt target'.split(' '));
        #state = Object.freeze({
            none: 'None',
            mix: 'Mix',
            alt: 'Alt',
            target: 'Target',
        });
        */
        #state = Object.freeze({
            none: 'none',
            mix: 'mix',
            alt: 'alt',
            target: 'target',
        });
        get state() {return this.#state}
        //getStateName(v) {return Object.entries(this.#state).find((K,V)=>v===V)?[1]}
        getStateName(v) {return Object.entries(this.#state).find((K,V)=>v===V)?[1]}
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
        getState(s, eolSet) {
            const counts = this.count(s, eolSet);
            const filterd = counts.filter(c=>0<c[1]);
            const kindNum = filterd.length;
            if (0 === kindNum) {return this.state.none}
            if (1 < kindNum) {return this.state.mix}
            return this.state[eolSet.target===filterd[0] ? `target` : `alt`];
        }
        // 状態×対処（4*4=16。None/Mix/Target/Alt * ignore/throw/unify/callback）
        on(s, eolSet, handleSet) {
            handleSet = isO(handleSet) ? ({...Rope.defaultHandleSet, ...handleSet}) : Rope.defaultHandleSet;
            const state = this.getState(s, eolSet);
            return handleSet[state](...((Rope.handle.throw===Rope.state[state]) ? [state, this.#getThrowMessage(state)] : [s, eolSet]));
        }
        #getThrowMessage(state) {
            switch (state) {
                case 'None': return 'この文字列は改行コード候補が一つも含まれていません。';
                case 'Mix': return 'この文字列は複数の改行コード種別が混在しています。どれかに統一すべきです。';
                case 'Alt': return 'この文字列は特定の改行コード候補で統一されています。しかし対象改行コードではありません。';
                case 'Target': return 'この文字列は対象改行コードで統一されています。正常であり例外発生させるべきではありません。';
            }
        }
    }
    #eolSet;
//    constructor(eolSet) { this.#eolSet ??= EolSet.default; EolSet.tryIns(eolSet); }
    constructor(eolSet) {this.#eolSet=eolSet;}
    unify(s) { return Rope.unify(s, this.#eolSet); }
    //unify(s) { tryS(s); return this.#eolSet.cands.reduce((S, c) => S.replaceAll(c, this.#eolSet.target), s); }
}
export {Eol,EolSet,Rope}
